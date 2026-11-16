import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../application/providers.dart';
import '../../core/utils/formatters.dart';
import '../../theme/app_theme.dart';
import '../../widgets/common_widgets.dart';

class ServiceSummaryScreen extends ConsumerStatefulWidget {
  const ServiceSummaryScreen({super.key});

  @override
  ConsumerState<ServiceSummaryScreen> createState() => _ServiceSummaryScreenState();
}

class _ServiceSummaryScreenState extends ConsumerState<ServiceSummaryScreen> {
  bool _isLoading = false;

  Future<void> _handleConfirmPublish() async {
    setState(() => _isLoading = true);
    final created = await ref.read(serviceRequestProvider.notifier).submitDraft();
    if (mounted) {
      setState(() => _isLoading = false);
      if (created != null) {
        context.push('/client/searching-technician/${created.id}');
      } else {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Error al publicar solicitud. Intenta nuevamente.')),
        );
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final draft = ref.watch(serviceRequestProvider).currentDraft;

    return Scaffold(
      appBar: const JypAppBar(
        title: 'Resumen de Solicitud',
        showBack: true,
      ),
      body: Container(
        decoration: const BoxDecoration(gradient: AppColors.gradientDark),
        child: draft == null
            ? Center(
                child: Column(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    const Icon(Icons.description_outlined, color: AppColors.textMuted, size: 48),
                    const SizedBox(height: 12),
                    const Text('No hay borrador de solicitud activo'),
                    const SizedBox(height: 16),
                    ElevatedButton(
                      onPressed: () => context.pop(),
                      child: const Text('Volver a Detalles'),
                    ),
                  ],
                ),
              )
            : ListView(
                padding: const EdgeInsets.all(20),
                children: [
                  // Stepper Header
                  Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      _buildStepCircle(1, 'Detalles', true),
                      _buildStepDivider(true),
                      _buildStepCircle(2, 'Agenda', true),
                      _buildStepDivider(true),
                      _buildStepCircle(3, 'Resumen', true),
                    ],
                  ),
                  const SizedBox(height: 24),

                  // Service Request Card
                  JypCard(
                    padding: const EdgeInsets.all(20),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Container(
                              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                              decoration: BoxDecoration(
                                color: AppColors.primarySurface,
                                borderRadius: BorderRadius.circular(8),
                                border: Border.all(color: AppColors.primary),
                              ),
                              child: Text(
                                draft.category,
                                style: const TextStyle(
                                  color: AppColors.primary,
                                  fontWeight: FontWeight.w700,
                                  fontSize: 12,
                                ),
                              ),
                            ),
                            Container(
                              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                              decoration: BoxDecoration(
                                color: draft.urgency == UrgencyLevel.emergency
                                    ? AppColors.error.withOpacity(0.2)
                                    : AppColors.warning.withOpacity(0.2),
                                borderRadius: BorderRadius.circular(8),
                              ),
                              child: Text(
                                draft.urgency.label,
                                style: TextStyle(
                                  color: draft.urgency == UrgencyLevel.emergency
                                      ? AppColors.error
                                      : AppColors.warning,
                                  fontWeight: FontWeight.w700,
                                  fontSize: 11,
                                ),
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 16),
                        Text(
                          draft.title,
                          style: Theme.of(context).textTheme.titleLarge?.copyWith(fontWeight: FontWeight.bold),
                        ),
                        const SizedBox(height: 8),
                        Text(
                          draft.description,
                          style: Theme.of(context).textTheme.bodyMedium?.copyWith(color: AppColors.textSecondary),
                        ),
                        const SizedBox(height: 20),
                        const Divider(color: AppColors.border),
                        const SizedBox(height: 12),

                        // Info rows
                        _buildInfoRow(
                          Icons.location_on_outlined,
                          'Ubicación',
                          draft.clientAddress,
                        ),
                        const SizedBox(height: 10),
                        _buildInfoRow(
                          Icons.calendar_month_rounded,
                          'Cita agendada',
                          draft.scheduledDate != null && draft.timeSlot != null
                              ? '${Formatters.formatDate(draft.scheduledDate!)} entre ${draft.timeSlot}'
                              : 'Sin agenda (se notificará al coordinar)',
                          highlight: true,
                        ),
                        const SizedBox(height: 10),
                        _buildInfoRow(
                          Icons.monetization_on_outlined,
                          'Presupuesto Referencial',
                          Formatters.formatCurrency(draft.estimatedBudget),
                          highlight: true,
                        ),
                        const SizedBox(height: 10),
                        _buildInfoRow(
                          Icons.verified_user_outlined,
                          'Garantía J&P',
                          'Protección y cobertura de servicio hasta 90 días',
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 24),

                  // Dispatch details
                  Container(
                    padding: const EdgeInsets.all(16),
                    decoration: BoxDecoration(
                      color: AppColors.surface1,
                      borderRadius: BorderRadius.circular(16),
                      border: Border.all(color: AppColors.border),
                    ),
                    child: Row(
                      children: [
                        Container(
                          padding: const EdgeInsets.all(12),
                          decoration: BoxDecoration(
                            color: AppColors.primary.withOpacity(0.1),
                            shape: BoxShape.circle,
                          ),
                          child: const Icon(Icons.radar_rounded, color: AppColors.primary, size: 28),
                        ),
                        const SizedBox(width: 14),
                        const Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                'Despacho Dinámico Geolocalizado',
                                style: TextStyle(fontWeight: FontWeight.bold, fontSize: 14),
                              ),
                              SizedBox(height: 4),
                              Text(
                                'Se notificará a técnicos calificados en un radio de 5km en tiempo real.',
                                style: TextStyle(color: AppColors.textSecondary, fontSize: 12),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 32),

                  // Actions
                  JypButton(
                    label: 'Confirmar y Publicar Solicitud',
                    icon: Icons.send_rounded,
                    isLoading: _isLoading,
                    onPressed: _handleConfirmPublish,
                  ),
                  const SizedBox(height: 12),
                  JypButton(
                    label: 'Cambiar Fecha u Hora',
                    outlined: true,
                    icon: Icons.calendar_today_rounded,
                    onPressed: () => context.push('/client/schedule'),
                  ),
                  const SizedBox(height: 40),
                ],
              ),
      ),
    );
  }

  Widget _buildInfoRow(IconData icon, String title, String value, {bool highlight = false}) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Icon(icon, size: 18, color: highlight ? AppColors.primary : AppColors.textMuted),
        const SizedBox(width: 10),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                title,
                style: const TextStyle(fontSize: 12, color: AppColors.textMuted),
              ),
              const SizedBox(height: 2),
              Text(
                value,
                style: TextStyle(
                  fontSize: highlight ? 16 : 14,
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

  Widget _buildStepCircle(int step, String label, bool active) {
    return Column(
      children: [
        CircleAvatar(
          radius: 16,
          backgroundColor: active ? AppColors.primary : AppColors.surface2,
          child: Text(
            '$step',
            style: TextStyle(
              color: active ? const Color(0xFF001A00) : AppColors.textMuted,
              fontWeight: FontWeight.bold,
              fontSize: 13,
            ),
          ),
        ),
        const SizedBox(height: 4),
        Text(
          label,
          style: TextStyle(
            fontSize: 11,
            color: active ? AppColors.primary : AppColors.textMuted,
            fontWeight: active ? FontWeight.w700 : FontWeight.w500,
          ),
        ),
      ],
    );
  }

  Widget _buildStepDivider(bool active) {
    return Container(
      width: 40,
      height: 2,
      margin: const EdgeInsets.only(bottom: 16, left: 6, right: 6),
      color: active ? AppColors.primary : AppColors.border,
    );
  }
}
