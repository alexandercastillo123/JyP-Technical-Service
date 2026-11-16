import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import '../../theme/app_theme.dart';
import '../../widgets/common_widgets.dart';

class ServicesAvailableScreen extends StatelessWidget {
  const ServicesAvailableScreen({super.key});

  final List<Map<String, dynamic>> _allServices = const [
    {
      'title': 'Diagnóstico y Reparación de Hardware',
      'category': 'Laptop / PC',
      'price': 'Desde S/. 45.00',
      'desc': 'Detección de componentes dañados, fallas de motherboard, fuente y memoria.',
      'icon': Icons.memory_rounded,
    },
    {
      'title': 'Mantenimiento Preventivo Integral',
      'category': 'Laptop / PC',
      'price': 'Desde S/. 60.00',
      'desc': 'Desarmado completo, limpieza ultrasónica de ventiladores y pasta térmica.',
      'icon': Icons.cleaning_services_rounded,
    },
    {
      'title': 'Formateo y Recuperación de Datos',
      'category': 'Software',
      'price': 'Desde S/. 70.00',
      'desc': 'Copia de seguridad, escaneo de malware e instalación de SO optimizado.',
      'icon': Icons.settings_backup_restore_rounded,
    },
    {
      'title': 'Cableado Estructurado y Redes Wi-Fi',
      'category': 'Redes & Wi-Fi',
      'price': 'Desde S/. 80.00',
      'desc': 'Tendido de cable Cat6, configuración de routers, switches y access points.',
      'icon': Icons.lan_rounded,
    },
    {
      'title': 'Reparación y Mantenimiento de Impresoras',
      'category': 'Impresoras',
      'price': 'Desde S/. 55.00',
      'desc': 'Desatasco de papel, reseteo de almohadillas y purga de inyectores.',
      'icon': Icons.print_rounded,
    },
  ];

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: const JypAppBar(
        title: 'Servicios IT Disponibles',
        showBack: true,
      ),
      body: Container(
        decoration: const BoxDecoration(gradient: AppColors.gradientDark),
        child: ListView(
          padding: const EdgeInsets.all(20),
          children: [
            Text(
              'Catálogo Oficial de Servicios',
              style: Theme.of(context).textTheme.titleLarge?.copyWith(fontWeight: FontWeight.bold),
            ),
            const SizedBox(height: 6),
            const Text(
              'Todos los servicios son ejecutados por técnicos validados con garantía escrita J&P.',
              style: TextStyle(color: AppColors.textMuted, fontSize: 13),
            ),
            const SizedBox(height: 20),

            ..._allServices.map((svc) {
              return Container(
                margin: const EdgeInsets.only(bottom: 12),
                child: JypCard(
                  padding: const EdgeInsets.all(16),
                  child: Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Container(
                        padding: const EdgeInsets.all(12),
                        decoration: BoxDecoration(
                          color: AppColors.surface2,
                          borderRadius: BorderRadius.circular(12),
                        ),
                        child: Icon(svc['icon'] as IconData, color: AppColors.primary, size: 28),
                      ),
                      const SizedBox(width: 14),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              svc['title'] as String,
                              style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14),
                            ),
                            const SizedBox(height: 4),
                            Text(
                              svc['desc'] as String,
                              style: const TextStyle(color: AppColors.textSecondary, fontSize: 12),
                            ),
                            const SizedBox(height: 8),
                            Row(
                              mainAxisAlignment: MainAxisAlignment.spaceBetween,
                              children: [
                                Text(
                                  svc['price'] as String,
                                  style: const TextStyle(
                                    color: AppColors.primary,
                                    fontWeight: FontWeight.bold,
                                    fontSize: 13,
                                  ),
                                ),
                                TextButton(
                                  onPressed: () => context.push('/client/service-request'),
                                  child: const Text('Solicitar'),
                                ),
                              ],
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                ),
              );
            }),
          ],
        ),
      ),
    );
  }
}
