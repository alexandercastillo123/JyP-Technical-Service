// ============================================================================
// Mappers: JSON del backend (snake_case, ids numéricos) → tipos del dominio web
// ============================================================================

import {
  UserEntity,
  UserRole,
  AcademicPrestige,
  TechCertificate,
  Branch,
  Product,
  ProductCategory,
  ServiceRequest,
  ServiceStatus,
  ServicePriority,
  ServiceCategory,
  ServiceCategoryOption,
  TechOffer,
  Order,
  OrderStatus,
  ChatConversation,
  ChatMessage,
  TechWallet,
  TechStats,
  TechProfessionalProfile,
  TechProfessionalCertificate,
  TechProfessionalSpecialty,
} from '../../domain/types';
import { absoluteUrl } from './apiClient';

const str = (v: unknown, fallback = ''): string =>
  v === null || v === undefined ? fallback : String(v);
const num = (v: unknown, fallback = 0): number => {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
};

export function mapRole(rol: unknown): UserRole {
  switch (str(rol)) {
    case 'tecnico':
      return 'technician';
    case 'sucursal':
      return 'branch';
    case 'admin':
      return 'admin';
    default:
      return 'client';
  }
}

export function mapPrestige(v: unknown): AcademicPrestige {
  switch (str(v)) {
    case 'ALTO_PRESTIGIO':
      return 'high_prestige';
    case 'OTRO_INSTITUTO':
      return 'other_institute';
    default:
      return 'empirical';
  }
}

export function mapUser(j: any): UserEntity {
  const tecnico = j?.tecnico;
  const sucursal = j?.sucursal;
  const certs: TechCertificate[] = Array.isArray(j?.certificados)
    ? j.certificados.map((c: any) => ({
        id: str(c?.id),
        title: str(c?.titulo),
        institution: str(c?.institucion),
        prestige: mapPrestige(c?.nivel_prestigio),
        documentUrl: str(c?.documento_url),
        isApproved: c?.estado_revision === 'APROBADO',
        emissionDate: c?.fecha_emision ?? undefined,
        rejectionReason: c?.motivo_rechazo ?? undefined,
      }))
    : [];

  return {
    id: str(j?.id),
    email: str(j?.correo),
    fullName: str(j?.nombre_completo),
    phone: str(j?.telefono),
    role: mapRole(j?.rol),
    avatarUrl: absoluteUrl(j?.avatar_url as string | undefined) || '',
    address: j?.direccion ?? undefined,
    dniRuc: j?.documento_entidad ?? undefined,
    dniFrontUrl: absoluteUrl(j?.foto_di_frontal_url as string | undefined) || undefined,
    dniBackUrl: absoluteUrl(j?.foto_di_dorsal_url as string | undefined) || undefined,
    branchId:
      (tecnico?.Sucursal_id != null ? str(tecnico.Sucursal_id) : undefined) ??
      (sucursal?.id != null ? str(sucursal.id) : undefined),
    isBranchEmployee: tecnico?.tipo_vinculo === 'EMPLEADO_SUCURSAL',
    rating: j?.calificacion_promedio != null ? num(j.calificacion_promedio, 5) : undefined,
    academicPrestige: mapPrestige(tecnico?.nivel_prestigio_academico),
    empiricalBio: tecnico?.explicacion_experiencia ?? undefined,
    certificates: certs,
    verificationStatus:
      j?.estado_revision_admin === 'APROBADO'
        ? 'approved'
        : j?.estado_revision_admin === 'RECHAZADO'
          ? 'rejected'
          : 'pending',
    createdAt: str(j?.creado_en, new Date().toISOString()),
  };
}

// Técnico desde la bandeja del admin (vw_admin_resumen_tecnicos / GET /admin/technicians)
export function mapAdminTechnician(j: any): UserEntity {
  const certs: TechCertificate[] = Array.isArray(j?.certificados)
    ? j.certificados.map((c: any) => ({
        id: str(c?.id),
        title: str(c?.titulo),
        institution: str(c?.institucion),
        prestige: mapPrestige(c?.nivel_prestigio),
        documentUrl: str(c?.documento_url),
        isApproved: c?.estado_revision === 'APROBADO',
        rejectionReason: c?.motivo_rechazo ?? undefined,
      }))
    : [];

  return {
    id: str(j?.tecnico_id),
    email: str(j?.correo),
    fullName: str(j?.nombre_completo),
    phone: str(j?.telefono),
    role: 'technician',
    avatarUrl: absoluteUrl(j?.avatar_url as string | undefined) || '',
    dniRuc: j?.documento_entidad ?? undefined,
    dniFrontUrl: absoluteUrl(j?.foto_di_frontal_url as string | undefined) || undefined,
    dniBackUrl: absoluteUrl(j?.foto_di_dorsal_url as string | undefined) || undefined,
    branchId: j?.tecnico_id != null ? str(j.tecnico_id) : undefined,
    rating: j?.calificacion_promedio != null ? num(j.calificacion_promedio, 5) : undefined,
    academicPrestige: mapPrestige(j?.nivel_prestigio_academico),
    empiricalBio: j?.explicacion_experiencia ?? undefined,
    certificates: certs,
    verificationStatus:
      j?.estado_revision_admin === 'APROBADO'
        ? 'approved'
        : j?.estado_revision_admin === 'RECHAZADO'
          ? 'rejected'
          : 'pending',
    createdAt: new Date().toISOString(),
  };
}

/** Técnico interno del equipo de una sucursal (GET /technicians/equipo). */
export function mapTeamTechnician(j: any): UserEntity {
  return {
    id: str(j?.usuario_id),
    email: str(j?.correo),
    fullName: str(j?.nombre_completo),
    phone: str(j?.telefono),
    role: 'technician',
    avatarUrl: absoluteUrl(j?.avatar_url as string | undefined) || '',
    branchId: undefined,
    rating: j?.calificacion_promedio != null ? num(j?.calificacion_promedio, 5) : undefined,
    academicPrestige: mapPrestige(j?.nivel_prestigio_academico),
    isBranchEmployee: j?.tipo_vinculo === 'EMPLEADO_SUCURSAL',
    isAvailable: j?.disponible != null ? Boolean(j.disponible) : undefined,
    dniRuc: j?.documento_entidad != null ? str(j.documento_entidad) : undefined,
    completedJobs: j?.total_servicios_completados != null ? num(j.total_servicios_completados) : undefined,
    verificationStatus: 'approved',
    createdAt: new Date().toISOString(),
  };
}

export function mapBranch(j: any): Branch {
  return {
    id: str(j?.id),
    name: str(j?.nombre),
    address: str(j?.direccion),
    district: str(j?.distrito),
    phone: str(j?.telefono),
    schedule: str(j?.horario_atencion, 'Lun - Sáb: 8:00 AM - 7:00 PM'),
    rating: num(j?.calificacion, 5),
    reviewsCount: num(j?.total_resenas, 0),
    imageUrl: absoluteUrl(j?.imagen_url as string | undefined) || '',
    isOpen: j?.esta_abierta === 1 || j?.esta_abierta === true,
    latitude: num(j?.latitud),
    longitude: num(j?.longitud),
    activeTechniciansCount: num(j?.tecnicos_disponibles, 0),
    type: j?.tipo_sucursal === 'EXTERNA' ? 'external' : 'jyp_owned',
    ruc: j?.ruc ?? undefined,
    facadeUrl: absoluteUrl(j?.foto_fachada_url as string | undefined) || undefined,
    approvalStatus:
      j?.estado_aprobacion === 'APROBADO'
        ? 'approved'
        : j?.estado_aprobacion === 'RECHAZADO'
          ? 'rejected'
          : 'pending',
    paymentConfig: j?.acepta_culqi_online !== undefined
      ? {
          culqiPublicKey: j?.culqi_public_key ?? undefined,
          culqiMerchantCode: j?.culqi_merchant_code ?? undefined,
          culqiEnabled: j?.culqi_habilitado === 1 || j?.culqi_habilitado === true,
          acceptCard: j?.acepta_culqi_online === 1 || j?.acepta_culqi_online === true,
          acceptYapePlin: j?.acepta_culqi_online === 1 || j?.acepta_culqi_online === true,
          acceptCash: j?.acepta_contraentrega === 1 || j?.acepta_contraentrega === true,
          qrCodeUrl: j?.qr_url ?? undefined,
          deliveryBaseFee: num(j?.costo_envio_base, 0),
        }
      : undefined,
  };
}

const CATEGORY_BY_KEYWORD: Array<[RegExp, ServiceCategory]> = [
  [/laptop|pantalla|placa|reballing/i, 'laptop'],
  [/red|router|switch|cableado|cctv|cámara|camara/i, 'network'],
  [/recuperaci|dato|disco/i, 'data_recovery'],
  [/mantenimiento|limpieza|pasta/i, 'maintenance'],
  [/programa|software|formateo|sistema/i, 'software'],
  [/pc|desktop|gamer|armado|fuente/i, 'pc_desktop'],
];

function mapCategory(nombre: unknown): { category: ServiceCategory; label: string } {
  const label = str(nombre, 'Soporte Técnico');
  for (const [re, category] of CATEGORY_BY_KEYWORD) {
    if (re.test(label)) return { category, label };
  }
  return { category: 'pc_desktop', label };
}

export function mapStatus(estado: unknown): ServiceStatus {
  switch (str(estado)) {
    case 'OFERTADO':
      return 'offersReceived';
    case 'ASIGNADO':
      return 'assigned';
    case 'EN_CAMINO':
      return 'on_the_way';
    case 'EN_PUNTO':
      return 'on_site';
    case 'EN_DIAGNOSTICO':
      return 'in_diagnosis';
    case 'EN_PROGRESO':
      return 'in_progress';
    case 'CONFIRMADO':
      return 'confirmed';
    case 'COMPLETADO':
      return 'completed';
    case 'CANCELADO':
      return 'cancelled';
    default:
      return 'pending';
  }
}

export function statusToBackend(status: ServiceStatus): string {
  const map: Record<ServiceStatus, string> = {
    pending: 'PENDIENTE',
    offersReceived: 'OFERTADO',
    assigned: 'ASIGNADO',
    on_the_way: 'EN_CAMINO',
    on_site: 'EN_PUNTO',
    in_diagnosis: 'EN_DIAGNOSTICO',
    in_progress: 'EN_PROGRESO',
    confirmed: 'CONFIRMADO',
    completed: 'COMPLETADO',
    cancelled: 'CANCELADO',
  };
  return map[status];
}

function mapPriority(prioridad: unknown): ServicePriority {
  switch (str(prioridad)) {
    case 'BAJA':
      return 'low';
    case 'ALTA':
      return 'high';
    case 'URGENTE':
      return 'urgent';
    default:
      return 'normal';
  }
}

export function mapOffer(j: any): TechOffer {
  const tecnico = j?.tecnico;
  const sucursal = j?.sucursal;
  const esSucursal = j?.ofertado_por_tipo === 'SUCURSAL';
  return {
    id: str(j?.id),
    serviceRequestId: str(j?.solicitud_servicio_id),
    technicianId: esSucursal ? `branch_${str(j?.sucursal_id)}` : str(j?.tecnico_id),
    technicianName: esSucursal
      ? str(sucursal?.nombre, 'Sucursal')
      : str(tecnico?.nombre_completo, 'Técnico'),
    technicianPhone: str(tecnico?.telefono, ''),
    technicianAvatar: absoluteUrl(
      (esSucursal ? sucursal?.imagen_url : tecnico?.avatar_url) as string | undefined,
    ),
    technicianRating: num(
      esSucursal ? sucursal?.calificacion : tecnico?.calificacion_promedio,
      5,
    ),
    completedJobs: 0,
    proposedPrice: num(j?.precio_oferta),
    estimatedArrival: str(j?.tiempo_estimado_llegada, 'Por confirmar'),
    message: str(j?.descripcion_oferta),
    isCounterOffer: j?.es_contrapropuesta === 1 || j?.es_contrapropuesta === true,
    createdAt: str(j?.creado_en, new Date().toISOString()),
  };
}

export function mapServiceCategory(j: any): ServiceCategoryOption {
  const { category, label } = mapCategory(j?.nombre);
  return {
    id: num(j?.id),
    key: category,
    label,
    basePrice: num(j?.precio_base, 50),
  };
}

export function mapServiceRequest(j: any, offers: TechOffer[] = []): ServiceRequest {
  const categoria = j?.categoria;
  const cliente = j?.cliente;
  const tecnico = j?.tecnico;
  const sucursal = j?.sucursal;
  const { category, label } = mapCategory(categoria?.nombre);

  return {
    id: str(j?.id),
    clientId: str(cliente?.id ?? j?.cliente_id),
    clientName: str(cliente?.nombre_completo, 'Cliente'),
    clientPhone: str(cliente?.telefono, ''),
    clientAvatar: absoluteUrl(cliente?.avatar_url as string | undefined) || '',
    branchId: str(j?.sucursal_id ?? ''),
    branchName: str(sucursal?.nombre, ''),
    category,
    categoryLabel: label,
    title: str(j?.titulo, 'Soporte Técnico'),
    description: str(j?.descripcion),
    deviceType: str(j?.dispositivo_tipo, ''),
    deviceBrandModel: str(j?.dispositivo_marca_modelo, ''),
    address: str(j?.direccion_texto, ''),
    district: str(j?.distrito, ''),
    latitude: num(j?.latitud),
    longitude: num(j?.longitud),
    priority: mapPriority(j?.prioridad),
    status: mapStatus(j?.estado),
    technicianId: tecnico?.id != null ? str(tecnico.id) : undefined,
    technicianName: tecnico?.nombre_completo ?? undefined,
    technicianPhone: tecnico?.telefono ?? undefined,
    technicianAvatar: absoluteUrl(tecnico?.avatar_url as string | undefined) || undefined,
    estimatedPrice: num(j?.precio_estimado ?? j?.presupuesto_inicial_cliente),
    priceMin: j?.precio_minimo_permitido != null ? num(j.precio_minimo_permitido) : undefined,
    priceMax: j?.precio_maximo_permitido != null ? num(j.precio_maximo_permitido) : undefined,
    finalPrice: j?.precio_final_acordado != null ? num(j.precio_final_acordado) : undefined,
    chatEnabled: j?.chat_habilitado === 1 || j?.chat_habilitado === true,
    offers,
    createdAt: str(j?.creado_en, new Date().toISOString()),
    scheduledFor: j?.fecha_solicitud ?? undefined,
    scheduledDate: j?.fecha_programada
      ? str(j.fecha_programada).slice(0, 10)
      : (j?.fecha_solicitud ?? undefined),
    timeSlot: j?.franja_horaria ?? undefined,
  };
}

const PRODUCT_CATEGORY_MAP: Record<string, ProductCategory> = {
  storage: 'storage',
  ram: 'ram',
  gpu: 'gpu',
  power_supply: 'power_supply',
  thermal_paste: 'thermal_paste',
  networking: 'networking',
  tools: 'tools',
};

export function mapProduct(j: any): Product {
  const categoria = mapCategory(j?.categoria);
  return {
    id: str(j?.id),
    branchId: str(j?.sucursal_id),
    name: str(j?.nombre),
    category: PRODUCT_CATEGORY_MAP[str(j?.categoria_codigo)] ??
      (['storage', 'ram', 'gpu', 'power_supply', 'thermal_paste', 'networking', 'peripherals', 'tools'].includes(categoria.category)
        ? (categoria.category as ProductCategory)
        : 'tools'),
    categoryLabel: str(j?.categoria, 'General'),
    price: num(j?.precio),
    costPrice: num(j?.precio_costo),
    stock: num(j?.stock),
    minStockAlert: num(j?.alerta_stock_min, 5),
    sku: str(j?.sku, 'SKU'),
    imageUrl: absoluteUrl(j?.imagen_url as string | undefined) || '',
    description: str(j?.descripcion),
    brand: str(j?.marca, 'Genérica'),
    warrantyMonths: num(j?.garantia_meses, 12),
    isAvailable: j?.estado === 1 || j?.estado === true,
  };
}

export function mapOrderStatus(estado: unknown): OrderStatus {
  switch (str(estado)) {
    case 'PENDIENTE_PAGO':
      return 'awaiting_payment';
    case 'PAGADO':
      return 'pending';
    case 'EN_PREPARACION':
      return 'preparing';
    case 'LISTO_PARA_RECOJO':
      return 'ready_for_pickup';
    case 'EN_CAMINO':
    case 'EN_PUNTO_ENTREGA':
      return 'in_delivery';
    case 'ENTREGADO':
      return 'delivered';
    case 'CANCELADO':
      return 'cancelled';
    default:
      return 'pending';
  }
}

export function orderStatusToBackend(status: OrderStatus): string {
  const map: Record<OrderStatus, string> = {
    awaiting_payment: 'PENDIENTE_PAGO',
    pending: 'PAGADO',
    preparing: 'EN_PREPARACION',
    ready_for_pickup: 'LISTO_PARA_RECOJO',
    in_delivery: 'EN_CAMINO',
    delivered: 'ENTREGADO',
    cancelled: 'CANCELADO',
  };
  return map[status];
}

export function mapOrder(j: any): Order {
  const items = Array.isArray(j?.items)
    ? j.items.map((it: any) => ({
        productId: str(it?.producto_id),
        productName: str(it?.producto_nombre),
        sku: str(it?.sku, ''),
        price: num(it?.precio_unitario),
        quantity: num(it?.cantidad),
        imageUrl: absoluteUrl(it?.imagen_url as string | undefined) || '',
      }))
    : [];

  return {
    id: str(j?.id),
    orderNumber: str(j?.numero_pedido, `ORD-${j?.id}`),
    clientId: str(j?.comprador_id),
    clientName: str(j?.comprador?.nombre_completo, 'Cliente'),
    clientPhone: str(j?.comprador?.telefono, ''),
    branchId: str(j?.sucursal_id),
    branchName: str(j?.sucursal_nombre, 'J&P'),
    items,
    subtotal: num(j?.subtotal),
    tax: num(j?.igv),
    deliveryFee: num(j?.costo_envio),
    total: num(j?.total),
    deliveryType: j?.tipo_entrega === 'DELIVERY_EXPRESS' ? 'delivery_express' : 'pickup_store',
    deliveryAddress: j?.direccion_entrega ?? undefined,
    status: mapOrderStatus(j?.estado),
    paymentMethod:
      j?.metodo_pago === 'CULQI_ONLINE'
        ? 'card'
        : j?.metodo_pago === 'CULQI_QR'
          ? 'yape'
          : 'cash',
    qrData: j?.qr_data ?? undefined,
    culqiStatus: j?.culqi_status ?? undefined,
    createdAt: str(j?.creado_en, new Date().toISOString()),
  };
}

export function mapConversation(j: any, currentUserId: string): ChatConversation {
  const other = j?.other ?? {};
  return {
    id: str(j?.solicitud_id),
    relatedServiceId: str(j?.solicitud_id),
    participantOne: {
      id: currentUserId,
      name: 'Yo',
      role: 'client',
      avatar: '',
    },
    participantTwo: {
      id: str(other?.id),
      name: str(other?.nombre, 'Usuario'),
      role:
        str(other?.rol) === 'Técnico IT'
          ? 'technician'
          : str(other?.rol) === 'Sucursal'
            ? 'branch'
            : 'client',
      avatar: absoluteUrl(other?.avatar as string | undefined) || '',
    },
    lastMessage: str(j?.last_message),
    lastMessageTime: str(j?.last_message_time, new Date().toISOString()),
    unreadCount: num(j?.unread_count),
  };
}

export function mapChatMessage(j: any, conversationId: string): ChatMessage {
  return {
    id: str(j?.id),
    conversationId,
    senderId: str(j?.remitente_id),
    senderName: str(j?.remitente_nombre, 'Usuario'),
    senderRole: 'client',
    text: str(j?.contenido),
    timestamp: str(j?.created_at, new Date().toISOString()),
    isRead: j?.leido === 1 || j?.leido === true,
    attachmentUrl: absoluteUrl(j?.adjunto_url as string | undefined) || undefined,
  };
}

export function mapWalletSummary(resumen: any, movimientos: any[]): TechWallet {
  return {
    technicianId: str(resumen?.tecnico_id),
    balance: num(resumen?.saldo_disponible),
    totalEarned: num(resumen?.ganancias_totales),
    platformCommissionPending: num(resumen?.comision_pendiente),
    transactions: movimientos.map((m: any) => ({
      id: str(m?.id),
      amount: Math.abs(num(m?.monto)),
      type:
        m?.tipo_movimiento === 'INGRESO_SERVICIO'
          ? 'earning'
          : m?.tipo_movimiento === 'COMISION_PLATAFORMA'
            ? 'commission_fee'
            : m?.tipo_movimiento === 'RETIRO_BANCARIO'
              ? 'withdrawal'
              : 'recharge',
      description: str(m?.descripcion),
      date: str(m?.creado_en),
    })),
  };
}

export function mapTechStats(j: any): TechStats {
  return {
    technicianId: str(j?.tecnico_id),
    rating: num(j?.calificacion_promedio, 5),
    reviewsCount: num(j?.total_resenas),
    totalCompleted: num(j?.servicios_completados),
    onTimeRate: 98,
    activeStatus: 'online',
  };
}

/** SPEC-QA-WEB-002 / RF-02: mapper del perfil profesional (sin valores inventados). */
export function mapTechnicianProfessionalProfile(j: any): TechProfessionalProfile {
  const estado = str(j?.verification_status).toUpperCase();
  const rating = j?.rating === null || j?.rating === undefined || j?.rating === ''
    ? null
    : num(j?.rating);
  const prestige = str(j?.academic_prestige);

  const especialidades: TechProfessionalSpecialty[] = Array.isArray(j?.especialidades)
    ? j.especialidades.map((e: any) => ({
        especialidadId: str(e?.especialidad_id),
        nombre: str(e?.nombre),
        categoriaId: e?.categoria_id != null ? str(e.categoria_id) : undefined,
        precioBase: num(e?.precio_base_tecnico),
        tiempoEstimadoMinutos: num(e?.tiempo_estimado_minutos),
        aniosExperiencia: num(e?.anios_experiencia),
      }))
    : [];

  const certificados: TechProfessionalCertificate[] = Array.isArray(j?.certificados)
    ? j.certificados.map((c: any) => {
        const revision = str(c?.estado_revision).toUpperCase();
        return {
          id: str(c?.id),
          titulo: str(c?.titulo),
          institucion: str(c?.institucion),
          nivelPrestigio: c?.nivel_prestigio ? str(c.nivel_prestigio) : undefined,
          documentoUrl: absoluteUrl(c?.documento_url as string | undefined) || undefined,
          fechaEmision: c?.fecha_emision ? str(c.fecha_emision) : undefined,
          estadoRevision: (revision === 'APROBADO' || revision === 'RECHAZADO'
            ? revision
            : 'PENDIENTE') as TechProfessionalCertificate['estadoRevision'],
        };
      })
    : [];

  return {
    tecnicoId: str(j?.tecnico_id),
    usuarioId: str(j?.usuario_id),
    fullName: str(j?.nombre_completo),
    avatarUrl: absoluteUrl(j?.avatar_url as string | undefined) || undefined,
    dniRuc: j?.documento_entidad ? str(j.documento_entidad) : undefined,
    email: j?.correo ? str(j.correo) : undefined,
    phone: j?.telefono ? str(j.telefono) : undefined,
    district: j?.distrito ? str(j.distrito) : undefined,
    verificationStatus: estado === 'APROBADO'
      ? 'approved'
      : estado === 'RECHAZADO'
        ? 'rejected'
        : 'pending',
    tipoVinculo: j?.tipo_vinculo === 'EMPLEADO_SUCURSAL' || j?.tipo_vinculo === 'INDEPENDIENTE'
      ? j.tipo_vinculo
      : undefined,
    branchId: j?.sucursal_id != null ? str(j.sucursal_id) : undefined,
    branchName: j?.sucursal_nombre ? str(j.sucursal_nombre) : undefined,
    academicPrestige: prestige ? mapPrestige(prestige) : undefined,
    experienciaDescripcion: j?.experiencia_descripcion ? str(j.experiencia_descripcion) : undefined,
    disponible: Boolean(j?.disponible),
    radioCoberturaKm: num(j?.radio_cobertura_km),
    rating,
    reviewsCount: num(j?.total_calificaciones),
    totalCompleted: num(j?.total_servicios_completados),
    onTimeRate: j?.on_time_rate === null || j?.on_time_rate === undefined ? null : num(j.on_time_rate),
    tasaAceptacion: j?.tasa_aceptacion === null || j?.tasa_aceptacion === undefined ? null : num(j.tasa_aceptacion),
    especialidades,
    certificados,
  };
}
