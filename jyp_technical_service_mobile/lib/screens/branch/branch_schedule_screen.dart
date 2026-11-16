import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../application/providers.dart';
import '../../domain/appointments/models/appointment_models.dart';
import '../../theme/app_theme.dart';
import '../../widgets/common_widgets.dart';

class BranchScheduleScreen extends ConsumerStatefulWidget {
  const BranchScheduleScreen({super.key});

  @override
  ConsumerState<BranchScheduleScreen> createState() => _BranchScheduleScreenState();
}

class _BranchScheduleScreenState extends ConsumerState<BranchScheduleScreen> {
  late DateTime _selectedDay;

  static const _weekdayNames = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

  @override
  void initState() {
    super.initState();
    _selectedDay = DateTime.now();
    Future.microtask(
      () => ref.read(appointmentProvider.notifier).loadBranchAppointments(),
    );
  }

  bool _isSameDay(DateTime a, DateTime b) =>
      a.year == b.year && a.month == b.month && a.day == b.day;

  @override
  Widget build(BuildContext context) {
    final appointmentState = ref.watch(appointmentProvider);
    final days = List.generate(
      5,
      (i) => DateTime.now().add(Duration(days: i)),
    );
    final selectedLabel = _isSameDay(_selectedDay, DateTime.now())
        ? 'Hoy'
        : _isSameDay(
                _selectedDay,
                DateTime.now().add(const Duration(days: 1)),
              )
            ? 'Mañana'
            : '${_weekdayNames[_selectedDay.weekday - 1]} ${_selectedDay.day}';

    final dayAppointments = appointmentState.appointments
        .where((a) => _isSameDay(a.scheduledDate, _selectedDay))
        .toList()
      ..sort((a, b) => a.scheduledDate.compareTo(b.scheduledDate));

    return Scaffold(
      appBar: const JypAppBar(
        title: 'Agenda de Sucursal',
        showBack: true,
      ),
      body: Container(
        decoration: const BoxDecoration(gradient: AppColors.gradientDark),
        child: Column(
          children: [
            // Selector de días real (próximos 5 días)
            Container(
              padding: const EdgeInsets.symmetric(vertical: 12),
              color: AppColors.surface1,
              height: 76,
              child: ListView.builder(
                scrollDirection: Axis.horizontal,
                padding: const EdgeInsets.symmetric(horizontal: 16),
                itemCount: days.length,
                itemBuilder: (context, i) {
                  final day = days[i];
                  final isSelected = _isSameDay(day, _selectedDay);
                  final label = i == 0
                      ? 'Hoy'
                      : i == 1
                          ? 'Mañana'
                          : '${_weekdayNames[day.weekday - 1]} ${day.day}';
                  return Padding(
                    padding: const EdgeInsets.only(right: 8),
                    child: ChoiceChip(
                      label: Text(label),
                      selected: isSelected,
                      selectedColor: AppColors.branchColor,
                      backgroundColor: AppColors.surface2,
                      labelStyle: TextStyle(
                        color: isSelected ? Colors.white : AppColors.textPrimary,
                        fontWeight: FontWeight.bold,
                      ),
                      onSelected: (val) {
                        if (val) setState(() => _selectedDay = day);
                      },
                    ),
                  );
                },
              ),
            ),
            const SizedBox(height: 12),

            // Citas reales del día seleccionado
            Expanded(
              child: appointmentState.isLoading
                  ? const Center(child: CircularProgressIndicator())
                  : dayAppointments.isEmpty
                      ? EmptyState(
                          icon: Icons.event_busy_outlined,
                          title: 'Sin citas para $selectedLabel',
                          subtitle:
                              'Las solicitudes asignadas con fecha programada aparecerán aquí.',
                        )
                      : ListView.separated(
                          padding: const EdgeInsets.all(20),
                          itemCount: dayAppointments.length,
                          separatorBuilder: (_, __) => const SizedBox(height: 14),
                          itemBuilder: (context, i) {
                            final apt = dayAppointments[i];
                            return JypCard(
                              padding: const EdgeInsets.all(16),
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Row(
                                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                    children: [
                                      Row(
                                        children: [
                                          const Icon(
                                            Icons.access_time_rounded,
                                            size: 16,
                                            color: AppColors.branchColor,
                                          ),
                                          const SizedBox(width: 6),
                                          Text(
                                            apt.timeSlot.isNotEmpty
                                                ? apt.timeSlot
                                                : '${apt.scheduledDate.hour.toString().padLeft(2, '0')}:${apt.scheduledDate.minute.toString().padLeft(2, '0')}',
                                            style: const TextStyle(
                                              fontWeight: FontWeight.bold,
                                              fontSize: 13,
                                              color: AppColors.branchColor,
                                            ),
                                          ),
                                        ],
                                      ),
                                      StatusBadge(
                                        label: apt.status.label,
                                        color: apt.status == AppointmentStatus.cancelled
                                            ? AppColors.error
                                            : AppColors.success,
                                      ),
                                    ],
                                  ),
                                  const SizedBox(height: 10),
                                  Text(
                                    apt.serviceTitle,
                                    style: const TextStyle(
                                      fontWeight: FontWeight.bold,
                                      fontSize: 15,
                                    ),
                                  ),
                                  const SizedBox(height: 4),
                                  Text(
                                    'Categoría: ${apt.category}',
                                    style: const TextStyle(
                                      fontSize: 12,
                                      color: AppColors.textSecondary,
                                    ),
                                  ),
                                  const SizedBox(height: 2),
                                  Text(
                                    'Cliente: ${apt.clientName} • ${apt.clientPhone}',
                                    style: const TextStyle(
                                      fontSize: 12,
                                      color: AppColors.textMuted,
                                    ),
                                  ),
                                  if (apt.technicianName.isNotEmpty)
                                    Text(
                                      'Técnico: ${apt.technicianName}',
                                      style: const TextStyle(
                                        fontSize: 12,
                                        color: AppColors.textMuted,
                                      ),
                                    ),
                                  const SizedBox(height: 10),
                                  Text(
                                    'Precio acordado: S/. ${apt.agreedPrice.toStringAsFixed(2)}',
                                    style: const TextStyle(
                                      fontFamily: 'Manrope',
                                      fontWeight: FontWeight.w800,
                                      fontSize: 14,
                                      color: AppColors.primary,
                                    ),
                                  ),
                                ],
                              ),
                            );
                          },
                        ),
            ),
          ],
        ),
      ),
    );
  }
}
