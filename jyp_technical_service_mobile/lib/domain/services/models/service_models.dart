enum UrgencyLevel {
  low,
  medium,
  high,
  emergency;

  String get label {
    switch (this) {
      case UrgencyLevel.low:
        return 'Baja (Programable)';
      case UrgencyLevel.medium:
        return 'Media (24-48 hrs)';
      case UrgencyLevel.high:
        return 'Alta (Mismo día)';
      case UrgencyLevel.emergency:
        return 'Urgente (Inmediato)';
    }
  }
}

/// Categoría de servicio tal como la expone el backend (GET /services/categorias).
class ServiceCategory {
  final String id;
  final String nombre;
  final String descripcion;
  final double precioBase;
  final String? icono;

  const ServiceCategory({
    required this.id,
    required this.nombre,
    this.descripcion = '',
    this.precioBase = 0,
    this.icono,
  });
}

/// Especialidad del catálogo backend (GET /services/especialidades).
/// El técnico la selecciona al registrarse para alimentar el algoritmo.
class ServiceSpecialty {
  final int id;
  final String nombre;
  final String descripcion;
  final double precioReferencial;

  const ServiceSpecialty({
    required this.id,
    required this.nombre,
    this.descripcion = '',
    this.precioReferencial = 0,
  });
}

/// Estados alineados con el backend: PENDIENTE → OFERTADO → ASIGNADO → EN_CAMINO →
/// EN_DIAGNOSTICO → EN_PROGRESO → CONFIRMADO → CANCELADO
enum ServiceStatus {
  pending,
  offersReceived,
  assigned,
  onTheWay,
  inDiagnosis,
  inProgress,
  confirmed,
  completed,
  cancelled;

  String get label {
    switch (this) {
      case ServiceStatus.pending:
        return 'Pendiente';
      case ServiceStatus.offersReceived:
        return 'Ofertas Recibidas';
      case ServiceStatus.assigned:
        return 'Técnico Asignado';
      case ServiceStatus.onTheWay:
        return 'En Camino';
      case ServiceStatus.inDiagnosis:
        return 'En Diagnóstico';
      case ServiceStatus.inProgress:
        return 'En Progreso';
      case ServiceStatus.confirmed:
        return 'Confirmado';
      case ServiceStatus.completed:
        return 'Completado';
      case ServiceStatus.cancelled:
        return 'Cancelado';
    }
  }

  /// Convierte la clave de backend (snake_case) al enum de Flutter.
  static ServiceStatus fromBackend(String key) {
    switch (key.toUpperCase()) {
      case 'PENDIENTE':
        return ServiceStatus.pending;
      case 'OFERTADO':
        return ServiceStatus.offersReceived;
      case 'ASIGNADO':
        return ServiceStatus.assigned;
      case 'EN_CAMINO':
        return ServiceStatus.onTheWay;
      case 'EN_DIAGNOSTICO':
        return ServiceStatus.inDiagnosis;
      case 'EN_PROGRESO':
        return ServiceStatus.inProgress;
      case 'CONFIRMADO':
        return ServiceStatus.confirmed;
      case 'CANCELADO':
        return ServiceStatus.cancelled;
      default:
        return ServiceStatus.pending;
    }
  }
}

class TechnicianOffer {
  final String id;
  final String serviceRequestId;
  final String technicianId;
  final String technicianName;
  final double technicianRating;
  final String? technicianAvatar;
  final double proposedPrice;
  final String estimatedArrival;
  final String message;
  final bool isCounterOffer;
  final DateTime createdAt;

  const TechnicianOffer({
    required this.id,
    required this.serviceRequestId,
    required this.technicianId,
    required this.technicianName,
    required this.technicianRating,
    this.technicianAvatar,
    required this.proposedPrice,
    required this.estimatedArrival,
    required this.message,
    this.isCounterOffer = false,
    required this.createdAt,
  });
}

class ServiceRequest {
  final String id;
  final String clientId;
  final String clientName;
  final String clientPhone;
  final String clientAddress;
  final String title;
  final String category;

  /// Id real de la categoría en el backend (GET /services/categorias).
  final String? categoryId;

  final String description;
  final UrgencyLevel urgency;
  final List<String> photos;
  final double estimatedBudget;

  /// Margen regulado: -25% del estimado (nunca menos de S/. 35)
  final double? priceMin;

  /// Margen regulado: +40% del estimado
  final double? priceMax;

  final ServiceStatus status;
  final DateTime createdAt;
  final DateTime? scheduledDate;

  /// Franja horaria elegida en la agenda (ej: "09:00 AM - 11:00 AM").
  final String? timeSlot;

  final List<TechnicianOffer> offers;
  final String? assignedTechnicianId;
  final String? assignedTechnicianName;
  final String? assignedTechnicianPhone;
  final String? assignedTechnicianAvatar;
  final double? agreedPrice;

  /// Chat solo disponible tras aceptar oferta (candado estilo inDrive)
  final bool chatEnabled;

  final String? cancelReason;
  final String requestType; // 'marketplace' o 'direct_branch'
  final String? branchId;

  const ServiceRequest({
    required this.id,
    required this.clientId,
    required this.clientName,
    required this.clientPhone,
    required this.clientAddress,
    required this.title,
    required this.category,
    this.categoryId,
    required this.description,
    required this.urgency,
    this.photos = const [],
    required this.estimatedBudget,
    this.priceMin,
    this.priceMax,
    this.status = ServiceStatus.pending,
    required this.createdAt,
    this.scheduledDate,
    this.timeSlot,
    this.offers = const [],
    this.assignedTechnicianId,
    this.assignedTechnicianName,
    this.assignedTechnicianPhone,
    this.assignedTechnicianAvatar,
    this.agreedPrice,
    this.chatEnabled = false,
    this.cancelReason,
    this.requestType = 'marketplace',
    this.branchId,
  });

  ServiceRequest copyWith({
    ServiceStatus? status,
    List<TechnicianOffer>? offers,
    String? assignedTechnicianId,
    String? assignedTechnicianName,
    String? assignedTechnicianPhone,
    String? assignedTechnicianAvatar,
    double? agreedPrice,
    bool? chatEnabled,
    String? cancelReason,
    DateTime? scheduledDate,
    String? timeSlot,
    String? requestType,
    String? branchId,
  }) {
    return ServiceRequest(
      id: id,
      clientId: clientId,
      clientName: clientName,
      clientPhone: clientPhone,
      clientAddress: clientAddress,
      title: title,
      category: category,
      categoryId: categoryId,
      description: description,
      urgency: urgency,
      photos: photos,
      estimatedBudget: estimatedBudget,
      priceMin: priceMin,
      priceMax: priceMax,
      status: status ?? this.status,
      createdAt: createdAt,
      scheduledDate: scheduledDate ?? this.scheduledDate,
      timeSlot: timeSlot ?? this.timeSlot,
      offers: offers ?? this.offers,
      assignedTechnicianId: assignedTechnicianId ?? this.assignedTechnicianId,
      assignedTechnicianName: assignedTechnicianName ?? this.assignedTechnicianName,
      assignedTechnicianPhone: assignedTechnicianPhone ?? this.assignedTechnicianPhone,
      assignedTechnicianAvatar: assignedTechnicianAvatar ?? this.assignedTechnicianAvatar,
      agreedPrice: agreedPrice ?? this.agreedPrice,
      chatEnabled: chatEnabled ?? this.chatEnabled,
      cancelReason: cancelReason ?? this.cancelReason,
      requestType: requestType ?? this.requestType,
      branchId: branchId ?? this.branchId,
    );
  }
}
