import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../application/providers.dart';
import '../../theme/app_theme.dart';
import '../../widgets/common_widgets.dart';
import '../../main.dart';

class ProfileScreen extends ConsumerWidget {
  const ProfileScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final user = ref.watch(authProvider).user;
    final themeMode = ref.watch(themeModeProvider);
    final isDark = themeMode == ThemeMode.dark;

    return Scaffold(
      appBar: const JypAppBar(
        title: 'Mi Perfil',
        showBack: false,
      ),
      body: Container(
        decoration: BoxDecoration(
          gradient: isDark ? AppColors.gradientDark : null,
          color: isDark ? null : AppColors.bgLight,
        ),
        child: ListView(
          padding: const EdgeInsets.all(20),
          children: [
            // User Header
            Center(
              child: Column(
                children: [
                  Stack(
                    alignment: Alignment.bottomRight,
                    children: [
                      Container(
                        width: 90,
                        height: 90,
                        decoration: BoxDecoration(
                          shape: BoxShape.circle,
                          border: Border.all(color: AppColors.primary, width: 2),
                        ),
                        child: user?.avatarUrl != null
                            ? ClipOval(
                                child: Image.network(
                                  user!.avatarUrl!,
                                  fit: BoxFit.cover,
                                  errorBuilder: (_, __, ___) =>
                                      const Icon(Icons.person, size: 40, color: AppColors.primary),
                                ),
                              )
                            : const Icon(Icons.person, size: 40, color: AppColors.primary),
                      ),
                      Container(
                        padding: const EdgeInsets.all(6),
                        decoration: const BoxDecoration(
                          color: AppColors.primary,
                          shape: BoxShape.circle,
                        ),
                        child: const Icon(Icons.camera_alt_rounded, size: 14, color: Colors.white),
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),
                  Text(
                    user?.fullName ?? 'Mi Cuenta',
                    style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 18),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    user?.email ?? 'alex@jyp.com',
                    style: TextStyle(
                      color: isDark ? AppColors.textMuted : AppColors.textMutedLight,
                      fontSize: 13,
                    ),
                  ),
                  const SizedBox(height: 8),
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                    decoration: BoxDecoration(
                      color: AppColors.primarySurface,
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(color: AppColors.primary.withOpacity(0.5)),
                    ),
                    child: Text(
                      user?.role.label.toUpperCase() ?? 'CLIENTE J&P',
                      style: const TextStyle(
                        color: AppColors.primary,
                        fontSize: 10,
                        fontWeight: FontWeight.bold,
                        letterSpacing: 1,
                      ),
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 28),

            // Theme toggle
            const SectionHeader(title: 'Apariencia'),
            const SizedBox(height: 10),
            JypCard(
              padding: EdgeInsets.zero,
              child: SwitchListTile(
                value: isDark,
                onChanged: (value) {
                  ref.read(themeModeProvider.notifier).state =
                      value ? ThemeMode.dark : ThemeMode.light;
                },
                activeColor: AppColors.primary,
                secondary: Icon(
                  isDark ? Icons.dark_mode_rounded : Icons.light_mode_rounded,
                  color: AppColors.primary,
                ),
                title: Text(
                  isDark ? 'Modo Oscuro' : 'Modo Claro',
                  style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 14),
                ),
                subtitle: Text(
                  isDark
                      ? 'Tema oscuro activo — ideal para baja luz'
                      : 'Tema claro activo — ideal para exteriores',
                  style: TextStyle(
                    color: isDark ? AppColors.textMuted : AppColors.textMutedLight,
                    fontSize: 12,
                  ),
                ),
              ),
            ),
            const SizedBox(height: 20),

            // Profile Options Menu
            const SectionHeader(title: 'Configuración de Cuenta'),
            const SizedBox(height: 10),
            JypCard(
              padding: EdgeInsets.zero,
              child: Column(
                children: [
                  _buildMenuItem(
                    context,
                    Icons.person_outline_rounded,
                    'Editar Información Personal',
                    'Nombre, teléfono y contraseña',
                    () => context.push('/client/profile/edit'),
                  ),
                  Divider(color: isDark ? AppColors.border : AppColors.borderLight, height: 1),
                  _buildMenuItem(
                    context,
                    Icons.location_on_outlined,
                    'Direcciones de Entrega',
                    'Casa, oficina y sucursales frecuentes',
                    () => context.push('/client/addresses'),
                  ),
                  Divider(color: isDark ? AppColors.border : AppColors.borderLight, height: 1),
                  _buildMenuItem(
                    context,
                    Icons.receipt_long_outlined,
                    'Historial de Pedidos y Boletas',
                    'Compras de componentes y repuestos',
                    () => context.push('/client/orders'),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 20),

            const SectionHeader(title: 'Soporte y Sistema'),
            const SizedBox(height: 10),
            JypCard(
              padding: EdgeInsets.zero,
              child: Column(
                children: [
                  _buildMenuItem(
                    context,
                    Icons.help_outline_rounded,
                    'Centro de Ayuda y Preguntas Frecuentes',
                    'Garantías, técnicos y pagos',
                    () => context.push('/client/help'),
                  ),
                  Divider(color: isDark ? AppColors.border : AppColors.borderLight, height: 1),
                  _buildMenuItem(
                    context,
                    Icons.security_outlined,
                    'Términos y Privacidad',
                    'Intermediación segura J&P Technical Service',
                    () {
                      ScaffoldMessenger.of(context).showSnackBar(
                        const SnackBar(content: Text('Servicio bajo normativa de protección de datos de Perú.')),
                      );
                    },
                  ),
                ],
              ),
            ),
            const SizedBox(height: 28),

            // Logout Button
            JypButton(
              label: 'Cerrar Sesión',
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

  Widget _buildMenuItem(
    BuildContext context,
    IconData icon,
    String title,
    String subtitle,
    VoidCallback onTap,
  ) {
    return ListTile(
      leading: Icon(icon, color: AppColors.primary, size: 22),
      title: Text(title, style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 14)),
      subtitle: Text(subtitle, style: const TextStyle(color: AppColors.textMuted, fontSize: 12)),
      trailing: const Icon(Icons.arrow_forward_ios_rounded, size: 14, color: AppColors.textMuted),
      onTap: onTap,
    );
  }
}
