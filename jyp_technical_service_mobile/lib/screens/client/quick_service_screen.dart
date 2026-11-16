import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../application/providers.dart';
import '../../domain/services/models/service_models.dart';
import '../../theme/app_theme.dart';
import '../../widgets/common_widgets.dart';

/// Ícono por categoría según la clave `icono` que envía el backend.
IconData _iconForCategory(String? icono) {
  switch (icono) {
    case 'laptop':
      return Icons.laptop_chromebook_rounded;
    case 'desktop':
    case 'pc':
      return Icons.desktop_windows_rounded;
    case 'wifi':
    case 'network':
      return Icons.wifi_rounded;
    case 'memory':
    case 'ram':
      return Icons.memory_rounded;
    case 'storage':
    case 'hdd':
      return Icons.storage_rounded;
    case 'terminal':
    case 'software':
      return Icons.terminal_rounded;
    case 'gpu':
      return Icons.videogame_asset_rounded;
    default:
      return Icons.build_rounded;
  }
}

class QuickServiceScreen extends ConsumerWidget {
  const QuickServiceScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final categoriesAsync = ref.watch(serviceCategoriesProvider);

    return Scaffold(
      appBar: const JypAppBar(
        title: 'Servicios Express J&P',
        showBack: true,
      ),
      body: Container(
        decoration: const BoxDecoration(gradient: AppColors.gradientDark),
        child: categoriesAsync.when(
          loading: () => const Center(child: CircularProgressIndicator()),
          error: (_, __) => const EmptyState(
            icon: Icons.cloud_off_rounded,
            title: 'No se pudo cargar el catálogo',
            subtitle: 'Verifica tu conexión e inténtalo de nuevo.',
          ),
          data: (categories) {
            if (categories.isEmpty) {
              return const EmptyState(
                icon: Icons.category_outlined,
                title: 'Sin categorías disponibles',
                subtitle: 'Aún no hay servicios configurados en la plataforma.',
              );
            }
            return ListView(
              padding: const EdgeInsets.all(20),
              children: [
                Text(
                  'Tarifa Base por Categoría',
                  style: Theme.of(context).textTheme.titleLarge?.copyWith(fontWeight: FontWeight.bold),
                ),
                const SizedBox(height: 6),
                const Text(
                  'Precios de referencia del cotizador oficial J&P. El precio final lo confirma el técnico asignado.',
                  style: TextStyle(color: AppColors.textMuted, fontSize: 13),
                ),
                const SizedBox(height: 20),
                ...categories.map((category) {
                  return Container(
                    margin: const EdgeInsets.only(bottom: 14),
                    child: JypCard(
                      padding: const EdgeInsets.all(16),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Container(
                                padding: const EdgeInsets.all(10),
                                decoration: BoxDecoration(
                                  color: AppColors.surface2,
                                  borderRadius: BorderRadius.circular(12),
                                ),
                                child: Icon(
                                  _iconForCategory(category.icono),
                                  color: AppColors.primary,
                                  size: 28,
                                ),
                              ),
                              const SizedBox(width: 14),
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      category.nombre,
                                      style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 15),
                                    ),
                                    const SizedBox(height: 4),
                                    if (category.descripcion.isNotEmpty)
                                      Text(
                                        category.descripcion,
                                        maxLines: 2,
                                        overflow: TextOverflow.ellipsis,
                                        style: const TextStyle(fontSize: 12, color: AppColors.textMuted),
                                      ),
                                  ],
                                ),
                              ),
                              if (category.precioBase > 0)
                                Text(
                                  'S/. ${category.precioBase.toStringAsFixed(2)}',
                                  style: const TextStyle(
                                    fontFamily: 'Manrope',
                                    color: AppColors.primary,
                                    fontWeight: FontWeight.w900,
                                    fontSize: 18,
                                  ),
                                ),
                            ],
                          ),
                          const SizedBox(height: 14),
                          Row(
                            mainAxisAlignment: MainAxisAlignment.end,
                            children: [
                              ElevatedButton.icon(
                                onPressed: () {
                                  final user = ref.read(authProvider).user;
                                  final draft = ServiceRequest(
                                    id: 'req_quick_${DateTime.now().millisecondsSinceEpoch}',
                                    clientId: user?.id ?? '',
                                    clientName: user?.fullName ?? '',
                                    clientPhone: user?.phone ?? '',
                                    clientAddress: user?.address ?? '',
                                    title: category.nombre,
                                    category: category.nombre,
                                    categoryId: category.id,
                                    description: category.descripcion.isNotEmpty
                                        ? category.descripcion
                                        : 'Servicio rápido: ${category.nombre}',
                                    urgency: UrgencyLevel.high,
                                    estimatedBudget: category.precioBase,
                                    createdAt: DateTime.now(),
                                  );
                                  ref.read(serviceRequestProvider.notifier).setDraft(draft);
                                  context.push('/client/schedule');
                                },
                                icon: const Icon(Icons.flash_on_rounded, size: 16),
                                label: const Text('Solicitar Ahora'),
                                style: ElevatedButton.styleFrom(
                                  backgroundColor: AppColors.primary,
                                  foregroundColor: const Color(0xFF001A00),
                                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                                ),
                              ),
                            ],
                          ),
                        ],
                      ),
                    ),
                  );
                }),
              ],
            );
          },
        ),
      ),
    );
  }
}
