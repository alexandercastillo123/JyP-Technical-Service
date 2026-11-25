// ============================================================================
// J&P TECHNICAL SERVICE - APP STORE (WEB)
// Fachada reactiva sobre el backend real (Node/Express). Mantiene la misma
// API pública que el antiguo mock para no romper las vistas: los arrays se
// leen de forma síncrona y las mutaciones llaman al API, actualizan caché
// y notifican a los suscriptores (React re-renderiza).
// ============================================================================

import {
  UserEntity,
  Branch,
  BranchPaymentConfig,
  Product,
  ServiceCategoryOption,
  ServiceRequest,
  Appointment,
  Order,
  OrderStatus,
  TechWallet,
  TechStats,
  TechProfessionalProfile,
  ChatMessage,
  ChatConversation,
  SavedLocation,
} from '../../domain/types';
import { api, getToken, setToken } from '../api/apiClient';
import { socketService, SocketEvent } from '../api/socketService';
import * as m from '../api/apiMappers';

/** Deriva el turno clásico a partir de la franja elegida (fallback del backend). */
function turnoDesdeFranja(franja?: string): 'TEMPRANO' | 'TARDE' | 'NOCHE' {
  const inicio = franja?.split('-')[0]?.trim() ?? '';
  const match = inicio.match(/(\d{1,2}):(\d{2})\s*(AM|PM)/i);
  if (!match) return 'TEMPRANO';
  let horas = Number(match[1]);
  if (match[3].toUpperCase() === 'PM' && horas !== 12) horas += 12;
  if (horas < 12) return 'TEMPRANO';
  if (horas < 18) return 'TARDE';
  return 'NOCHE';
}

class AppStore {
  public users: UserEntity[] = [];
  public branches: Branch[] = [];
  public products: Product[] = [];
  public serviceRequests: ServiceRequest[] = [];
  public appointments: Appointment[] = [];
  public serviceCategories: ServiceCategoryOption[] = [];
  public savedLocList: SavedLocation[] = [];
  /** Solicitudes a las que el técnico actual ya envió propuesta (sesión actual). */
  public myOfferedRequestIds = new Set<string>();
  /** Mensaje informativo efímero para el toast global (p. ej. oferta no seleccionada). */
  public lastInfoMessage: string | null = null;
  public orders: Order[] = [];
  public wallets: Record<string, TechWallet> = {};
  public techStats: Record<string, TechStats> = {};
  /** Perfil profesional del técnico autenticado (SPEC-QA-WEB-002 / RF-02). */
  public technicianProfile: TechProfessionalProfile | null = null;
  public conversations: ChatConversation[] = [];
  public messages: Record<string, ChatMessage[]> = {};
  public adminCancellations: any[] = [];

  public currentUser: UserEntity | null = null;

  private listeners: Set<() => void> = new Set();
  private socketUnsub: (() => void) | null = null;
  private socketTimers: Record<string, ReturnType<typeof setTimeout>> = {};

  constructor() {
    // Tiempo real: cada evento del backend refresca la caché afectada.
    this.socketUnsub = socketService.subscribe((event) => {
      void this.onSocketEvent(event);
    });
  }

  // ─── Reactividad ──────────────────────────────────────────────────────────
  public subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private notify() {
    this.listeners.forEach((fn) => fn());
  }

  /** RNF-05: toda mutación fallida debe ser visible en el toast global. */
  private reportarErrorMutacion(mensaje: string, error: unknown): void {
    const detalle = (error as { message?: unknown } | null)?.message;
    this.lastInfoMessage = detalle ? `${mensaje}: ${String(detalle)}` : mensaje;
    this.notify();
  }

  // ─── Tiempo real (Socket.IO) ──────────────────────────────────────────────
  /** Agrupa ráfagas de eventos (p. ej. ofertas consecutivas) en un solo refetch. */
  private debounced(key: string, fn: () => void, ms = 400) {
    clearTimeout(this.socketTimers[key]);
    this.socketTimers[key] = setTimeout(fn, ms);
  }

  private async onSocketEvent(event: SocketEvent) {
    const role = this.currentUser?.role;
    switch (event.name) {
      case 'order:new':
      case 'order:new_general':
        // La tienda se entera en vivo de pedidos nuevos (web y móvil).
        if (role === 'branch' && this.currentUser?.branchId) {
          const branchId = this.currentUser.branchId;
          this.debounced('orders', async () => {
            try {
              const res = await api.get<{ pedidos: any[] }>(`/store/orders/branch/${branchId}`);
              this.orders = res.pedidos.map(m.mapOrder);
              this.notify();
            } catch { /* noop */ }
          });
        }
        break;
      case 'order:status_update':
        if (role === 'client') {
          this.debounced('orders', async () => {
            try {
              const res = await api.get<{ pedidos: any[] }>('/store/orders/my-orders');
              this.orders = res.pedidos.map(m.mapOrder);
              this.notify();
            } catch { /* noop */ }
          });
        }
        break;
      case 'service:new_offer':
      case 'service:status_update': {
        const solicitudId = event.data?.solicitud_id;
        if (!solicitudId) break;
        this.debounced(`svc_${solicitudId}`, async () => {
          try {
            const [res, offersRes] = await Promise.all([
              api.get<any>(`/services/${solicitudId}`),
              api.get<{ ofertas: any[] }>(`/technicians/offers/${solicitudId}`).catch(() => ({ ofertas: [] })),
            ]);
            const updated = m.mapServiceRequest(res, (offersRes.ofertas ?? []).map(m.mapOffer));
            const idx = this.serviceRequests.findIndex((s) => s.id === String(solicitudId));
            if (idx >= 0) this.serviceRequests[idx] = updated;
            else this.serviceRequests.unshift(updated);
            this.notify();
          } catch { /* noop */ }
        });
        break;
      }
      case 'service:direct_request':
        if (role === 'branch') {
          this.debounced('branch-services', async () => {
            try {
              const res = await api.get<{ solicitudes: any[] }>('/services/sucursal/mis-servicios');
              this.serviceRequests = await this.withOffers(res.solicitudes);
              this.notify();
            } catch { /* noop */ }
          });
        }
        break;
      case 'service:new_request':
      case 'service:marketplace_update':
        if (role === 'technician') {
          this.debounced('marketplace', async () => {
            try {
              const res = await api.get<{ leads: any[] }>('/technicians/marketplace');
              const marketList = res.leads.map((s: any) => m.mapServiceRequest(s));
              const mineIds = new Set(
                this.serviceRequests
                  .filter((s) => s.technicianName)
                  .map((s) => s.id),
              );
              this.serviceRequests = [...marketList, ...this.serviceRequests.filter((s) => mineIds.has(s.id))];
              this.notify();
            } catch { /* noop */ }
          });
        }
        break;
      case 'service:cancelled': {
        // El cliente canceló: la solicitud desaparece del radar del técnico/sucursal
        // y se actualiza el estado en vivo para el cliente.
        const cancelId = String(event.data?.solicitud_id ?? '');
        if (cancelId) {
          this.serviceRequests = this.serviceRequests.filter((s) => s.id !== cancelId);
          this.notify();
        }
        if (role === 'technician') {
          this.debounced('marketplace', async () => {
            try {
              const res = await api.get<{ leads: any[] }>('/technicians/marketplace');
              const marketList = res.leads.map((s: any) => m.mapServiceRequest(s));
              const mineIds = new Set(
                this.serviceRequests
                  .filter((s) => s.technicianName)
                  .map((s) => s.id),
              );
              this.serviceRequests = [...marketList, ...this.serviceRequests.filter((s) => mineIds.has(s.id))];
              this.notify();
            } catch { /* noop */ }
          });
        } else if (role === 'client') {
          this.debounced('my-services', async () => {
            try {
              const res = await api.get<{ solicitudes: any[] }>('/services/mis-solicitudes');
              this.serviceRequests = await this.withOffers(res.solicitudes);
              this.notify();
            } catch { /* noop */ }
          });
        }
        break;
      }
      case 'service:offer_not_selected': {
        const targetUser = event.data?.tecnico_usuario_id ?? event.data?.usuario_id;
        if (targetUser && String(targetUser) === String(this.currentUser?.id)) {
          this.lastInfoMessage = String(
            event.data?.mensaje ?? 'El cliente eligió otra propuesta para esta solicitud.',
          );
          this.notify();
        }
        break;
      }
      case 'chat:receive_message': {
        const convId = event.data?.solicitud_id?.toString();
        if (!convId) break;
        const message = m.mapChatMessage(event.data, convId);
        if (!this.messages[convId]) {
          // Conversación nueva que aún no está cargada: refrescar la lista
          // de conversaciones para que aparezca en tiempo real sin recargar la página.
          await this.loadConversations();
          this.messages[convId] = [];
        }
        if (!this.messages[convId].some((msg) => msg.id === message.id)) {
          this.messages[convId] = [...this.messages[convId], message];
          this.notify();
        }
        break;
      }
      default:
        break;
    }
  }

  // ─── Auth ─────────────────────────────────────────────────────────────────
  async login(email: string, password: string): Promise<UserEntity> {
    const res = await api.post<{ token: string; usuario: any }>('/auth/login', {
      correo: email,
      clave: password,
    });
    setToken(res.token);
    this.currentUser = m.mapUser(res.usuario);
    await this.initialize();
    socketService.connect();
    this.notify();
    return this.currentUser;
  }

  /** Restaura la sesión desde el token guardado. Devuelve false si no hay sesión. */
  async restoreSession(): Promise<boolean> {
    if (!getToken()) return false;
    try {
      const profile = await api.get<any>('/auth/profile');
      this.currentUser = m.mapUser(profile);
      await this.initialize();
      socketService.connect();
      this.notify();
      return true;
    } catch {
      setToken(null);
      return false;
    }
  }

  /** Inicia sesión con el token/usuario devueltos por verify-code (registro). */
  async bootstrapSession(token: string, usuarioRaw: unknown): Promise<UserEntity> {
    setToken(token);
    this.currentUser = m.mapUser(usuarioRaw);
    await this.initialize();
    socketService.connect();
    this.notify();
    return this.currentUser;
  }

  logout() {
    socketService.disconnect();
    setToken(null);
    this.currentUser = null;
    this.users = [];
    this.branches = [];
    this.products = [];
    this.serviceRequests = [];
    this.appointments = [];
    this.orders = [];
    this.wallets = {};
    this.techStats = {};
    this.conversations = [];
    this.messages = {};
    this.adminCancellations = [];
    this.notify();
  }

  setCurrentUser(user: UserEntity) {
    this.currentUser = user;
    this.notify();
  }

  // ─── Carga inicial según rol ──────────────────────────────────────────────
  async initialize() {
    const role = this.currentUser?.role;
    const myBranchId = this.currentUser?.branchId;

    // Sucursales siempre (selector de tienda / marketplace)
    try {
      const res = await api.get<{ sucursales: any[] }>('/store/sucursales');
      this.branches = res.sucursales.map(m.mapBranch);
    } catch {
      this.branches = [];
    }

    // Catálogo de categorías de servicio (necesario para crear solicitudes)
    try {
      const res = await api.get<{ categorias: any[] }>('/services/categorias');
      this.serviceCategories = res.categorias.map(m.mapServiceCategory);
    } catch {
      this.serviceCategories = [];
    }

    if (role === 'admin') {
      await this.loadAdminData();
    }

    if (role === 'branch' && myBranchId) {
      await this.loadBranchData(myBranchId);
    }

    if (role === 'client') {
      await this.loadClientData();
    }

    if (role === 'technician') {
      await this.loadTechnicianData();
    }

    await this.loadConversations();
  }

  private async loadAdminData() {
    try {
      const res = await api.get<{ technicians: any[] }>('/admin/technicians');
      const techs = res.technicians.map(m.mapAdminTechnician);
      this.users = this.currentUser ? [this.currentUser, ...techs] : techs;
    } catch {
      this.users = this.currentUser ? [this.currentUser] : [];
    }
    try {
      const res = await api.get<any>('/admin/dashboard-metrics');
      // Métricas consumidas por AdminOverviewView vía propiedades derivadas;
      // se guardan en techStats para reutilizar el contenedor tipado.
      this.techStats = {
        __metrics: {
          totalUsuarios: res.total_usuarios,
          totalTecnicos: res.total_tecnicos,
          pendientes: res.total_tecnicos_pendientes,
          totalSucursales: res.total_sucursales,
          completados: res.solicitudes_completadas,
          cancelados: res.solicitudes_canceladas,
          tasa: res.tasa_completadas_porcentaje,
          ingreso: res.ingreso_bruto_servicios,
          comision: res.comision_plataforma,
          categorias: res.categorias_mas_demandadas,
        },
      } as unknown as Record<string, TechStats>;
    } catch {
      /* sin métricas */
    }
    try {
      const res = await api.get<{ audit: any[] }>('/admin/cancellation-audit');
      this.adminCancellations = res.audit ?? [];
    } catch {
      this.adminCancellations = [];
    }
  }

  private async loadBranchData(branchId: string) {
    try {
      const res = await api.get<{ solicitudes: any[] }>('/services/sucursal/mis-servicios');
      this.serviceRequests = await this.withOffers(res.solicitudes);
      this.appointments = [];
    } catch {
      this.serviceRequests = [];
    }
    try {
      const res = await api.get<{ equipo: any[] }>('/technicians/equipo');
      this.users = res.equipo.map(m.mapTeamTechnician);
    } catch {
      this.users = [];
    }
    try {
      const res = await api.get<{ productos: any[] }>('/store/productos', );
      this.products = res.productos.map((p: any) => m.mapProduct({ ...p, sucursal_id: p.Sucursal_id ?? p.sucursal_id }));
    } catch {
      this.products = [];
    }
    try {
      const res = await api.get<{ pedidos: any[] }>(`/store/orders/branch/${branchId}`);
      this.orders = res.pedidos.map(m.mapOrder);
    } catch {
      this.orders = [];
    }
  }

  private async loadClientData() {
    try {
      const res = await api.get<{ solicitudes: any[] }>('/services/mis-solicitudes');
      this.serviceRequests = await this.withOffers(res.solicitudes);
    } catch {
      this.serviceRequests = [];
    }
    try {
      const res = await api.get<{ pedidos: any[] }>('/store/orders/my-orders');
      this.orders = res.pedidos.map(m.mapOrder);
    } catch {
      this.orders = [];
    }
    // RF-01: el catálogo es público; si falla, dejamos la lista vacía sin
    // bloquear el resto de la carga de la sesión del cliente.
    try {
      const res = await api.get<{ productos: any[] }>('/store/productos');
      this.products = res.productos.map((p: any) =>
        m.mapProduct({ ...p, sucursal_id: p.Sucursal_id ?? p.sucursal_id }),
      );
    } catch {
      this.products = [];
    }
  }

  private async loadTechnicianData() {
    try {
      const [mine, market] = await Promise.all([
        api.get<{ solicitudes: any[] }>('/services/tecnico/mis-servicios'),
        api.get<{ leads: any[] }>('/technicians/marketplace'),
      ]);
      const mineList = await this.withOffers(mine.solicitudes);
      const marketList = market.leads.map((s: any) => m.mapServiceRequest(s));
      // Unificamos: leads abiertos + mis servicios asignados
      this.serviceRequests = [...marketList, ...mineList];
    } catch {
      this.serviceRequests = [];
    }
    try {
      const [wallet, movements, stats] = await Promise.all([
        api.get<any>('/wallet'),
        api.get<{ movimientos: any[] }>('/wallet/movements'),
        api.get<any>('/technicians/stats'),
      ]);
      const walletMapped = m.mapWalletSummary(wallet, movements.movimientos);
      this.wallets = { [this.currentUser!.id]: walletMapped };
      this.techStats = { [this.currentUser!.id]: m.mapTechStats(stats) };
    } catch {
      /* sin billetera */
    }
    // RF-02.4: si falla, se informa pero no bloquea el resto de la sesión.
    await this.loadTechnicianProfile();
  }

  /** Carga el perfil profesional del técnico autenticado (GET /technicians/profile). */
  public async loadTechnicianProfile(): Promise<void> {
    if (this.currentUser?.role !== 'technician') return;
    try {
      const profile = await api.get<any>('/technicians/profile');
      this.technicianProfile = m.mapTechnicianProfessionalProfile(profile);
      this.notify();
    } catch (error) {
      this.technicianProfile = null;
      this.reportarErrorMutacion('No se pudo cargar el perfil profesional', error);
    }
  }

  private async withOffers(list: any[]): Promise<ServiceRequest[]> {
    const out: ServiceRequest[] = [];
    for (const s of list) {
      let offers: any[] = [];
      try {
        const res = await api.get<{ ofertas: any[] }>(`/technicians/offers/${s.id}`);
        offers = res.ofertas;
      } catch {
        offers = [];
      }
      out.push(m.mapServiceRequest(s, offers.map(m.mapOffer)));
    }
    return out;
  }

  private async loadConversations() {
    try {
      const res = await api.get<{ conversaciones: any[] }>('/chat/conversations');
      this.conversations = res.conversaciones.map((c: any) =>
        m.mapConversation(c, this.currentUser?.id ?? ''),
      );
    } catch {
      this.conversations = [];
    }
  }

  async loadMessages(conversationId: string) {
    try {
      const res = await api.get<{ mensajes: any[] }>(`/chat/${conversationId}`);
      this.messages[conversationId] = res.mensajes.map((msg: any) =>
        m.mapChatMessage(msg, conversationId),
      );
      socketService.joinChat(conversationId);
      await api.post(`/chat/${conversationId}/leido`).catch(() => undefined);
      // El backend ya marcó la sala como leída: reflejarlo en la bandeja.
      const conv = this.conversations.find((c) => c.id === conversationId);
      if (conv && conv.unreadCount > 0) {
        this.conversations = this.conversations.map((c) =>
          c.id === conversationId ? { ...c, unreadCount: 0 } : c,
        );
      }
      this.notify();
    } catch {
      /* conversación sin mensajes o sin acceso */
    }
  }

  // ─── Mutaciones: Servicios ────────────────────────────────────────────────
  async updateServiceStatus(
    requestId: string,
    newStatus: ServiceRequest['status'],
    confirmadoPor: 'tecnico' | 'cliente' = 'tecnico',
  ) {
    const anterior = this.serviceRequests.find((r) => r.id === requestId)?.status;
    if (anterior === newStatus) return;

    // El backend exige pasar por EN_PUNTO. Encadenamos los estados intermedios
    // para que un solo clic ("Diagnóstico") avance de forma válida.
    const cadena: ServiceRequest['status'][] = [
      'assigned', 'on_the_way', 'on_site', 'in_diagnosis', 'in_progress', 'completed',
    ];
    const idxActual = anterior ? cadena.indexOf(anterior) : -1;
    const idxDestino = cadena.indexOf(newStatus);
    const pasos = idxActual >= 0 && idxDestino > idxActual
      ? cadena.slice(idxActual + 1, idxDestino + 1)
      : [newStatus];

    const offers = this.serviceRequests.find((r) => r.id === requestId)?.offers ?? [];
    for (const estado of pasos) {
      try {
        const body: Record<string, unknown> = { nuevo_estado: m.statusToBackend(estado) };
        // Auditoría del backend: se registra quién confirma el inicio (RF-03.3).
        if (estado === 'in_progress') body.confirmado_por = confirmadoPor;
        const updated = await api.put<any>(`/services/${requestId}/estado`, body);
        this.upsertRequest(m.mapServiceRequest(updated, offers));
      } catch (e) {
        this.reportarErrorMutacion('No se pudo actualizar el estado del servicio', e);
        throw e;
      }
    }
    const etiquetas: Partial<Record<ServiceRequest['status'], string>> = {
      on_the_way: 'En Camino',
      on_site: 'En el Punto de Encuentro',
      in_diagnosis: 'En Diagnóstico',
      in_progress: 'Reparando',
      completed: 'Finalizado',
    };
    this.lastInfoMessage = `Estado actualizado: ${etiquetas[newStatus] ?? newStatus}.`;
    this.notify();
  }

  /** Cancelación con motivo (penalización -0.20 aplicada en servidor). */
  async cancelService(requestId: string, reason: string) {
    await api.post(`/services/${requestId}/cancel`, {
      motivo: reason,
      confirmacion_penalizacion: true,
    });
    await this.refreshRequest(requestId);
  }

  /** Cliente acepta una oferta (transacción ASIGNADO + chat desbloqueado). */
  async acceptOffer(serviceId: string, offer: NonNullable<ServiceRequest['offers']>[number]) {
    await api.post(`/technicians/accept-offer/${offer.id}`);
    await this.refreshRequest(serviceId);
  }

  /** Catálogo de etiquetas de reseña (GET /ratings/etiquetas). */
  async fetchRatingTags(): Promise<{ id: number; nombre: string }[]> {
    try {
      const res = await api.get<{ etiquetas: any[] }>('/ratings/etiquetas');
      return res.etiquetas.map((e) => ({ id: Number(e.id), nombre: String(e.nombre) }));
    } catch {
      return [];
    }
  }

  /** Reseña de servicio completado (mutua cliente↔técnico en el servidor). */
  async rateService(solicitudId: string, stars: number, comment: string, tagIds: number[]) {
    await api.post('/ratings', {
      tipo_resena: 'SERVICIO',
      solicitud_id: Number(solicitudId),
      calificacion: stars,
      ...(comment.trim() ? { comentario: comment.trim() } : {}),
      ...(tagIds.length > 0 ? { etiqueta_ids: tagIds } : {}),
    });
  }

  /** Técnico o sucursal envía una oferta/contraoferta. */
  async sendOffer(
    requestId: string,
    price: number,
    message: string,
    _technicianId: string,
    isCounter: boolean,
  ) {
    try {
      await api.post('/technicians/offer', {
        solicitud_servicio_id: Number(requestId),
        descripcion_oferta: message,
        precio_oferta: price,
        es_contrapropuesta: isCounter,
      });
      this.myOfferedRequestIds.add(String(requestId));
    } catch (e: any) {
      // 409: ya existía una propuesta pendiente → queda "en espera" (no es error de UX).
      if (e?.status === 409) {
        this.myOfferedRequestIds.add(String(requestId));
        this.lastInfoMessage = e?.message ?? 'Tu propuesta ya está registrada y en espera de respuesta.';
        this.notify();
      } else {
        throw e;
      }
    }
    await this.refreshRequest(requestId);
  }

  /** Cotización algorítmica del backend (0.4 tarifas + 0.4 mercado + 0.2 base).
   *  Devuelve null si el backend no responde (la vista usa su cálculo local de respaldo). */
  async fetchEstimate(params: {
    categoryId: number;
    priority: ServiceRequest['priority'];
    latitude?: number;
    longitude?: number;
  }): Promise<{ estimado: number; minimo: number; maximo: number } | null> {
    const prioridad =
      params.priority === 'low'
        ? 'BAJA'
        : params.priority === 'high'
          ? 'ALTA'
          : params.priority === 'urgent'
            ? 'URGENTE'
            : 'NORMAL';
    const qs = new URLSearchParams({ categoria_id: String(params.categoryId), prioridad });
    if (params.latitude != null && params.longitude != null) {
      qs.set('latitud', String(params.latitude));
      qs.set('longitud', String(params.longitude));
    }
    try {
      const res = await api.get<any>(`/services/estimate-price?${qs.toString()}`);
      return {
        estimado: Number(res.precio_estimado ?? res.estimado) || 0,
        minimo: Number(res.precio_minimo_permitido ?? res.minimo) || 0,
        maximo: Number(res.precio_maximo_permitido ?? res.maximo) || 0,
      };
    } catch {
      return null;
    }
  }

  /** Crear solicitud como cliente. Requiere el categoryId real del catálogo cargado. */
  async createServiceRequest(
    data: Omit<ServiceRequest, 'id' | 'createdAt' | 'status'> & { categoryId: number; ubicacionId?: number },
  ): Promise<ServiceRequest> {
    const created = await api.post<any>('/services', {
      titulo: data.title,
      descripcion: data.description,
      categoria_id: data.categoryId,
      ubicacion_id: data.ubicacionId,
      prioridad:
        data.priority === 'low'
          ? 'BAJA'
          : data.priority === 'high'
            ? 'ALTA'
          : data.priority === 'urgent'
            ? 'URGENTE'
            : 'NORMAL',
      presupuesto_cliente: data.estimatedPrice,
      fecha_solicitud: data.scheduledDate ?? new Date().toISOString().slice(0, 10),
      fecha_programada: data.scheduledDate,
      franja_horaria: data.timeSlot,
      turno_hora_solicitud: turnoDesdeFranja(data.timeSlot),
      direccion_texto: data.address,
      distrito: data.district,
      latitud: data.latitude || undefined,
      longitud: data.longitude || undefined,
      sucursal_id: data.branchId ? Number(data.branchId) : undefined,
    });
    const mapped = m.mapServiceRequest(created);
    this.serviceRequests.unshift(mapped);
    this.notify();
    return mapped;
  }

  // ─── Lugares guardados del cliente (direcciones frecuentes) ───────────────
  async fetchSavedLocations(): Promise<SavedLocation[]> {
    try {
      const res = await api.get<{ ubicaciones: any[] }>('/services/ubicaciones');
      this.savedLocList = (res.ubicaciones ?? []).map((u) => ({
        id: u.id,
        etiqueta: u.etiqueta,
        direccion: u.direccion,
        distrito: u.distrito ?? undefined,
        referencia: u.referencia ?? undefined,
        latitud: u.latitud != null ? Number(u.latitud) : undefined,
        longitud: u.longitud != null ? Number(u.longitud) : undefined,
        es_principal: u.es_principal === true || u.es_principal === 1,
      }));
    } catch {
      this.savedLocList = [];
    }
    return this.savedLocList;
  }

  async saveLocation(data: Omit<SavedLocation, 'id'>): Promise<SavedLocation[]> {
    try {
      await api.post('/services/ubicaciones', {
        etiqueta: data.etiqueta,
        direccion: data.direccion,
        distrito: data.distrito,
        referencia: data.referencia,
        latitud: data.latitud,
        longitud: data.longitud,
      });
    } catch {
      /* noop: la lista se recarga de todas formas */
    }
    return this.fetchSavedLocations();
  }

  getOpenMarketplaceRequests(): ServiceRequest[] {
    // Síncrono: los leads ya vinieron en initialize (rol técnico/sucursal).
    return this.serviceRequests.filter(
      (r) => r.status === 'pending' || r.status === 'offersReceived',
    );
  }

  // ─── CRUD de equipo (rol sucursal) ────────────────────────────────────────
  async createInternalTechnician(data: {
    nombreCompleto: string;
    correo?: string;
    clave?: string;
    telefono: string;
    documentoEntidad: string;
    nivelPrestigio: string;
    explicacionExperiencia?: string;
  }): Promise<void> {
    await api.post('/technicians/equipo', {
      nombre_completo: data.nombreCompleto,
      correo: data.correo,
      clave: data.clave,
      telefono: data.telefono,
      documento_entidad: data.documentoEntidad,
      nivel_prestigio_academico: data.nivelPrestigio,
      explicacion_experiencia: data.explicacionExperiencia,
    });
    await this.refreshTeam();
  }

  async updateInternalTechnician(
    usuarioId: string,
    data: {
      nombreCompleto?: string;
      telefono?: string;
      documentoEntidad?: string;
      nivelPrestigio?: string;
      explicacionExperiencia?: string;
      disponible?: boolean;
    },
  ): Promise<void> {
    await api.patch(`/technicians/equipo/${usuarioId}`, {
      nombre_completo: data.nombreCompleto,
      telefono: data.telefono,
      documento_entidad: data.documentoEntidad,
      nivel_prestigio_academico: data.nivelPrestigio,
      explicacion_experiencia: data.explicacionExperiencia,
      disponible: data.disponible,
    });
    await this.refreshTeam();
  }

  async deleteInternalTechnician(usuarioId: string): Promise<void> {
    await api.delete(`/technicians/equipo/${usuarioId}`);
    await this.refreshTeam();
  }

  /** Re-carga el equipo desde el backend y notifica a las vistas suscritas. */
  private async refreshTeam() {
    try {
      const res = await api.get<{ equipo: any[] }>('/technicians/equipo');
      this.users = res.equipo.map(m.mapTeamTechnician);
      this.notify();
    } catch {
      /* equipo no disponible */
    }
  }

  private async refreshRequest(id: string) {
    try {
      const [reqRes, offersRes] = await Promise.all([
        api.get<any>(`/services/${id}`),
        api.get<{ ofertas: any[] }>(`/technicians/offers/${id}`),
      ]);
      this.upsertRequest(
        m.mapServiceRequest(reqRes, offersRes.ofertas.map(m.mapOffer)),
      );
      this.notify();
    } catch {
      /* solicitud no disponible */
    }
  }

  private upsertRequest(req: ServiceRequest) {
    const idx = this.serviceRequests.findIndex((r) => r.id === req.id);
    if (idx >= 0) this.serviceRequests[idx] = req;
    else this.serviceRequests.unshift(req);
  }

  // ─── Mutaciones: Chat ─────────────────────────────────────────────────────
  async sendMessage(conversationId: string, _senderId: string, text: string) {
    socketService.joinChat(conversationId);
    const res = await api.post<any>(`/chat/${conversationId}`, {
      contenido: text,
      tipo: 'TEXTO',
    });
    // El backend reenvía el mensaje a la sala (eco Socket.IO) y además lo
    // devuelve en la respuesta HTTP. Sin dedupe por id se pintaba dos veces.
    const saved = m.mapChatMessage(res, conversationId);
    const current = this.messages[conversationId] ?? [];
    this.messages[conversationId] = current.some((msg) => msg.id === saved.id)
      ? current
      : [...current, saved];
    await this.loadConversations();
    this.notify();
  }

  // ─── Mutaciones: Tienda ───────────────────────────────────────────────────
  async updateProductStock(productId: string, newStock: number) {
    try {
      const res = await api.put<any>(`/store/products/${productId}`, {
        stock: Math.max(0, newStock),
      });
      const updated = m.mapProduct(res.producto ?? res);
      const idx = this.products.findIndex((p) => p.id === productId);
      if (idx >= 0) this.products[idx] = updated;
      this.notify();
    } catch (e) {
      this.reportarErrorMutacion('No se pudo actualizar el stock', e);
      throw e;
    }
  }

  /** Alta de producto con imagen obligatoria (multipart/form-data). */
  async createProduct(data: Omit<Product, 'id'>, imagen: File): Promise<Product> {
    const form = new FormData();
    form.append('nombre', data.name);
    form.append('categoria', data.categoryLabel || data.category);
    form.append('precio', String(data.price));
    form.append('precio_costo', String(data.costPrice));
    form.append('stock', String(data.stock));
    form.append('alerta_stock_min', String(data.minStockAlert));
    form.append('sku', data.sku || `SKU-${Date.now()}`);
    form.append('descripcion', data.description);
    form.append('marca', data.brand);
    form.append('garantia_meses', String(data.warrantyMonths));
    form.append('imagen', imagen);

    try {
      const res = await api.postForm<any>('/store/products', form);
      const created = m.mapProduct(res.producto ?? res);
      this.products.unshift(created);
      this.notify();
      return created;
    } catch (e) {
      this.reportarErrorMutacion('No se pudo crear el producto', e);
      throw e;
    }
  }

  /** Baja lógica: el backend marca estado = 0 y conserva el historial. */
  async deleteProduct(productId: string): Promise<void> {
    try {
      await api.delete(`/store/products/${productId}`);
      this.products = this.products.filter((p) => p.id !== productId);
      this.notify();
    } catch (e) {
      this.reportarErrorMutacion('No se pudo quitar el producto', e);
      throw e;
    }
  }

  /** Checkout real contra el backend (Culqi server-to-server o QR). */
  async checkout(orderData: {
    branchId: string;
    items: { productId: string; quantity: number }[];
    deliveryType: 'pickup_store' | 'delivery_express';
    deliveryAddress?: string;
    paymentMethod: 'card' | 'yape' | 'cash';
    /** Token de tarjeta generado por Culqi (solo cuando paymentMethod === 'card'). */
    culqiToken?: string;
  }): Promise<Order> {
    const res = await api.post<any>('/store/checkout', {
      sucursal_id: Number(orderData.branchId),
      tipo_entrega:
        orderData.deliveryType === 'delivery_express' ? 'DELIVERY_EXPRESS' : 'RECOJO_TIENDA',
      metodo_pago:
        orderData.paymentMethod === 'card'
          ? 'CULQI_ONLINE'
          : orderData.paymentMethod === 'yape'
            ? 'CULQI_QR'
            : 'CONTRAENTREGA_EFECTIVO',
      direccion_entrega: orderData.deliveryAddress,
      culqi_token: orderData.culqiToken,
      items: orderData.items.map((i) => ({
        producto_id: Number(i.productId),
        cantidad: i.quantity,
      })),
    });
    const order = m.mapOrder(res);
    this.orders.unshift(order);
    // Refrescar stock de productos
    try {
      const prods = await api.get<{ productos: any[] }>('/store/productos');
      this.products = prods.productos.map((p: any) =>
        m.mapProduct({ ...p, sucursal_id: p.Sucursal_id ?? p.sucursal_id }),
      );
    } catch {
      /* noop */
    }
    this.notify();
    return order;
  }

  /** Configuración pública de Culqi (sin llave secreta) para el checkout. */
  async getCulqiConfig(branchId: string): Promise<{
    culqiPublicKey: string | null;
    culqiEnabled: boolean;
    acceptCard: boolean;
    acceptQr: boolean;
    acceptCash: boolean;
    modo: 'real' | 'simulado';
  }> {
    const res = await api.get<any>(`/store/culqi/config?sucursal_id=${Number(branchId)}`);
    return {
      culqiPublicKey: res?.culqi_public_key ?? null,
      culqiEnabled: Boolean(res?.culqi_habilitado),
      acceptCard: Boolean(res?.acepta_culqi_online),
      acceptQr: Boolean(res?.acepta_culqi_qr),
      acceptCash: Boolean(res?.acepta_contraentrega),
      modo: res?.modo === 'real' ? 'real' : 'simulado',
    };
  }

  /** Consulta el estado actual de una orden (para sondear el pago por QR). */
  async refreshOrder(orderId: string): Promise<Order> {
    const res = await api.get<any>(`/store/orders/${orderId}`);
    const updated = m.mapOrder(res);
    const idx = this.orders.findIndex((o) => o.id === orderId);
    if (idx >= 0) this.orders[idx] = updated;
    else this.orders.unshift(updated);
    this.notify();
    return updated;
  }

  async updateOrderStatus(orderId: string, status: OrderStatus) {
    const res = await api.put<any>(`/store/orders/${orderId}/status`, {
      estado: m.orderStatusToBackend(status),
    });
    const updated = m.mapOrder(res);
    const idx = this.orders.findIndex((o) => o.id === orderId);
    if (idx >= 0) this.orders[idx] = updated;
    this.notify();
  }

  async cancelOrder(orderId: string, motivo: string) {
    const res = await api.post<any>(`/store/orders/${orderId}/cancel`, { motivo });
    const updated = m.mapOrder(res);
    const idx = this.orders.findIndex((o) => o.id === orderId);
    if (idx >= 0) this.orders[idx] = updated;
    this.notify();
  }

  // ─── Mutaciones: Perfil ───────────────────────────────────────────────────
  async updateUserProfile(updated: Partial<UserEntity>) {
    const res = await api.put<any>('/auth/profile', {
      nombre_completo: updated.fullName,
      telefono: updated.phone,
      avatar_url: updated.avatarUrl,
      direccion: updated.address,
    });
    this.currentUser = m.mapUser(res);
    this.notify();
  }

  // ─── Mutaciones: Técnico ──────────────────────────────────────────────────
  async toggleTechAvailability(technicianId: string, isOnline: boolean) {
    await api.put('/technicians/availability', { disponible: isOnline });
    const stats = this.techStats[technicianId];
    if (stats) {
      stats.activeStatus = isOnline ? 'online' : 'offline';
      this.notify();
    }
  }

  /**
   * Asignación directa: la sucursal asigna un técnico interno a una solicitud
   * dirigida a su tienda (transacción ACID en servidor, chat desbloqueado).
   */
  async assignTechnician(requestId: string, technicianId: string) {
    await api.post('/technicians/equipo/asignar', {
      solicitud_servicio_id: Number(requestId),
      tecnico_usuario_id: Number(technicianId),
    });
    await this.refreshRequest(requestId);
    await this.loadConversations();
    this.notify();
  }

  // ─── Mutaciones: Admin ────────────────────────────────────────────────────
  async approveTechnician(technicianId: string) {
    await api.put(`/admin/technicians/${technicianId}/verify`, {
      decision: 'APROBADO',
    });
    const tech = this.users.find((u) => u.id === technicianId);
    if (tech) {
      tech.verificationStatus = 'approved';
      tech.certificates?.forEach((c) => (c.isApproved = true));
      this.notify();
    }
  }

  async rejectTechnician(technicianId: string, reason?: string) {
    await api.put(`/admin/technicians/${technicianId}/verify`, {
      decision: 'RECHAZADO',
      motivo: reason,
    });
    const tech = this.users.find((u) => u.id === technicianId);
    if (tech) {
      tech.verificationStatus = 'rejected';
      this.notify();
    }
  }

  async approveBranch(branchId: string) {
    await api.put(`/admin/branches/${branchId}/approve`, { decision: 'APROBADO' });
    const branch = this.branches.find((b) => b.id === branchId);
    if (branch) {
      branch.approvalStatus = 'approved';
      this.notify();
    }
  }

  async rejectBranch(branchId: string) {
    await api.put(`/admin/branches/${branchId}/approve`, { decision: 'RECHAZADO' });
    const branch = this.branches.find((b) => b.id === branchId);
    if (branch) {
      branch.approvalStatus = 'rejected';
      this.notify();
    }
  }

  async createJypBranch(branchData: {
    name: string;
    address: string;
    district: string;
    phone: string;
    schedule: string;
    latitude: number;
    longitude: number;
    imageUrl?: string;
  }) {
    await api.post('/admin/branches', {
      nombre: branchData.name,
      direccion: branchData.address,
      distrito: branchData.district,
      telefono: branchData.phone,
      horario_atencion: branchData.schedule,
      latitud: branchData.latitude,
      longitud: branchData.longitude,
      imagen_url: branchData.imageUrl,
    });
    const res = await api.get<{ sucursales: any[] }>('/store/sucursales');
    this.branches = res.sucursales.map(m.mapBranch);
    this.notify();
  }

  async updateBranchPaymentConfig(branchId: string, config: Partial<BranchPaymentConfig>) {
    await api.put('/store/sucursal/payment-methods', {
      acepta_culqi_online: config.acceptCard ?? config.acceptYapePlin,
      acepta_contraentrega: config.acceptCash,
      culqi_public_key: config.culqiPublicKey,
      culqi_merchant_code: config.culqiMerchantCode,
      culqi_habilitado: config.culqiEnabled,
      costo_envio_base: config.deliveryBaseFee,
      qr_url: config.qrCodeUrl,
    });
    const branch = this.branches.find((b) => b.id === branchId);
    if (branch) {
      branch.paymentConfig = {
        culqiEnabled: true,
        acceptCard: true,
        acceptYapePlin: true,
        acceptCash: true,
        ...(branch.paymentConfig || {}),
        ...config,
      };
      this.notify();
    }
  }

  /** Recarga todas las vistas desde el servidor. */
  async refreshAll() {
    if (!this.currentUser) return;
    await this.initialize();
    this.notify();
  }

  resetToFactoryDefaults() {
    // Con backend real no hay "factory defaults": solo recargamos del servidor.
    this.refreshAll();
  }
}

export const mockDb = new AppStore();
