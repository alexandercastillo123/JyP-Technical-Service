import '../../core/constants/app_constants.dart';
import '../../domain/appointments/models/appointment_models.dart';
import '../../domain/auth/models/user_model.dart';
import '../../domain/chat/models/chat_models.dart';
import '../../domain/services/models/service_models.dart';
import '../../domain/store/models/store_models.dart';
import '../../domain/technician/models/technician_models.dart';
import 'api_client.dart';

/// Mapea los JSON del backend (snake_case, ids numéricos) a las entidades
/// de dominio de la app. Las URLs de upload se prefijan con el origen del API
/// y se firman con el JWT en memoria (los archivos /uploads lo exigen, PROP-01).
String? absoluteUrl(String? path) {
  if (path == null || path.isEmpty) return null;
  if (path.startsWith('http')) return path;
  var url = '${AppConstants.apiOrigin}$path';
  if (path.startsWith('/uploads/')) {
    final token = ApiClient.currentToken;
    if (token != null && token.isNotEmpty) {
      url = '$url${path.contains('?') ? '&' : '?'}token=$token';
    }
  }
  return url;
}

DateTime parseDate(dynamic v) {
  if (v == null) return DateTime.now();
  return DateTime.tryParse(v.toString()) ?? DateTime.now();
}

double parseDouble(dynamic v, [double fallback = 0]) {
  if (v == null) return fallback;
  if (v is num) return v.toDouble();
  return double.tryParse(v.toString()) ?? fallback;
}

int parseInt(dynamic v, [int fallback = 0]) {
  if (v == null) return fallback;
  if (v is num) return v.toInt();
  return int.tryParse(v.toString()) ?? fallback;
}

String parseString(dynamic v, [String fallback = '']) {
  if (v == null) return fallback;
  return v.toString();
}

// ─── Auth ─────────────────────────────────────────────────────

AcademicPrestige prestigeFromBackend(String? v) {
  switch (v) {
    case 'ALTO_PRESTIGIO':
      return AcademicPrestige.highPrestige;
    case 'OTRO_INSTITUTO':
      return AcademicPrestige.otherInstitute;
    case 'EMPIRICO_SIN_CERTIFICADO':
      return AcademicPrestige.empirical;
    default:
      return AcademicPrestige.highPrestige;
  }
}

String prestigeToBackend(AcademicPrestige p) {
  switch (p) {
    case AcademicPrestige.highPrestige:
      return 'ALTO_PRESTIGIO';
    case AcademicPrestige.otherInstitute:
      return 'OTRO_INSTITUTO';
    case AcademicPrestige.empirical:
      return 'EMPIRICO_SIN_CERTIFICADO';
  }
}

UserEntity userFromBackend(Map<String, dynamic> j) {
  final tecnico = j['tecnico'] as Map<String, dynamic>?;
  final certificados = (j['certificados'] as List<dynamic>? ?? [])
      .map((c) => c as Map<String, dynamic>)
      .map((c) => TechCertificate(
            id: parseString(c['id']),
            title: parseString(c['titulo']),
            institution: parseString(c['institucion']),
            prestige: prestigeFromBackend(c['nivel_prestigio'] as String?),
            documentUrl: parseString(c['documento_url']),
            isApproved: c['estado_revision'] == 'APROBADO',
            emissionDate:
                c['fecha_emision'] != null ? parseDate(c['fecha_emision']) : null,
          ))
      .toList();

  return UserEntity(
    id: parseString(j['id']),
    email: parseString(j['correo']),
    fullName: parseString(j['nombre_completo']),
    phone: parseString(j['telefono']),
    role: UserRole.fromString(parseString(j['rol'], 'cliente')),
    avatarUrl: absoluteUrl(j['avatar_url'] as String?),
    address: j['direccion'] as String?,
    dniRuc: j['documento_entidad'] as String?,
    dniFrontPhotoUrl: absoluteUrl(j['foto_di_frontal_url'] as String?),
    dniBackPhotoUrl: absoluteUrl(j['foto_di_dorsal_url'] as String?),
    createdAt: parseDate(j['creado_en']),
    isVerified: j['es_verificado'] == 1 || j['es_verificado'] == true,
    isBranchEmployee: tecnico?['tipo_vinculo'] == 'EMPLEADO_SUCURSAL',
    branchId: tecnico?['Sucursal_id']?.toString(),
    academicPrestige:
        prestigeFromBackend(tecnico?['nivel_prestigio_academico'] as String?),
    empiricalBio: tecnico?['explicacion_experiencia'] as String?,
    certificates: certificados,
    baseHourlyRate: 45.0,
  );
}

// ─── Servicios ────────────────────────────────────────────────

UrgencyLevel urgencyFromBackend(String? v) {
  switch (v) {
    case 'BAJA':
      return UrgencyLevel.low;
    case 'ALTA':
      return UrgencyLevel.high;
    case 'URGENTE':
      return UrgencyLevel.emergency;
    default:
      return UrgencyLevel.medium;
  }
}

String urgencyToBackend(UrgencyLevel u) {
  switch (u) {
    case UrgencyLevel.low:
      return 'BAJA';
    case UrgencyLevel.medium:
      return 'NORMAL';
    case UrgencyLevel.high:
      return 'ALTA';
    case UrgencyLevel.emergency:
      return 'URGENTE';
  }
}

TechnicianOffer offerFromBackend(Map<String, dynamic> j) {
  final tecnico = j['tecnico'] as Map<String, dynamic>?;
  final sucursal = j['sucursal'] as Map<String, dynamic>?;
  final bool ofertanteEsSucursal = j['ofertado_por_tipo'] == 'SUCURSAL';
  final String? avatarRaw = ofertanteEsSucursal
      ? (sucursal?['imagen_url'] as String?)
      : (tecnico?['avatar_url'] as String?);

  return TechnicianOffer(
    id: parseString(j['id']),
    serviceRequestId: parseString(j['solicitud_servicio_id']),
    technicianId: ofertanteEsSucursal
        ? parseString(j['sucursal_id'])
        : parseString(j['tecnico_id']),
    technicianName: ofertanteEsSucursal
        ? parseString(sucursal?['nombre'], 'Sucursal')
        : parseString(tecnico?['nombre_completo'], 'Técnico'),
    technicianRating: ofertanteEsSucursal
        ? parseDouble(sucursal?['calificacion'], 5)
        : parseDouble(tecnico?['calificacion_promedio'], 5),
    technicianAvatar: absoluteUrl(avatarRaw),
    proposedPrice: parseDouble(j['precio_oferta']),
    estimatedArrival: parseString(j['tiempo_estimado_llegada'], 'Por confirmar'),
    message: parseString(j['descripcion_oferta']),
    isCounterOffer: j['es_contrapropuesta'] == 1 || j['es_contrapropuesta'] == true,
    createdAt: parseDate(j['creado_en']),
  );
}

ServiceCategory categoryFromBackend(Map<String, dynamic> j) {
  return ServiceCategory(
    id: parseString(j['id']),
    nombre: parseString(j['nombre']),
    descripcion: parseString(j['descripcion']),
    precioBase: parseDouble(j['precio_base']),
    icono: j['icono'] as String?,
  );
}

ServiceRequest serviceRequestFromBackend(Map<String, dynamic> j,
    {List<TechnicianOffer> offers = const []}) {
  final categoria = j['categoria'] as Map<String, dynamic>?;
  final cliente = j['cliente'] as Map<String, dynamic>?;
  final tecnico = j['tecnico'] as Map<String, dynamic>?;
  final imagenes = (j['imagenes'] as List<dynamic>? ?? [])
      .map((i) => absoluteUrl((i as Map<String, dynamic>)['url_imagen'] as String?))
      .whereType<String>()
      .toList();

  return ServiceRequest(
    id: parseString(j['id']),
    clientId: parseString(j['cliente_id']),
    clientName: parseString(cliente?['nombre_completo'], 'Cliente'),
    clientPhone: parseString(cliente?['telefono']),
    clientAddress: parseString(j['direccion_texto']),
    title: parseString(j['titulo']),
    category: parseString(categoria?['nombre'], 'Servicio técnico'),
    categoryId: categoria?['id']?.toString(),
    description: parseString(j['descripcion']),
    urgency: urgencyFromBackend(j['prioridad'] as String?),
    photos: imagenes,
    estimatedBudget: parseDouble(j['presupuesto_inicial_cliente']),
    priceMin: parseDouble(j['precio_minimo_permitido']),
    priceMax: parseDouble(j['precio_maximo_permitido']),
    status: ServiceStatus.fromBackend(parseString(j['estado'], 'PENDIENTE')),
    createdAt: parseDate(j['creado_en']),
    scheduledDate: j['fecha_programada'] != null
        ? parseDate(j['fecha_programada'])
        : (j['fecha_solicitud'] != null ? parseDate(j['fecha_solicitud']) : null),
    timeSlot: j['franja_horaria'] as String?,
    offers: offers,
    assignedTechnicianId: tecnico?['id']?.toString(),
    assignedTechnicianName: tecnico?['nombre_completo'] as String?,
    assignedTechnicianPhone: tecnico?['telefono'] as String?,
    assignedTechnicianAvatar: absoluteUrl(tecnico?['avatar_url'] as String?),
    agreedPrice: j['precio_final_acordado'] != null
        ? parseDouble(j['precio_final_acordado'])
        : null,
    chatEnabled: j['chat_habilitado'] == 1 || j['chat_habilitado'] == true,
    cancelReason: j['motivo_cancelacion'] as String?,
    requestType: j['tipo_solicitud'] == 'DIRECTA_SUCURSAL'
        ? 'direct_branch'
        : 'marketplace',
    branchId: j['sucursal_id']?.toString(),
  );
}

// ─── Citas ────────────────────────────────────────────────────

AppointmentStatus appointmentStatusFromBackend(String estado) {
  switch (estado) {
    case 'EN_CAMINO':
      return AppointmentStatus.techEnRoute;
    case 'EN_PUNTO':
      return AppointmentStatus.arrivedAtPoint;
    case 'EN_DIAGNOSTICO':
      return AppointmentStatus.inDiagnosis;
    case 'EN_PROGRESO':
      return AppointmentStatus.inProgress;
    case 'COMPLETADO':
    case 'CONFIRMADO':
      return AppointmentStatus.completed;
    case 'CANCELADO':
      return AppointmentStatus.cancelled;
    default:
      return AppointmentStatus.scheduled;
  }
}

String appointmentStatusToBackend(AppointmentStatus s) {
  switch (s) {
    case AppointmentStatus.scheduled:
      return 'ASIGNADO';
    case AppointmentStatus.techEnRoute:
      return 'EN_CAMINO';
    case AppointmentStatus.arrivedAtPoint:
      return 'EN_PUNTO';
    case AppointmentStatus.inDiagnosis:
      return 'EN_DIAGNOSTICO';
    case AppointmentStatus.inProgress:
      return 'EN_PROGRESO';
    case AppointmentStatus.completed:
      return 'COMPLETADO';
    case AppointmentStatus.cancelled:
      return 'CANCELADO';
  }
}

Appointment appointmentFromBackend(Map<String, dynamic> j) {
  final cliente = j['cliente'] as Map<String, dynamic>?;
  final tecnico = j['tecnico'] as Map<String, dynamic>?;

  return Appointment(
    id: parseString(j['id']),
    serviceRequestId: parseString(j['id']),
    serviceTitle: parseString(j['titulo']),
    category: parseString((j['categoria'] as Map?)?['nombre'], 'Servicio técnico'),
    clientId: parseString(j['cliente_id']),
    clientName: parseString(cliente?['nombre_completo'], 'Cliente'),
    clientPhone: parseString(cliente?['telefono']),
    clientAddress: parseString(j['direccion_texto']),
    technicianId: parseString(j['tecnico_id'], '0'),
    technicianName: parseString(tecnico?['nombre_completo'], 'Técnico'),
    technicianPhone: parseString(tecnico?['telefono']),
    technicianRating: parseDouble(tecnico?['calificacion_promedio'], 5),
    technicianAvatar: absoluteUrl(tecnico?['avatar_url'] as String?),
    technicianUserId: parseString(tecnico?['id'], '0'),
    scheduledDate: parseDate(j['fecha_solicitud']),
    timeSlot: parseString(j['franja_horaria'], 'Por confirmar'),
    agreedPrice: parseDouble(j['precio_final_acordado']),
    status: appointmentStatusFromBackend(parseString(j['estado'], 'ASIGNADO')),
    cancellationReason: j['motivo_cancelacion'] as String?,
    latitude: j['latitud'] != null ? parseDouble(j['latitud']) : null,
    longitude: j['longitud'] != null ? parseDouble(j['longitud']) : null,
    createdAt: parseDate(j['creado_en']),
  );
}

// ─── Chat ─────────────────────────────────────────────────────

ChatMessage chatMessageFromBackend(Map<String, dynamic> j, String currentUserId) {
  return ChatMessage(
    id: parseString(j['id']),
    conversationId: parseString(j['solicitud_id']),
    senderId: parseString(j['remitente_id']),
    senderName: parseString(j['remitente_nombre'], 'Usuario'),
    isMe: parseString(j['remitente_id']) == currentUserId,
    text: parseString(j['contenido']),
    timestamp: parseDate(j['created_at']),
    isRead: j['leido'] == 1 || j['leido'] == true,
    attachmentUrl: absoluteUrl(j['adjunto_url'] as String?),
  );
}

ChatConversation conversationFromBackend(Map<String, dynamic> j) {
  final other = j['other'] as Map<String, dynamic>?;
  return ChatConversation(
    id: parseString(j['solicitud_id']),
    otherUserId: parseString(other?['id'], '0'),
    otherUserName: parseString(other?['nombre'], 'Usuario'),
    otherUserAvatar: absoluteUrl(other?['avatar'] as String?),
    otherUserRole: parseString(other?['rol'], 'Usuario'),
    lastMessage: parseString(j['last_message']),
    lastMessageTime: j['last_message_time'] != null
        ? parseDate(j['last_message_time'])
        : DateTime.now(),
    unreadCount: parseInt(j['unread_count']),
    isOnline: true,
  );
}

// ─── Tienda ───────────────────────────────────────────────────

Branch branchFromBackend(Map<String, dynamic> j) {
  return Branch(
    id: parseString(j['id']),
    name: parseString(j['nombre']),
    address: parseString(j['direccion']),
    district: parseString(j['distrito']),
    phone: parseString(j['telefono']),
    schedule: parseString(j['horario_atencion']),
    rating: parseDouble(j['calificacion'], 5),
    reviewsCount: 0,
    imageUrl: absoluteUrl(j['imagen_url'] as String?) ?? '',
    isOpen: j['esta_abierta'] == 1 || j['esta_abierta'] == true,
    latitude: parseDouble(j['latitud']),
    longitude: parseDouble(j['longitud']),
    deliveryBaseFee: parseDouble(j['costo_envio_base']),
  );
}

Product productFromBackend(Map<String, dynamic> j) {
  Map<String, String> specs = {};
  if (j['especificaciones'] is Map) {
    specs = (j['especificaciones'] as Map)
        .map((k, v) => MapEntry(k.toString(), v.toString()));
  }
  return Product(
    id: parseString(j['id']),
    branchId: parseString(j['sucursal_id']),
    branchName: parseString(j['sucursal_nombre'], 'J&P'),
    name: parseString(j['nombre']),
    description: parseString(j['descripcion']),
    price: parseDouble(j['precio']),
    originalPrice:
        j['precio_original'] != null ? parseDouble(j['precio_original']) : null,
    stock: parseInt(j['stock']),
    category: parseString(j['categoria'], 'General'),
    imageUrl: absoluteUrl(j['imagen_url'] as String?) ?? '',
    rating: parseDouble(j['calificacion_promedio'], 0),
    isFeatured: j['destacado'] == 1 || j['destacado'] == true,
    specs: specs,
  );
}

OrderStatus orderStatusFromBackend(String? v) {
  switch (v) {
    case 'PAGADO':
      return OrderStatus.confirmed;
    case 'EN_PREPARACION':
      return OrderStatus.preparing;
    case 'LISTO_PARA_RECOJO':
      return OrderStatus.readyForPickup;
    case 'EN_CAMINO':
    case 'EN_PUNTO_ENTREGA':
      return OrderStatus.outForDelivery;
    case 'ENTREGADO':
      return OrderStatus.delivered;
    case 'CANCELADO':
      return OrderStatus.cancelled;
    default:
      return OrderStatus.pending;
  }
}

String orderStatusToBackend(OrderStatus s) {
  switch (s) {
    case OrderStatus.pending:
      return 'PAGADO';
    case OrderStatus.confirmed:
      return 'PAGADO';
    case OrderStatus.preparing:
      return 'EN_PREPARACION';
    case OrderStatus.readyForPickup:
      return 'LISTO_PARA_RECOJO';
    case OrderStatus.outForDelivery:
      return 'EN_CAMINO';
    case OrderStatus.delivered:
      return 'ENTREGADO';
    case OrderStatus.cancelled:
      return 'CANCELADO';
  }
}

PaymentMethod paymentMethodFromBackend(String? v) {
  switch (v) {
    case 'CULQI_ONLINE':
      return PaymentMethod.card;
    case 'CULQI_QR':
      return PaymentMethod.yapePlin;
    case 'CONTRAENTREGA_POS':
      return PaymentMethod.storePickup;
    default:
      return PaymentMethod.cash;
  }
}

Order orderFromBackend(Map<String, dynamic> j) {
  final items = (j['items'] as List<dynamic>? ?? [])
      .map((it) => it as Map<String, dynamic>)
      .map((it) => CartItem(
            product: Product(
              id: parseString(it['producto_id']),
              branchId: parseString(j['sucursal_id']),
              branchName: parseString(j['sucursal_nombre']),
              name: parseString(it['producto_nombre']),
              description: '',
              price: parseDouble(it['precio_unitario']),
              stock: 0,
              category: '',
              imageUrl: absoluteUrl(it['imagen_url'] as String?) ?? '',
            ),
            quantity: parseInt(it['cantidad']),
          ))
      .toList();

  return Order(
    id: parseString(j['id']),
    clientId: parseString(j['comprador_id']),
    clientName: parseString((j['comprador'] as Map?)?['nombre_completo'], 'Cliente'),
    clientPhone: parseString((j['comprador'] as Map?)?['telefono']),
    branchId: parseString(j['sucursal_id']),
    branchName: parseString(j['sucursal_nombre']),
    items: items,
    subtotal: parseDouble(j['subtotal']),
    deliveryFee: parseDouble(j['costo_envio']),
    total: parseDouble(j['total']),
    paymentMethod: paymentMethodFromBackend(j['metodo_pago'] as String?),
    isDelivery: j['tipo_entrega'] == 'DELIVERY_EXPRESS',
    deliveryAddress: j['direccion_entrega'] as String?,
    status: orderStatusFromBackend(j['estado'] as String?),
    createdAt: parseDate(j['creado_en']),
    orderNumber: _nullableString(j['numero_pedido']),
    culqiChargeId: _nullableString(j['culqi_charge_id']),
    culqiStatus: _nullableString(j['culqi_status']),
    qrData: _nullableString(j['qr_data']),
  );
}

String? _nullableString(dynamic value) {
  if (value == null) return null;
  final text = value.toString().trim();
  return text.isEmpty ? null : text;
}

// ─── Técnico (billetera) ──────────────────────────────────────

TransactionType transactionTypeFromBackend(String? v, double monto) {
  switch (v) {
    case 'INGRESO_SERVICIO':
      return TransactionType.jobEarning;
    case 'COMISION_PLATAFORMA':
      return TransactionType.commissionDeduction;
    case 'RETIRO_BANCARIO':
      return TransactionType.withdrawal;
    default:
      return monto >= 0 ? TransactionType.recharge : TransactionType.commissionDeduction;
  }
}

WalletTransaction walletTransactionFromBackend(Map<String, dynamic> j) {
  final monto = parseDouble(j['monto']);
  return WalletTransaction(
    id: parseString(j['id']),
    title: parseString(j['descripcion'], 'Movimiento'),
    amount: monto.abs(),
    type: transactionTypeFromBackend(j['tipo_movimiento'] as String?, monto),
    date: parseDate(j['creado_en']),
    paymentMethod: parseString(j['metodo_pago'], 'App'),
  );
}
