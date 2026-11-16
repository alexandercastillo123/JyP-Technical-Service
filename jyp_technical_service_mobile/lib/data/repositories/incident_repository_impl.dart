import 'package:dio/dio.dart';
import '../api/api_client.dart';
import '../../domain/incidents/models/incident_models.dart';
import '../../domain/incidents/repositories/incident_repository.dart';

class IncidentRepositoryImpl implements IIncidentRepository {
  final ApiClient _api;

  IncidentRepositoryImpl({ApiClient? api}) : _api = api ?? ApiClient();

  @override
  Future<void> reportIncident({
    required int reportedUserId,
    int? solicitudId,
    required IncidentType type,
    required String description,
    String? evidencePath,
  }) async {
    final form = <String, dynamic>{
      'denunciado_id': reportedUserId,
      'tipo_incidencia': type.backendCode,
      'descripcion': description.trim(),
      if (solicitudId != null) 'solicitud_id': solicitudId,
    };
    if (evidencePath != null && evidencePath.isNotEmpty) {
      form['evidencia'] = await MultipartFile.fromFile(evidencePath);
    }
    await _api.postForm<Map<String, dynamic>>(
      '/incidents',
      FormData.fromMap(form),
    );
  }
}
