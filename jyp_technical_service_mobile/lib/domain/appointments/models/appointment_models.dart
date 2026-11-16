enum AppointmentStatus {
  scheduled,
  techEnRoute,
  arrivedAtPoint,
  inDiagnosis,
  inProgress,
  completed,
  cancelled;

  String get label {
    switch (this) {
      case AppointmentStatus.scheduled:
        return 'Programada';
      case AppointmentStatus.techEnRoute:
        return 'Técnico en Camino';
      case AppointmentStatus.arrivedAtPoint:
        return 'En el Punto (Esperando)';
      case AppointmentStatus.inDiagnosis:
        return 'En Diagnóstico';
      case AppointmentStatus.inProgress:
        return 'Trabajo en Progreso';
      case AppointmentStatus.completed:
        return 'Completado (Pago Directo)';
      case AppointmentStatus.cancelled:
        return 'Cancelado';
    }
  }

  int get stepIndex {
    switch (this) {
      case AppointmentStatus.scheduled:
        return 0;
      case AppointmentStatus.techEnRoute:
        return 1;
      case AppointmentStatus.arrivedAtPoint:
        return 2;
      case AppointmentStatus.inDiagnosis:
      case AppointmentStatus.inProgress:
        return 3;
      case AppointmentStatus.completed:
        return 4;
      case AppointmentStatus.cancelled:
        return -1;
    }
  }
}

class Appointment {
  final String id;
  final String serviceRequestId;
  final String serviceTitle;
  final String category;
  final String clientId;
  final String clientName;
  final String clientPhone;
  final String clientAddress;
  final String technicianId;
  final String technicianName;
  final String technicianPhone;
  final double technicianRating;
  final String? technicianAvatar;
  /// Usuario del técnico asignado (backend `tecnico.id`), necesario para
  /// calificar y reportar incidencias contra él.
  final String technicianUserId;
  final DateTime scheduledDate;
  final String timeSlot;
  final double agreedPrice;
  final AppointmentStatus status;
  final String? cancellationReason;
  final double? latitude;
  final double? longitude;
  final DateTime createdAt;

  const Appointment({
    required this.id,
    required this.serviceRequestId,
    required this.serviceTitle,
    required this.category,
    required this.clientId,
    required this.clientName,
    required this.clientPhone,
    required this.clientAddress,
    required this.technicianId,
    required this.technicianName,
    required this.technicianPhone,
    required this.technicianRating,
    this.technicianAvatar,
    this.technicianUserId = '0',
    required this.scheduledDate,
    required this.timeSlot,
    required this.agreedPrice,
    this.status = AppointmentStatus.scheduled,
    this.cancellationReason,
    this.latitude,
    this.longitude,
    required this.createdAt,
  });

  Appointment copyWith({
    AppointmentStatus? status,
    String? cancellationReason,
  }) {
    return Appointment(
      id: id,
      serviceRequestId: serviceRequestId,
      serviceTitle: serviceTitle,
      category: category,
      clientId: clientId,
      clientName: clientName,
      clientPhone: clientPhone,
      clientAddress: clientAddress,
      technicianId: technicianId,
      technicianName: technicianName,
      technicianPhone: technicianPhone,
      technicianRating: technicianRating,
      technicianAvatar: technicianAvatar,
      technicianUserId: technicianUserId,
      scheduledDate: scheduledDate,
      timeSlot: timeSlot,
      agreedPrice: agreedPrice,
      status: status ?? this.status,
      cancellationReason: cancellationReason ?? this.cancellationReason,
      latitude: latitude,
      longitude: longitude,
      createdAt: createdAt,
    );
  }
}
