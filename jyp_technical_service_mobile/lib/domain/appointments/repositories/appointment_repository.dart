import '../models/appointment_models.dart';

abstract class IAppointmentRepository {
  Future<List<Appointment>> getAppointmentsForClient(String clientId);
  Future<List<Appointment>> getAppointmentsForTechnician(String technicianId);
  Future<List<Appointment>> getAppointmentsForBranch(String branchId);
  Future<Appointment> getAppointmentById(String id);
  Future<Appointment> updateStatus(String id, AppointmentStatus status);
  Future<Appointment> cancelAppointment(String id, String reason);
  Future<Appointment> createAppointment(Appointment appointment);
}
