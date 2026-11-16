import '../models/incident_models.dart';

abstract class IIncidentRepository {
  /// Reporta una incidencia para arbitraje del administrador.
  /// [evidencePath] es opcional (foto de evidencia en el dispositivo).
  Future<void> reportIncident({
    required int reportedUserId,
    int? solicitudId,
    required IncidentType type,
    required String description,
    String? evidencePath,
  });
}
