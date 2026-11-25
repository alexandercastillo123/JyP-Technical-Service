// ============================================================================
// J&P TECHNICAL SERVICE - DOMAIN ENTITIES & TYPES
// Strictly mirrored from mobile domain models for 100% interoperability
// ============================================================================

export type UserRole = 'client' | 'technician' | 'branch' | 'admin';

export type AcademicPrestige = 'high_prestige' | 'other_institute' | 'empirical';

export interface TechCertificate {
  id: string;
  title: string;
  institution: string;
  prestige: AcademicPrestige;
  documentUrl: string;
  isApproved: boolean;
  emissionDate?: string;
  rejectionReason?: string;
}

export interface UserEntity {
  id: string;
  email: string;
  fullName: string;
  phone: string;
  role: UserRole;
  avatarUrl: string;
  address?: string;
  dniRuc?: string;
  dniFrontUrl?: string;
  dniBackUrl?: string;
  branchId?: string; // Assigned branch for branch managers or local techs
  isBranchEmployee?: boolean;
  /** Disponibilidad actual (técnicos internos de tienda). */
  isAvailable?: boolean;
  rating?: number;
  completedJobs?: number;
  totalCancellations?: number;
  academicPrestige?: AcademicPrestige;
  empiricalBio?: string;
  certificates?: TechCertificate[];
  verificationStatus?: 'pending' | 'approved' | 'rejected';
  createdAt: string;
}

export type ServiceStatus = 
  | 'pending'           // Solicitud entrante esperando técnico
  | 'offersReceived'    // Técnicos han enviado ofertas
  | 'assigned'          // Técnico asignado
  | 'on_the_way'        // Técnico en camino al domicilio
  | 'on_site'           // Técnico llegó al punto de encuentro (EN_PUNTO)
  | 'in_diagnosis'      // En diagnóstico en sitio
  | 'in_progress'       // Reparación en curso
  | 'confirmed'         // Cliente confirmó finalización
  | 'completed'         // Servicio finalizado con éxito
  | 'cancelled';        // Cancelado

export type ServicePriority = 'low' | 'normal' | 'high' | 'urgent';

export type ServiceCategory = 
  | 'pc_desktop' 
  | 'laptop' 
  | 'network' 
  | 'cctv' 
  | 'software' 
  | 'maintenance' 
  | 'data_recovery';

/** Categoría de servicio real, cargada del backend (GET /services/categorias). */
export interface ServiceCategoryOption {
  id: number;
  key: ServiceCategory;
  label: string;
  basePrice: number;
}

export interface TechOffer {
  id: string;
  serviceRequestId: string;
  technicianId: string;
  technicianName: string;
  technicianPhone: string;
  technicianAvatar?: string;
  technicianRating: number;
  completedJobs: number;
  proposedPrice: number;
  estimatedArrival: string;
  message: string;
  isCounterOffer: boolean;
  createdAt: string;
}

export interface ServiceRequest {
  id: string;
  clientId: string;
  clientName: string;
  clientPhone: string;
  clientAvatar: string;
  branchId: string;
  branchName: string;
  category: ServiceCategory;
  categoryLabel: string;
  title: string;
  description: string;
  deviceType: string;
  deviceBrandModel: string;
  address: string;
  district: string;
  latitude: number;
  longitude: number;
  priority: ServicePriority;
  status: ServiceStatus;
  technicianId?: string;
  technicianName?: string;
  technicianPhone?: string;
  technicianAvatar?: string;
  estimatedPrice: number;
  /** Márgen mínimo (-25%): ninguna oferta puede bajar de aquí. */
  priceMin?: number;
  /** Márgen máximo (+40%): ninguna oferta puede superar esto. */
  priceMax?: number;
  finalPrice?: number;
  /** Candado de chat: solo true cuando el cliente aceptó una oferta. */
  chatEnabled?: boolean;
  offers?: TechOffer[];
  isCounterOffer?: boolean;
  createdAt: string;
  scheduledFor?: string;
  /** Fecha elegida en la agenda (YYYY-MM-DD). */
  scheduledDate?: string;
  /** Franja horaria elegida en la agenda (ej: "09:00 AM - 11:00 AM"). */
  timeSlot?: string;
  completedAt?: string;
}

export type AppointmentStatus = 'scheduled' | 'in_progress' | 'completed' | 'cancelled';

export interface Appointment {
  id: string;
  serviceRequestId: string;
  clientId: string;
  clientName: string;
  technicianId: string;
  technicianName: string;
  branchId: string;
  date: string; // YYYY-MM-DD
  timeSlot: string; // "10:00 AM - 12:00 PM"
  locationType: 'home' | 'in_branch';
  address: string;
  status: AppointmentStatus;
  notes?: string;
}

export interface BranchPaymentConfig {
  culqiPublicKey?: string;
  culqiMerchantCode?: string;
  culqiEnabled: boolean;
  acceptCard: boolean;
  acceptYapePlin: boolean;
  acceptCash: boolean;
  qrCodeUrl?: string;
  deliveryBaseFee?: number;
}

export interface Branch {
  id: string;
  name: string;
  address: string;
  district: string;
  phone: string;
  schedule: string;
  rating: number;
  reviewsCount: number;
  imageUrl: string;
  isOpen: boolean;
  latitude: number;
  longitude: number;
  activeTechniciansCount: number;
  type?: 'jyp_owned' | 'external';
  ruc?: string;
  facadeUrl?: string;
  approvalStatus?: 'approved' | 'pending' | 'rejected';
  paymentConfig?: BranchPaymentConfig;
}

export type ProductCategory = 
  | 'storage' 
  | 'ram' 
  | 'gpu' 
  | 'power_supply' 
  | 'thermal_paste' 
  | 'networking' 
  | 'peripherals' 
  | 'tools';

export interface Product {
  id: string;
  branchId: string;
  name: string;
  category: ProductCategory;
  categoryLabel: string;
  price: number; // In PEN (S/.)
  costPrice: number;
  stock: number;
  minStockAlert: number;
  sku: string;
  imageUrl: string;
  description: string;
  brand: string;
  warrantyMonths: number;
  isAvailable: boolean;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export type OrderStatus = 'awaiting_payment' | 'pending' | 'preparing' | 'ready_for_pickup' | 'in_delivery' | 'delivered' | 'cancelled';
export type DeliveryType = 'pickup_store' | 'delivery_express';

export interface Order {
  id: string;
  orderNumber: string;
  clientId: string;
  clientName: string;
  clientPhone: string;
  branchId: string;
  branchName: string;
  items: {
    productId: string;
    productName: string;
    sku: string;
    price: number;
    quantity: number;
    imageUrl: string;
  }[];
  subtotal: number;
  tax: number;
  deliveryFee: number;
  total: number;
  deliveryType: DeliveryType;
  deliveryAddress?: string;
  status: OrderStatus;
  paymentMethod: 'yape' | 'plin' | 'card' | 'cash';
  /** Datos del checkout (no se persisten en la entidad de dominio). */
  culqiToken?: string;
  qrData?: string;
  culqiStatus?: string;
  createdAt: string;
}

/** Resultado del checkout real contra el backend. */
export interface CheckoutResult {
  orderId: string;
  orderNumber: string;
  qrData?: string;
  status: OrderStatus;
}

export interface TechWallet {
  technicianId: string;
  balance: number; // Saldo disponible en S/.
  totalEarned: number;
  platformCommissionPending: number;
  lastRechargeDate?: string;
  transactions: {
    id: string;
    amount: number;
    type: 'earning' | 'commission_fee' | 'recharge' | 'withdrawal';
    description: string;
    date: string;
  }[];
}

export interface TechStats {
  technicianId: string;
  rating: number;
  reviewsCount: number;
  totalCompleted: number;
  onTimeRate: number; // e.g. 98%
  activeStatus: 'online' | 'busy' | 'offline';
}

/** Perfil profesional del técnico autenticado (SPEC-QA-WEB-002, RF-02). */
export interface TechProfessionalSpecialty {
  especialidadId: string;
  nombre: string;
  categoriaId?: string;
  precioBase: number;
  tiempoEstimadoMinutos: number;
  aniosExperiencia: number;
}

export interface TechProfessionalCertificate {
  id: string;
  titulo: string;
  institucion: string;
  nivelPrestigio?: string;
  documentoUrl?: string;
  fechaEmision?: string;
  estadoRevision: 'PENDIENTE' | 'APROBADO' | 'RECHAZADO';
}

export interface TechProfessionalProfile {
  tecnicoId: string;
  usuarioId: string;
  fullName: string;
  avatarUrl?: string;
  dniRuc?: string;
  email?: string;
  phone?: string;
  district?: string;
  verificationStatus: 'pending' | 'approved' | 'rejected';
  tipoVinculo?: 'INDEPENDIENTE' | 'EMPLEADO_SUCURSAL';
  branchId?: string;
  branchName?: string;
  academicPrestige?: AcademicPrestige;
  experienciaDescripcion?: string;
  disponible: boolean;
  radioCoberturaKm: number;
  rating: number | null;
  reviewsCount: number;
  totalCompleted: number;
  onTimeRate: number | null;
  tasaAceptacion: number | null;
  especialidades: TechProfessionalSpecialty[];
  certificados: TechProfessionalCertificate[];
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  senderId: string;
  senderName: string;
  senderRole: UserRole;
  text: string;
  timestamp: string;
  isRead: boolean;
  attachmentUrl?: string;
}

export interface ChatConversation {
  id: string;
  relatedServiceId?: string;
  participantOne: { id: string; name: string; role: UserRole; avatar: string };
  participantTwo: { id: string; name: string; role: UserRole; avatar: string };
  lastMessage: string;
  lastMessageTime: string;
  unreadCount: number;
}

/** Lugar de atención guardado por el cliente (direcciones frecuentes). */
export interface SavedLocation {
  id: number;
  etiqueta: string;
  direccion: string;
  distrito?: string;
  referencia?: string;
  latitud?: number;
  longitud?: number;
  es_principal?: boolean;
}
