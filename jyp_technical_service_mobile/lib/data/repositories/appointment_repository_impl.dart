import 'package:dio/dio.dart';
import '../api/api_client.dart';
import '../api/api_mappers.dart';
import '../../domain/appointments/models/appointment_models.dart';
import '../../domain/appointments/repositories/appointment_repository.dart';

/// Las "citas" del dominio móvil se materializan con las solicitudes
/// asignadas del backend (estado ASIGNADO en adelante).
class AppointmentRepositoryImpl implements IAppointmentRepository {
  final ApiClient _api;

  AppointmentRepositoryImpl({ApiClient? api}) : _api = api ?? ApiClient();

  List<Map<String, dynamic>> _list(Response res) =>
      (res.data!['solicitudes'] as List<dynamic>)
          .map((s) => s as Map<String, dynamic>)
          .toList();

  bool _isAssigned(Map<String, dynamic> j) {
    const estados = ['ASIGNADO', 'EN_CAMINO', 'EN_PUNTO', 'EN_DIAGNOSTICO', 'EN_PROGRESO', 'CONFIRMADO', 'COMPLETADO'];
    return estados.contains(parseString(j['estado']));
  }

  @override
  Future<List<Appointment>> getAppointmentsForClient(String clientId) async {
    final res = await _api.get<Map<String, dynamic>>('/services/mis-solicitudes');
    return _list(res)
        .where(_isAssigned)
        .map(appointmentFromBackend)
        .toList();
  }

  @override
  Future<List<Appointment>> getAppointmentsForTechnician(String technicianId) async {
    final res = await _api.get<Map<String, dynamic>>('/services/tecnico/mis-servicios');
    return _list(res).map(appointmentFromBackend).toList();
  }

  @override
  Future<List<Appointment>> getAppointmentsForBranch(String branchId) async {
    final res = await _api.get<Map<String, dynamic>>('/services/sucursal/mis-servicios');
    return _list(res).map(appointmentFromBackend).toList();
  }

  @override
  Future<Appointment> getAppointmentById(String id) async {
    final res = await _api.get<Map<String, dynamic>>('/services/$id');
    return appointmentFromBackend(res.data!);
  }

  @override
  Future<Appointment> updateStatus(String id, AppointmentStatus status) async {
    String? confirmadoPor;
    if (status == AppointmentStatus.inProgress) {
      confirmadoPor = 'tecnico';
    }
    final res = await _api.put<Map<String, dynamic>>(
      '/services/$id/estado',
      data: {
        'nuevo_estado': appointmentStatusToBackend(status),
        if (confirmadoPor != null) 'confirmado_por': confirmadoPor,
      },
    );
    return appointmentFromBackend(res.data!);
  }

  @override
  Future<Appointment> cancelAppointment(String id, String reason) async {
    await _api.post<Map<String, dynamic>>(
      '/services/$id/cancel',
      data: {'motivo': reason, 'confirmacion_penalizacion': true},
    );
    return getAppointmentById(id);
  }

  @override
  Future<Appointment> createAppointment(Appointment appointment) async {
    // Las citas nacen al aceptar una oferta; aquí solo refrescamos del backend.
    return getAppointmentById(appointment.id);
  }
}
