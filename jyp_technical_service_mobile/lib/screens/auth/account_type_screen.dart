import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import '../../theme/app_theme.dart';
import '../../widgets/common_widgets.dart';

class AccountTypeScreen extends StatelessWidget {
  const AccountTypeScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Container(
        decoration: const BoxDecoration(gradient: AppColors.gradientDark),
        child: SafeArea(
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(24),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const SizedBox(height: 20),
                // Logo
                Container(
                  width: 56,
                  height: 56,
                  decoration: BoxDecoration(
                    gradient: AppColors.gradientPrimary,
                    borderRadius: BorderRadius.circular(16),
                    boxShadow: [
                      BoxShadow(
                        color: AppColors.primary.withOpacity(0.3),
                        blurRadius: 20,
                        offset: const Offset(0, 4),
                      ),
                    ],
                  ),
                  child: const Icon(
                    Icons.engineering_rounded,
                    color: Color(0xFF001A00),
                    size: 30,
                  ),
                ),
                const SizedBox(height: 40),
                Text(
                  'Bienvenido a\nJ&P Technical\nService',
                  style: Theme.of(context).textTheme.displaySmall?.copyWith(
                        height: 1.2,
                      ),
                ),
                const SizedBox(height: 12),
                Text(
                  'Selecciona el tipo de cuenta que deseas crear',
                  style: Theme.of(context).textTheme.bodyMedium,
                ),
                const SizedBox(height: 40),
                // Account type cards
                _AccountTypeCard(
                  icon: Icons.person_rounded,
                  title: 'Cliente',
                  subtitle: 'Solicita servicios técnicos\ny compra componentes IT',
                  color: AppColors.clientColor,
                  onTap: () => context.push('/register/client'),
                ),
                const SizedBox(height: 16),
                _AccountTypeCard(
                  icon: Icons.build_rounded,
                  title: 'Técnico',
                  subtitle: 'Ofrece tu experiencia y\natiende solicitudes de servicio',
                  color: AppColors.technicianColor,
                  onTap: () => context.push('/register/technician'),
                ),
                const SizedBox(height: 16),
                _AccountTypeCard(
                  icon: Icons.store_rounded,
                  title: 'Sucursal',
                  subtitle: 'Gestiona tu tienda,\ncatálogo y pedidos',
                  color: AppColors.branchColor,
                  onTap: () => context.push('/register/branch'),
                ),
                const SizedBox(height: 24),
                Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    Text(
                      '¿Ya tienes cuenta? ',
                      style: Theme.of(context).textTheme.bodyMedium,
                    ),
                    TextButton(
                      onPressed: () => context.push('/login'),
                      child: const Text('Iniciar sesión'),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _AccountTypeCard extends StatelessWidget {
  final IconData icon;
  final String title;
  final String subtitle;
  final Color color;
  final VoidCallback onTap;

  const _AccountTypeCard({
    required this.icon,
    required this.title,
    required this.subtitle,
    required this.color,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return JypCard(
      onTap: onTap,
      child: Row(
        children: [
          Container(
            width: 52,
            height: 52,
            decoration: BoxDecoration(
              color: color.withOpacity(0.12),
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: color.withOpacity(0.3)),
            ),
            child: Icon(icon, color: color, size: 26),
          ),
          const SizedBox(width: 16),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(title, style: Theme.of(context).textTheme.titleLarge),
                const SizedBox(height: 2),
                Text(
                  subtitle,
                  style: Theme.of(context).textTheme.bodySmall,
                ),
              ],
            ),
          ),
          Icon(Icons.arrow_forward_ios_rounded, size: 16, color: color),
        ],
      ),
    );
  }
}
