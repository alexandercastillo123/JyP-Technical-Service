import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../application/providers.dart';
import '../../core/utils/formatters.dart';
import '../../theme/app_theme.dart';
import '../../widgets/common_widgets.dart';

class TechAppointmentDetailScreen extends ConsumerStatefulWidget {
  final String appointmentId;

  const TechAppointmentDetailScreen({
    super.key,
    required this.appointmentId,
  });

  @override
  ConsumerState<TechAppointmentDetailScreen> createState() => _TechAppointmentDetailScreenState();
}

class _TechAppointmentDetailScreenState extends ConsumerState<TechAppointmentDetailScreen> {
  @override
  void initState() {
    super.initState();
    Future.microtask(() => ref
        .read(appointmentProvider.notifier)
        .ensureLoaded(widget.appointmentId));
  }

  @override
  Widget build(BuildContext context) {
    final appointmentState = ref.watch(appointmentProvider);
    final Appointment? appointment = appointmentState.appointments
            .any((a) => a.id == widget.appointmentId)
        ? appointmentState.appointments
            .firstWhere((a) => a.id == widget.appointmentId)
        : null;

    if (appointment == null) {
      return const Scaffold(
        body: Center(child: CircularProgressIndicator()),
      );
    }

    final commission = appointment.agreedPrice * 0.10;
    final netEarning = appointment.agreedPrice - commission;

    return Scaffold(
      appBar: JypAppBar(
        title: 'Cita en Proceso',
        showBack: true,
      ),
      body: Container(
        decoration: const BoxDecoration(gradient: AppColors.gradientDark),
        child: ListView(
          padding: const EdgeInsets.all(20),
          children: [
            // Status and Step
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
                      const Text(
                        'ESTADO DE LA ASIGNACIÓN',
                        style: TextStyle(color: AppColors.textMuted, fontSize: 11, fontWeight: FontWeight.bold),
                      ),
                      StatusBadge(
                        label: appointment.status.label,
                        color: AppColors.primary,
                      ),
                    ],
                  ),
                  const SizedBox(height: 14),
                  Text(
                    appointment.serviceTitle,
                    style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    'Programado para: ${Formatters.formatDate(appointment.scheduledDate)} (${appointment.timeSlot})',
                    style: const TextStyle(fontSize: 12, color: AppColors.textMuted),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 18),

            // Client Info Card
            JypCard(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      JypAvatar(
                        imageUrl: null,
                        initials: appointment.clientName.isNotEmpty
                            ? appointment.clientName.trim().split(' ').take(2).map((w) => w[0]).join()
                            : '?',
                        size: 48,
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              appointment.clientName,
                              style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 15),
                            ),
                            const SizedBox(height: 2),
                            Text(
                              appointment.clientPhone,
                              style: const TextStyle(fontSize: 12, color: AppColors.textMuted),
                            ),
                          ],
                        ),
                      ),
                      IconButton(
                        onPressed: () => context.push('/technician/chat/${appointment.serviceRequestId}'),
                        icon: Container(
                          padding: const EdgeInsets.all(8),
                          decoration: BoxDecoration(
                            color: AppColors.primarySurface,
                            shape: BoxShape.circle,
                            border: Border.all(color: AppColors.primary),
                          ),
                          child: const Icon(Icons.chat_bubble_outline_rounded, color: AppColors.primary, size: 18),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 14),
                  const Divider(color: AppColors.border),
                  const SizedBox(height: 10),
                  Row(
                    children: [
                      const Icon(Icons.location_on_outlined, size: 18, color: AppColors.primary),
                      const SizedBox(width: 8),
                      Expanded(
                        child: Text(
                          appointment.clientAddress,
                          style: const TextStyle(fontSize: 13),
                        ),
                      ),
                      TextButton.icon(
                        onPressed: () {
                          ScaffoldMessenger.of(context).showSnackBar(
                            const SnackBar(content: Text('Abriendo navegación GPS hacia la dirección...')),
                          );
                        },
                        icon: const Icon(Icons.navigation_outlined, size: 14),
                        label: const Text('Ruta'),
                      ),
                    ],
                  ),
                ],
              ),
            ),
            const SizedBox(height: 18),

            // Financial Breakdown Card
            JypCard(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text('Liquidación Estimada', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 14)),
                  const SizedBox(height: 12),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const Text('Precio al Cliente', style: TextStyle(color: AppColors.textMuted, fontSize: 13)),
                      Text(Formatters.formatCurrency(appointment.agreedPrice), style: const TextStyle(fontWeight: FontWeight.w600)),
                    ],
                  ),
                  const SizedBox(height: 6),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const Text('Comisión J&P (10%)', style: TextStyle(color: AppColors.textMuted, fontSize: 13)),
                      Text('- ${Formatters.formatCurrency(commission)}', style: const TextStyle(color: AppColors.error, fontWeight: FontWeight.w600)),
                    ],
                  ),
                  const SizedBox(height: 10),
                  const Divider(color: AppColors.border),
                  const SizedBox(height: 10),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const Text('Tu Ganancia Neta', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 15)),
                      Text(
                        Formatters.formatCurrency(netEarning),
                        style: const TextStyle(
                          color: AppColors.primary,
                          fontWeight: FontWeight.w900,
                          fontSize: 18,
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
            const SizedBox(height: 28),

            // ── Transiciones de estado del técnico ───────────────
            // ── Transiciones de estado del técnico (Flujo inDrive) ──
            if (appointment.status == AppointmentStatus.scheduled) ...[
              JypButton(
                label: '1. Marcar: En Camino al Domicilio',
                icon: Icons.two_wheeler_rounded,
                onPressed: () {
                  ref.read(appointmentProvider.notifier).updateStatus(
                      appointment.id, AppointmentStatus.techEnRoute);
                },
              ),
            ] else if (appointment.status == AppointmentStatus.techEnRoute) ...[
              JypButton(
                label: '2. Llegué al Punto / En Puerta',
                icon: Icons.pin_drop_rounded,
                onPressed: () {
                  ref.read(appointmentProvider.notifier).updateStatus(
                      appointment.id, AppointmentStatus.arrivedAtPoint);
                },
              ),
            ] else if (appointment.status == AppointmentStatus.arrivedAtPoint) ...[
              Container(
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(
                  color: AppColors.surface2,
                  borderRadius: BorderRadius.circular(14),
                  border: Border.all(color: AppColors.warning),
                ),
                child: Column(
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: const [
                        Icon(Icons.timer_outlined, color: AppColors.warning, size: 22),
                        SizedBox(width: 8),
                        Text(
                          'Cuenta Regresiva de Espera: 08:45 min',
                          style: TextStyle(
                            color: AppColors.warning,
                            fontWeight: FontWeight.bold,
                            fontSize: 15,
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 6),
                    const Text(
                      'Esperando que el cliente te reciba. El cliente ha sido notificado.',
                      style: TextStyle(fontSize: 12, color: AppColors.textMuted),
                      textAlign: TextAlign.center,
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 14),
              JypButton(
                label: '3. Cliente Recibió / Iniciar Diagnóstico y Trabajo',
                icon: Icons.handyman_rounded,
                onPressed: () {
                  ref.read(appointmentProvider.notifier).updateStatus(
                      appointment.id, AppointmentStatus.inProgress);
                },
              ),
            ] else if (appointment.status == AppointmentStatus.inDiagnosis ||
                appointment.status == AppointmentStatus.inProgress) ...[
              JypButton(
                label: '4. Finalizar Trabajo y Cobrar',
                icon: Icons.check_circle_rounded,
                onPressed: () {
                  ref.read(appointmentProvider.notifier).updateStatus(
                      appointment.id, AppointmentStatus.completed);
                  ScaffoldMessenger.of(context).showSnackBar(
                    const SnackBar(
                        content: Text(
                            '¡Trabajo finalizado! Coordina el pago directo en efectivo o Yape con el cliente.')),
                  );
                },
              ),
            ] else if (appointment.status == AppointmentStatus.completed) ...[
              Container(
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(
                  color: AppColors.success.withValues(alpha: 0.15),
                  borderRadius: BorderRadius.circular(14),
                  border: Border.all(color: AppColors.success),
                ),
                child: Column(
                  children: [
                    const Row(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Icon(Icons.verified_rounded, color: AppColors.success),
                        SizedBox(width: 8),
                        Text(
                          '¡Servicio Completado!',
                          style: TextStyle(color: AppColors.success, fontWeight: FontWeight.bold, fontSize: 16),
                        ),
                      ],
                    ),
                    const SizedBox(height: 8),
                    Text(
                      'Cobro directo al cliente: ${Formatters.formatCurrency(appointment.agreedPrice)} (Efectivo o Yape personal)',
                      style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13),
                    ),
                  ],
                ),
              ),
            ],

            const SizedBox(height: 12),
            if (appointment.status != AppointmentStatus.completed &&
                appointment.status != AppointmentStatus.cancelled) ...[
              JypButton(
                label: 'Cancelar Trabajo',
                outlined: true,
                color: AppColors.error,
                onPressed: () => context
                    .push('/technician/appointment/${appointment.id}/cancel'),
              ),
            ],
            const SizedBox(height: 40),
          ],
        ),
      ),
    );
  }
}
