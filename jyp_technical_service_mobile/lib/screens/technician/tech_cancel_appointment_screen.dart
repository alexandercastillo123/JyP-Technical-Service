import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../application/providers.dart';
import '../../theme/app_theme.dart';
import '../../widgets/common_widgets.dart';

class TechCancelAppointmentScreen extends ConsumerStatefulWidget {
  final String appointmentId;

  const TechCancelAppointmentScreen({
    super.key,
    required this.appointmentId,
  });

  @override
  ConsumerState<TechCancelAppointmentScreen> createState() => _TechCancelAppointmentScreenState();
}

class _TechCancelAppointmentScreenState extends ConsumerState<TechCancelAppointmentScreen> {
  String _selectedReason = 'Cliente no responde en el domicilio';
  final _notesController = TextEditingController();
  bool _isLoading = false;

  final List<String> _reasons = [
    'Cliente no responde en el domicilio / ausente',
    'Falla técnica requiere repuesto de tienda especializada',
    'Inconveniente vehicular o accidente en ruta',
    'Problema de seguridad en la zona',
    'Otro motivo justificado',
  ];

  @override
  void dispose() {
    _notesController.dispose();
    super.dispose();
  }

  Future<void> _handleConfirm() async {
    setState(() => _isLoading = true);
    await ref.read(appointmentProvider.notifier).cancelAppointment(
          widget.appointmentId,
          '$_selectedReason. ${_notesController.text.trim()}',
        );

    if (mounted) {
      setState(() => _isLoading = false);
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Trabajo liberado en la red J&P')),
      );
      context.go('/technician');
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: const JypAppBar(
        title: 'Liberar Trabajo Técnico',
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
              child: const Row(
                children: [
                  Icon(Icons.report_problem_rounded, color: AppColors.error, size: 28),
                  SizedBox(width: 12),
                  Expanded(
                    child: Text(
                      'Al cancelar el trabajo, el servicio volverá a la bolsa de técnicos de J&P para ser reasignado a otro profesional.',
                      style: TextStyle(color: AppColors.error, fontSize: 13),
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 24),
            const Text(
              'Indica el motivo de cancelación:',
              style: TextStyle(fontWeight: FontWeight.bold, fontSize: 15),
            ),
            const SizedBox(height: 12),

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
                      fontSize: 13,
                      fontWeight: isSelected ? FontWeight.w600 : FontWeight.normal,
                    ),
                  ),
                ),
              );
            }),

            const SizedBox(height: 16),
            JypTextField(
              label: 'Detalles adicionales para auditoría J&P',
              controller: _notesController,
              maxLines: 3,
            ),
            const SizedBox(height: 32),

            JypButton(
              label: 'Confirmar Liberación de Trabajo',
              color: AppColors.error,
              isLoading: _isLoading,
              onPressed: _handleConfirm,
            ),
            const SizedBox(height: 12),
            JypButton(
              label: 'Regresar',
              outlined: true,
              onPressed: () => context.pop(),
            ),
          ],
        ),
      ),
    );
  }
}
