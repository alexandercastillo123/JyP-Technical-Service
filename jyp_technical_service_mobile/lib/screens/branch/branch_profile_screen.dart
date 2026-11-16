import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../application/providers.dart';
import '../../theme/app_theme.dart';
import '../../widgets/common_widgets.dart';
import '../../main.dart';

class BranchProfileScreen extends ConsumerWidget {
  const BranchProfileScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final user = ref.watch(authProvider).user;
    final themeMode = ref.watch(themeModeProvider);
    final isDark = themeMode == ThemeMode.dark;

    return Scaffold(
      appBar: const JypAppBar(
        title: 'Perfil de Sucursal',
        showBack: true,
      ),
      body: Container(
        decoration: BoxDecoration(
          gradient: isDark ? AppColors.gradientDark : null,
          color: isDark ? null : AppColors.bgLight,
        ),
        child: ListView(
          padding: const EdgeInsets.all(20),
          children: [
            // Store Avatar and Info
            Center(
              child: Column(
                children: [
                  Container(
                    width: 90,
                    height: 90,
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      border: Border.all(color: AppColors.branchColor, width: 2),
                    ),
                    child: user?.avatarUrl != null
                        ? ClipOval(
                            child: Image.network(
                              user!.avatarUrl!,
                              fit: BoxFit.cover,
                              errorBuilder: (_, __, ___) =>
                                  const Icon(Icons.storefront_rounded, size: 40, color: AppColors.branchColor),
                            ),
                          )
                        : const Icon(Icons.storefront_rounded, size: 40, color: AppColors.branchColor),
                  ),
                  const SizedBox(height: 12),
                  Text(
                    user?.fullName ?? 'Mi Sucursal',
                    style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 18),
                  ),
                  const SizedBox(height: 4),
                  const Text(
                    'Punto de Soporte y Distribución IT Autorizado',
                    style: TextStyle(color: AppColors.textMuted, fontSize: 12),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 24),

            // Store Info Details
            JypCard(
              padding: const EdgeInsets.all(16),
              child: Column(
                children: [
                  _buildDetailTile(Icons.pin_drop_outlined, 'Dirección', user?.address ?? 'Calle Schell 310, Miraflores, Lima'),
                  const Divider(color: AppColors.border, height: 16),
                  _buildDetailTile(Icons.phone_outlined, 'Teléfono Fijo / Móvil', user?.phone ?? '+51 (01) 445-8920'),
                  const Divider(color: AppColors.border, height: 16),
                  _buildDetailTile(Icons.badge_outlined, 'RUC de Empresa', user?.dniRuc ?? '20601829401'),
                  const Divider(color: AppColors.border, height: 16),
                  _buildDetailTile(Icons.access_time_rounded, 'Horario de Atención', 'Lunes a Sábado: 9:00 AM - 8:00 PM'),
                ],
              ),
            ),
            const SizedBox(height: 20),

            // Settings Section
            const SectionHeader(title: 'Configuraciones de la Sucursal'),
            const SizedBox(height: 12),
            JypCard(
              padding: const EdgeInsets.all(12),
              child: Column(
                children: [
                  SwitchListTile(
                    title: const Text('Modo Oscuro', style: TextStyle(fontSize: 14, fontWeight: FontWeight.w600)),
                    subtitle: const Text('Alternar entre tema claro y oscuro', style: TextStyle(fontSize: 12)),
                    value: isDark,
                    secondary: Icon(isDark ? Icons.dark_mode_rounded : Icons.light_mode_rounded, color: AppColors.primary),
                    activeColor: AppColors.primary,
                    onChanged: (val) {
                      ref.read(themeModeProvider.notifier).state =
                          val ? ThemeMode.dark : ThemeMode.light;
                    },
                  ),
                  SwitchListTile(
                    title: const Text('Notificaciones de Nuevos Pedidos', style: TextStyle(fontSize: 14)),
                    value: true,
                    activeColor: AppColors.primary,
                    onChanged: (val) {},
                  ),
                  SwitchListTile(
                    title: const Text('Recepción de Citas en Local', style: TextStyle(fontSize: 14)),
                    value: true,
                    activeColor: AppColors.primary,
                    onChanged: (val) {},
                  ),
                  ListTile(
                    leading: const Icon(Icons.print_outlined, color: AppColors.textMuted),
                    title: const Text('Configurar Impresora de Boletas / Tickets', style: TextStyle(fontSize: 14)),
                    trailing: const Icon(Icons.arrow_forward_ios_rounded, size: 14),
                    onTap: () {},
                  ),
                ],
              ),
            ),
            const SizedBox(height: 28),

            // Logout / Switch
            JypButton(
              label: 'Cerrar Sesión de Sucursal',
              outlined: true,
              color: AppColors.error,
              icon: Icons.logout_rounded,
              onPressed: () async {
                await ref.read(authProvider.notifier).logout();
                if (context.mounted) {
                  context.go('/login');
                }
              },
            ),
            const SizedBox(height: 30),
          ],
        ),
      ),
    );
  }

  Widget _buildDetailTile(IconData icon, String title, String value) {
    return Row(
      children: [
        Icon(icon, size: 20, color: AppColors.branchColor),
        const SizedBox(width: 12),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(title, style: const TextStyle(fontSize: 11, color: AppColors.textMuted)),
              Text(value, style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600)),
            ],
          ),
        ),
      ],
    );
  }
}
