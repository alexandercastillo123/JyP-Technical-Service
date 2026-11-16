import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../application/providers.dart';
import '../../core/utils/formatters.dart';
import '../../theme/app_theme.dart';
import '../../widgets/common_widgets.dart';

class AppointmentDetailScreen extends ConsumerWidget {
  final String appointmentId;

  const AppointmentDetailScreen({
    super.key,
    required this.appointmentId,
  });

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final appointmentState = ref.watch(appointmentProvider);
    final Appointment? appointment = appointmentState.appointments
            .any((a) => a.id == appointmentId)
        ? appointmentState.appointments.firstWhere((a) => a.id == appointmentId)
        : null;

    if (appointment == null) {
      Future.microtask(() => ref
          .read(appointmentProvider.notifier)
          .ensureLoaded(appointmentId));
      return const Scaffold(
        body: Center(child: CircularProgressIndicator()),
      );
    }

    return Scaffold(
      appBar: JypAppBar(
        title: 'Detalle de Cita Técnica',
        showBack: true,
        actions: [
          IconButton(
            icon: const Icon(Icons.share_outlined),
            onPressed: () {},
          ),
        ],
      ),
      body: Container(
        decoration: const BoxDecoration(gradient: AppColors.gradientDark),
        child: ListView(
          padding: const EdgeInsets.all(20),
          children: [
            // Status Banner
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: AppColors.surface1,
                borderRadius: BorderRadius.circular(16),
                border: Border.all(color: AppColors.primary.withOpacity(0.4)),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Text(
                        'ESTADO DEL SERVICIO',
                        style: TextStyle(
                          color: AppColors.primary,
                          fontWeight: FontWeight.bold,
                          fontSize: 11,
                          letterSpacing: 1.1,
                        ),
                      ),
                      StatusBadge(
                        label: appointment.status.label,
                        color: appointment.status == AppointmentStatus.cancelled
                            ? AppColors.error
                            : AppColors.primary,
                      ),
                    ],
                  ),
                  const SizedBox(height: 16),
                  // Visual Stepper
                  _buildStatusTimeline(appointment.status),
                ],
              ),
            ),
            const SizedBox(height: 16),

            if (appointment.status == AppointmentStatus.arrivedAtPoint) ...[
              Container(
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(
                  color: AppColors.surface2,
                  borderRadius: BorderRadius.circular(16),
                  border: Border.all(color: AppColors.warning),
                ),
                child: Column(
                  children: [
                    Row(
                      children: const [
                        Icon(Icons.doorbell_outlined, color: AppColors.warning, size: 24),
                        SizedBox(width: 10),
                        Expanded(
                          child: Text(
                            '¡El técnico está esperando en tu puerta!',
                            style: TextStyle(fontWeight: FontWeight.bold, fontSize: 14, color: AppColors.warning),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 8),
                    const Text(
                      'Tiempo de espera restante: 08:45 minutos antes de cancelación automática.',
                      style: TextStyle(fontSize: 12, color: AppColors.textMuted),
                    ),
                    const SizedBox(height: 14),
                    JypButton(
                      label: 'Confirmar que Recibí al Técnico',
                      icon: Icons.check_circle_rounded,
                      onPressed: () {
                        ref.read(appointmentProvider.notifier).updateStatus(
                            appointment.id, AppointmentStatus.inProgress);
                        ScaffoldMessenger.of(context).showSnackBar(
                          const SnackBar(content: Text('¡Inicio de labor confirmado!')),
                        );
                      },
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 16),
            ] else if (appointment.status == AppointmentStatus.completed) ...[
              Container(
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(
                  color: AppColors.success.withValues(alpha: 0.15),
                  borderRadius: BorderRadius.circular(16),
                  border: Border.all(color: AppColors.success),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: const [
                        Icon(Icons.verified_rounded, color: AppColors.success, size: 22),
                        SizedBox(width: 8),
                        Text(
                          'Servicio Finalizado Conforme',
                          style: TextStyle(color: AppColors.success, fontWeight: FontWeight.bold, fontSize: 15),
                        ),
                      ],
                    ),
                    const SizedBox(height: 6),
                    Text(
                      'Pago directo al técnico: ${Formatters.formatCurrency(appointment.agreedPrice)} en Efectivo o Yape (Cero pasarela en servicios).',
                      style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 16),
            ],

            // Technician Contact Card
            JypCard(
              padding: const EdgeInsets.all(16),
              child: Row(
                children: [
                  CircleAvatar(
                    radius: 28,
                    backgroundImage: appointment.technicianAvatar != null
                        ? NetworkImage(appointment.technicianAvatar!)
                        : null,
                    child: appointment.technicianAvatar == null
                        ? const Icon(Icons.person)
                        : null,
                  ),
                  const SizedBox(width: 14),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          appointment.technicianName,
                          style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16),
                        ),
                        const SizedBox(height: 3),
                        Row(
                          children: [
                            const Icon(Icons.star_rounded, color: AppColors.warning, size: 16),
                            const SizedBox(width: 4),
                            Text(
                              '${appointment.technicianRating} • Técnico Certificado J&P',
                              style: const TextStyle(fontSize: 12, color: AppColors.textMuted),
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),
                  IconButton(
                    onPressed: () => context.push('/client/chat/${appointment.serviceRequestId}'),
                    icon: Container(
                      padding: const EdgeInsets.all(10),
                      decoration: BoxDecoration(
                        color: AppColors.primarySurface,
                        shape: BoxShape.circle,
                        border: Border.all(color: AppColors.primary),
                      ),
                      child: const Icon(Icons.chat_bubble_outline_rounded, color: AppColors.primary, size: 20),
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 20),

            // Appointment Info Card
            JypCard(
              padding: const EdgeInsets.all(18),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    appointment.serviceTitle,
                    style: Theme.of(context).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.bold),
                  ),
                  const SizedBox(height: 14),
                  const Divider(color: AppColors.border),
                  const SizedBox(height: 14),
                  _buildDetailRow(Icons.calendar_today_rounded, 'Fecha y Horario',
                      '${Formatters.formatDate(appointment.scheduledDate)} (${appointment.timeSlot})'),
                  const SizedBox(height: 12),
                  _buildDetailRow(Icons.location_on_outlined, 'Dirección de Visita', appointment.clientAddress),
                  const SizedBox(height: 12),
                  _buildDetailRow(
                    Icons.monetization_on_outlined,
                    'Monto Acordado',
                    Formatters.formatCurrency(appointment.agreedPrice),
                    highlight: true,
                  ),
                ],
              ),
            ),
            const SizedBox(height: 28),

            // Actions
            Row(
              children: [
                Expanded(
                  child: JypButton(
                    label: 'Chat con Técnico',
                    icon: Icons.chat_rounded,
                    onPressed: () => context.push('/client/chat/${appointment.serviceRequestId}'),
                  ),
                ),
                if (appointment.status == AppointmentStatus.completed) ...[
                  const SizedBox(width: 12),
                  Expanded(
                    child: JypButton(
                      label: 'Calificar',
                      icon: Icons.star_rounded,
                      color: AppColors.warning,
                      onPressed: () => context.push('/client/rating/${appointment.id}?techName=${appointment.technicianName}'),
                    ),
                  ),
                ],
                if (appointment.status != AppointmentStatus.completed &&
                    appointment.status != AppointmentStatus.cancelled) ...[
                  const SizedBox(width: 12),
                  Expanded(
                    child: JypButton(
                      label: 'Cancelar Cita',
                      outlined: true,
                      color: AppColors.error,
                      onPressed: () => context.push('/client/appointment/${appointment.id}/cancel'),
                    ),
                  ),
                ],
              ],
            ),
            if (appointment.status != AppointmentStatus.completed &&
                appointment.status != AppointmentStatus.cancelled) ...[
              const SizedBox(height: 12),
              Center(
                child: TextButton.icon(
                  onPressed: () {
                    final techUserId = int.tryParse(appointment.technicianUserId);
                    if (techUserId == null || techUserId <= 0) {
                      ScaffoldMessenger.of(context).showSnackBar(
                        const SnackBar(content: Text('Aún no hay técnico asignado para reportar.')),
                      );
                      return;
                    }
                    ReportIncidentSheet.show(
                      context,
                      reportedUserId: techUserId,
                      solicitudId: int.tryParse(appointment.serviceRequestId),
                    );
                  },
                  icon: const Icon(Icons.flag_outlined, size: 16, color: AppColors.textMuted),
                  label: const Text(
                    'Reportar una incidencia',
                    style: TextStyle(color: AppColors.textMuted, fontSize: 13),
                  ),
                ),
              ),
            ],
            const SizedBox(height: 30),
          ],
        ),
      ),
    );
  }

  Widget _buildStatusTimeline(AppointmentStatus currentStatus) {
    final steps = ['Programada', 'En Camino', 'En Proceso', 'Finalizado'];
    final currentIndex = currentStatus.stepIndex;

    return Row(
      children: List.generate(steps.length * 2 - 1, (index) {
        if (index.isOdd) {
          final lineIndex = index ~/ 2;
          final isCompleted = currentIndex > lineIndex;
          return Expanded(
            child: Container(
              height: 2,
              color: isCompleted ? AppColors.primary : AppColors.border,
            ),
          );
        } else {
          final stepIndex = index ~/ 2;
          final isCompleted = currentIndex >= stepIndex;
          return Container(
            width: 24,
            height: 24,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              color: isCompleted ? AppColors.primary : AppColors.surface2,
              border: Border.all(
                color: isCompleted ? AppColors.primary : AppColors.border,
              ),
            ),
            child: Center(
              child: isCompleted
                  ? const Icon(Icons.check, size: 14, color: Color(0xFF001A00))
                  : Text('${stepIndex + 1}',
                      style: const TextStyle(fontSize: 10, color: AppColors.textMuted)),
            ),
          );
        }
      }),
    );
  }

  Widget _buildDetailRow(IconData icon, String title, String value, {bool highlight = false}) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Icon(icon, size: 18, color: highlight ? AppColors.primary : AppColors.textMuted),
        const SizedBox(width: 10),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(title, style: const TextStyle(fontSize: 12, color: AppColors.textMuted)),
              const SizedBox(height: 2),
              Text(
                value,
                style: TextStyle(
                  fontSize: highlight ? 15 : 13,
                  fontWeight: highlight ? FontWeight.bold : FontWeight.w500,
                  color: highlight ? AppColors.primary : AppColors.textPrimary,
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }
}
