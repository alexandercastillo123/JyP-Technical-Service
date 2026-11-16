import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../domain/appointments/models/appointment_models.dart';
import '../../domain/appointments/repositories/appointment_repository.dart';

class AppointmentState {
  final List<Appointment> appointments;
  final bool isLoading;
  final String? error;

  const AppointmentState({
    this.appointments = const [],
    this.isLoading = false,
    this.error,
  });

  AppointmentState copyWith({
    List<Appointment>? appointments,
    bool? isLoading,
    String? error,
  }) {
    return AppointmentState(
      appointments: appointments ?? this.appointments,
      isLoading: isLoading ?? this.isLoading,
      error: error,
    );
  }
}

class AppointmentController extends StateNotifier<AppointmentState> {
  final IAppointmentRepository _repository;

  AppointmentController(this._repository) : super(const AppointmentState()) {
    loadAppointments();
  }

  Future<void> loadAppointments({String? clientId}) async {
    state = state.copyWith(isLoading: true, error: null);
    try {
      final list = await _repository.getAppointmentsForClient(clientId ?? '');
      state = state.copyWith(appointments: list, isLoading: false);
    } catch (e) {
      state = state.copyWith(isLoading: false, error: e.toString());
    }
  }

  /// Carga las solicitudes/citas dirigidas a la sucursal autenticada.
  Future<void> loadBranchAppointments() async {
    state = state.copyWith(isLoading: true, error: null);
    try {
      final list = await _repository.getAppointmentsForBranch('');
      state = state.copyWith(appointments: list, isLoading: false);
    } catch (e) {
      state = state.copyWith(isLoading: false, error: e.toString());
    }
  }

  /// Garantiza que la cita [id] esté en el estado (la trae del backend si falta).
  Future<void> ensureLoaded(String id) async {
    if (state.appointments.any((a) => a.id == id)) return;
    try {
      final appointment = await _repository.getAppointmentById(id);
      final list = List<Appointment>.from(state.appointments)..add(appointment);
      state = state.copyWith(appointments: list);
    } catch (e) {
      state = state.copyWith(error: e.toString());
    }
  }

  Future<void> updateStatus(String appointmentId, AppointmentStatus status) async {
    try {
      final updated = await _repository.updateStatus(appointmentId, status);
      final list = state.appointments.map((a) => a.id == appointmentId ? updated : a).toList();
      state = state.copyWith(appointments: list);
    } catch (e) {
      state = state.copyWith(error: e.toString());
    }
  }

  Future<bool> cancelAppointment(String appointmentId, String reason) async {
    state = state.copyWith(isLoading: true);
    try {
      final updated = await _repository.cancelAppointment(appointmentId, reason);
      final list = state.appointments.map((a) => a.id == appointmentId ? updated : a).toList();
      state = state.copyWith(appointments: list, isLoading: false);
      return true;
    } catch (e) {
      state = state.copyWith(isLoading: false, error: e.toString());
      return false;
    }
  }
}
