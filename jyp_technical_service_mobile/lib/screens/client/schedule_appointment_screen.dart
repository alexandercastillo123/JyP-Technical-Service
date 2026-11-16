import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:intl/intl.dart';
import '../../application/providers.dart';
import '../../core/constants/app_constants.dart';
import '../../theme/app_theme.dart';
import '../../widgets/common_widgets.dart';

class ScheduleAppointmentScreen extends ConsumerStatefulWidget {
  const ScheduleAppointmentScreen({super.key});

  @override
  ConsumerState<ScheduleAppointmentScreen> createState() => _ScheduleAppointmentScreenState();
}

class _ScheduleAppointmentScreenState extends ConsumerState<ScheduleAppointmentScreen> {
  int _selectedDateIndex = 0;
  String _selectedSlot = AppConstants.timeSlots.first;

  DateTime get _selectedDate => DateTime.now().add(Duration(days: _selectedDateIndex));

  /// Fin de una franja en horas 24h (p. ej. "09:00 AM - 11:00 AM" -> 11).
  int _slotEndHour(String slot) {
    final part = slot.split('-').last.trim();
    final m = RegExp(r'(\d{1,2}):(\d{2})\s*(AM|PM)').firstMatch(part);
    if (m == null) return 23;
    var h = int.parse(m.group(1)!);
    final mer = m.group(3)!;
    if (mer == 'PM' && h != 12) h += 12;
    if (mer == 'AM' && h == 12) h = 0;
    return h;
  }

  /// Regla de negocio: no se puede agendar una franja que ya pasó hoy.
  bool _isSlotPast(String slot) {
    if (_selectedDateIndex != 0) return false; // solo aplica para "Hoy"
    return _slotEndHour(slot) <= DateTime.now().hour;
  }

  void _toast(String message) {
    ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(message)));
  }

  void _handleConfirmSchedule() {
    final draft = ref.read(serviceRequestProvider).currentDraft;
    if (draft == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Primero completa los detalles del servicio')),
      );
      context.push('/client/service-request');
      return;
    }

    if (_isSlotPast(_selectedSlot)) {
      _toast('La franja "$_selectedSlot" ya pasó. Elige otra hora o agenda para mañana.');
      return;
    }

    ref.read(serviceRequestProvider.notifier).setDraft(
          draft.copyWith(
            scheduledDate: _selectedDate,
            timeSlot: _selectedSlot,
          ),
        );
    context.push('/client/service-summary');
  }

  @override
  Widget build(BuildContext context) {
    final draft = ref.watch(serviceRequestProvider).currentDraft;

    return Scaffold(
      appBar: const JypAppBar(
        title: 'Agenda tu Servicio',
        showBack: true,
      ),
      body: Container(
        decoration: const BoxDecoration(gradient: AppColors.gradientDark),
        child: ListView(
          padding: const EdgeInsets.all(20),
          children: [
            Text(
              'Selecciona el día y la franja horaria',
              style: Theme.of(context).textTheme.titleLarge?.copyWith(fontWeight: FontWeight.bold),
            ),
            const SizedBox(height: 6),
            Text(
              'El técnico llegará a tu domicilio o empresa dentro de la franja elegida. Te avisaremos 24 h antes y 45 min antes de la visita.',
              style: Theme.of(context).textTheme.bodySmall?.copyWith(color: AppColors.textSecondary),
            ),
            const SizedBox(height: 24),

            // Horizontal Date Selector
            Text(
              'DÍAS DISPONIBLES',
              style: Theme.of(context).textTheme.labelSmall?.copyWith(
                    color: AppColors.primary,
                    fontWeight: FontWeight.w700,
                    letterSpacing: 1.1,
                  ),
            ),
            const SizedBox(height: 12),
            SizedBox(
              height: 85,
              child: ListView.builder(
                scrollDirection: Axis.horizontal,
                itemCount: AppConstants.maxScheduleDaysAhead,
                itemBuilder: (context, index) {
                  final date = DateTime.now().add(Duration(days: index));
                  final isSelected = _selectedDateIndex == index;
                  final dayName = index == 0
                      ? 'Hoy'
                      : index == 1
                          ? 'Mañana'
                          : DateFormat('EEE', 'es_PE').format(date).toUpperCase();
                  final dayNumber = DateFormat('dd').format(date);

                  return GestureDetector(
                    onTap: () => setState(() => _selectedDateIndex = index),
                    child: Container(
                      width: 68,
                      margin: const EdgeInsets.only(right: 10),
                      decoration: BoxDecoration(
                        color: isSelected ? AppColors.primary : AppColors.surface1,
                        borderRadius: BorderRadius.circular(16),
                        border: Border.all(
                          color: isSelected ? AppColors.primary : AppColors.border,
                        ),
                      ),
                      child: Column(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          Text(
                            dayName,
                            style: TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.w700,
                              color: isSelected ? const Color(0xFF001A00) : AppColors.textMuted,
                            ),
                          ),
                          const SizedBox(height: 4),
                          Text(
                            dayNumber,
                            style: TextStyle(
                              fontSize: 20,
                              fontWeight: FontWeight.bold,
                              color: isSelected ? const Color(0xFF001A00) : AppColors.textPrimary,
                            ),
                          ),
                        ],
                      ),
                    ),
                  );
                },
              ),
            ),
            const SizedBox(height: 28),

            // Slots (catálogo fijo compartido con backend y web)
            Text(
              'FRANJA HORARIA',
              style: Theme.of(context).textTheme.labelSmall?.copyWith(
                    color: AppColors.primary,
                    fontWeight: FontWeight.w700,
                    letterSpacing: 1.1,
                  ),
            ),
            const SizedBox(height: 12),
            Column(
              children: AppConstants.timeSlots.map((slot) {
                final isSelected = _selectedSlot == slot;
                final isPast = _isSlotPast(slot);
                return Opacity(
                  opacity: isPast ? 0.45 : 1,
                  child: Container(
                    margin: const EdgeInsets.only(bottom: 10),
                    decoration: BoxDecoration(
                      color: isSelected ? AppColors.primarySurface : AppColors.surface1,
                      borderRadius: BorderRadius.circular(14),
                      border: Border.all(
                        color: isSelected ? AppColors.primary : AppColors.border,
                        width: isSelected ? 1.5 : 1,
                      ),
                    ),
                    child: ListTile(
                      leading: Icon(
                        Icons.access_time_rounded,
                        color: isSelected ? AppColors.primary : AppColors.textMuted,
                      ),
                      title: Text(
                        slot,
                        style: TextStyle(
                          fontWeight: isSelected ? FontWeight.bold : FontWeight.w500,
                          color: isSelected ? AppColors.primaryLight : AppColors.textPrimary,
                        ),
                      ),
                      trailing: isPast
                          ? const Text('Pasada', style: TextStyle(fontSize: 11, color: AppColors.textMuted))
                          : isSelected
                              ? const Icon(Icons.check_circle_rounded, color: AppColors.primary)
                              : null,
                      onTap: isPast ? null : () => setState(() => _selectedSlot = slot),
                    ),
                  ),
                );
              }).toList(),
            ),
            const SizedBox(height: 16),

            // Summary
            Container(
              padding: const EdgeInsets.all(14),
              decoration: BoxDecoration(
                color: AppColors.primarySurface,
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: AppColors.primary),
              ),
              child: Row(
                children: [
                  const Icon(Icons.event_available_rounded, color: AppColors.primary),
                  const SizedBox(width: 10),
                  Expanded(
                    child: Text(
                      'Cita: ${DateFormat('EEEE d \'de\' MMMM', 'es_PE').format(_selectedDate)} entre $_selectedSlot',
                      style: const TextStyle(
                        color: AppColors.primaryLight,
                        fontSize: 13,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 32),

            // Submit
            JypButton(
              label: draft == null ? 'Completar Detalles Primero' : 'Continuar al Resumen',
              icon: Icons.arrow_forward_rounded,
              onPressed: _handleConfirmSchedule,
            ),
            const SizedBox(height: 20),
          ],
        ),
      ),
    );
  }
}
