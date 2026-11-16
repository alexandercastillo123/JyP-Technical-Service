import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../application/providers.dart';
import '../../theme/app_theme.dart';
import '../../widgets/common_widgets.dart';

class AppointmentCancelScreen extends ConsumerStatefulWidget {
  final String appointmentId;

  const AppointmentCancelScreen({
    super.key,
    required this.appointmentId,
  });

  @override
  ConsumerState<AppointmentCancelScreen> createState() => _AppointmentCancelScreenState();
}

class _AppointmentCancelScreenState extends ConsumerState<AppointmentCancelScreen> {
  String _selectedReason = 'El problema ya fue resuelto';
  final _commentController = TextEditingController();
  bool _isProcessing = false;

  final List<String> _reasons = [
    'El problema ya fue resuelto',
    'El técnico tarda demasiado en llegar',
    'Emergencia personal / Cambio de planes',
    'Inconveniente con el presupuesto acordado',
    'Otro motivo',
  ];

  @override
  void dispose() {
    _commentController.dispose();
    super.dispose();
  }

  Future<void> _handleConfirmCancel() async {
    setState(() => _isProcessing = true);
    final reason = '$_selectedReason. ${_commentController.text.trim()}';
    final success = await ref
        .read(appointmentProvider.notifier)
        .cancelAppointment(widget.appointmentId, reason);

    if (mounted) {
      setState(() => _isProcessing = false);
      if (success) {
        context.go('/client/appointment-cancelled');
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: const JypAppBar(
        title: 'Cancelar Cita Técnica',
        showBack: true,
      ),
      body: Container(
        decoration: const BoxDecoration(gradient: AppColors.gradientDark),
        child: ListView(
          padding: const EdgeInsets.all(20),
          children: [
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: AppColors.error.withOpacity(0.1),
                borderRadius: BorderRadius.circular(16),
                border: Border.all(color: AppColors.error.withOpacity(0.4)),
              ),
              child: Row(
                children: [
                  const Icon(Icons.warning_amber_rounded, color: AppColors.error, size: 28),
                  const SizedBox(width: 14),
                  const Expanded(
                    child: Text(
                      'Penalización de Reputación (-0.20★): Cancelar este servicio reducirá tu calificación de cliente y dificultará que técnicos certificados tomen tus pedidos futuros.',
                      style: TextStyle(color: AppColors.error, fontSize: 13, height: 1.4),
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 24),
            Text(
              '¿Por qué deseas cancelar la visita?',
              style: Theme.of(context).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.bold),
            ),
            const SizedBox(height: 14),

            // Radio options
            ..._reasons.map((r) {
              final isSelected = _selectedReason == r;
              return Container(
                margin: const EdgeInsets.only(bottom: 8),
                decoration: BoxDecoration(
                  color: isSelected ? AppColors.surface2 : AppColors.surface1,
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(
                    color: isSelected ? AppColors.primary : AppColors.border,
                  ),
                ),
                child: RadioListTile<String>(
                  value: r,
                  groupValue: _selectedReason,
                  activeColor: AppColors.primary,
                  onChanged: (val) {
                    if (val != null) setState(() => _selectedReason = val);
                  },
                  title: Text(
                    r,
                    style: TextStyle(
                      fontSize: 14,
                      fontWeight: isSelected ? FontWeight.w600 : FontWeight.normal,
                      color: isSelected ? AppColors.textPrimary : AppColors.textSecondary,
                    ),
                  ),
                ),
              );
            }),

            const SizedBox(height: 16),
            JypTextField(
              label: 'Comentario adicional (opcional)',
              hint: 'Escribe más detalles...',
              controller: _commentController,
              maxLines: 3,
            ),
            const SizedBox(height: 32),

            JypButton(
              label: 'Confirmar Cancelación',
              color: AppColors.error,
              isLoading: _isProcessing,
              onPressed: _handleConfirmCancel,
            ),
            const SizedBox(height: 12),
            JypButton(
              label: 'Mantener Cita',
              outlined: true,
              onPressed: () => context.pop(),
            ),
          ],
        ),
      ),
    );
  }
}
