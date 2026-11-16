import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import '../../theme/app_theme.dart';
import '../../widgets/common_widgets.dart';

class AppointmentCancelledScreen extends StatelessWidget {
  const AppointmentCancelledScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Container(
        decoration: const BoxDecoration(gradient: AppColors.gradientDark),
        child: SafeArea(
          child: Padding(
            padding: const EdgeInsets.all(24),
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                const Spacer(),
                Container(
                  width: 90,
                  height: 90,
                  decoration: BoxDecoration(
                    color: AppColors.error.withOpacity(0.12),
                    shape: BoxShape.circle,
                    border: Border.all(color: AppColors.error.withOpacity(0.5), width: 2),
                  ),
                  child: const Icon(
                    Icons.event_busy_rounded,
                    color: AppColors.error,
                    size: 46,
                  ),
                ),
                const SizedBox(height: 28),
                Text(
                  'Cita Anulada con Éxito',
                  style: Theme.of(context).textTheme.headlineMedium?.copyWith(fontWeight: FontWeight.bold),
                  textAlign: TextAlign.center,
                ),
                const SizedBox(height: 12),
                Text(
                  'La cita técnica ha sido cancelada y el técnico asignado ha sido liberado para otros servicios en Lima.',
                  style: Theme.of(context).textTheme.bodyMedium?.copyWith(color: AppColors.textSecondary),
                  textAlign: TextAlign.center,
                ),
                const Spacer(),
                JypButton(
                  label: 'Volver al Inicio',
                  icon: Icons.home_rounded,
                  onPressed: () => context.go('/client'),
                ),
                const SizedBox(height: 12),
                JypButton(
                  label: 'Solicitar Otro Servicio',
                  outlined: true,
                  icon: Icons.add_rounded,
                  onPressed: () => context.go('/client/service-request'),
                ),
                const SizedBox(height: 20),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
