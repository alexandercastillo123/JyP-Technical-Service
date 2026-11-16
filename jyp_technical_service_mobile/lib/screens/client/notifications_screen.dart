import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:timeago/timeago.dart' as timeago;
import '../../application/providers.dart';
import '../../theme/app_theme.dart';
import '../../widgets/common_widgets.dart';

class NotificationsScreen extends ConsumerWidget {
  const NotificationsScreen({super.key});

  (IconData, Color) _iconFor(String type) {
    switch (type) {
      case 'SERVICIO_EN_CAMINO':
      case 'SERVICIO_EN_PUNTO':
      case 'SERVICIO_EN_PROGRESO':
        return (Icons.directions_bike_rounded, AppColors.primary);
      case 'SERVICIO_NUEVA_OFERTA':
      case 'SERVICIO_OFERTA_ACEPTADA':
        return (Icons.local_offer_rounded, AppColors.warning);
      case 'PEDIDO_NUEVO':
      case 'PEDIDO_ESTADO':
        return (Icons.inventory_2_rounded, AppColors.info);
      case 'CHAT_NUEVO_MENSAJE':
        return (Icons.chat_bubble_outline_rounded, AppColors.primary);
      default:
        return (Icons.notifications_rounded, AppColors.textSecondary);
    }
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final state = ref.watch(notificationsProvider);

    return Scaffold(
      appBar: JypAppBar(
        title: 'Notificaciones',
        actions: [
          IconButton(
            icon: const Icon(Icons.done_all, color: AppColors.primary),
            tooltip: 'Marcar todas como leídas',
            onPressed: state.notifications.isEmpty
                ? null
                : () => ref.read(notificationsProvider.notifier).markAllRead(),
          ),
        ],
      ),
      body: Container(
        decoration: const BoxDecoration(gradient: AppColors.gradientDark),
        child: state.isLoading && state.notifications.isEmpty
            ? const Center(child: CircularProgressIndicator())
            : state.notifications.isEmpty
                ? const EmptyState(
                    icon: Icons.notifications_none_rounded,
                    title: 'Sin notificaciones',
                    subtitle:
                        'Aquí verás ofertas, estados de servicio y pedidos en tiempo real.',
                  )
                : RefreshIndicator(
                    onRefresh: () =>
                        ref.read(notificationsProvider.notifier).load(),
                    child: ListView.separated(
                      padding: const EdgeInsets.all(20),
                      itemCount: state.notifications.length,
                      separatorBuilder: (_, __) => const SizedBox(height: 12),
                      itemBuilder: (context, index) {
                        final notif = state.notifications[index];
                        final (icon, color) = _iconFor(notif.type);
                        return InkWell(
                          onTap: () {
                            ref
                                .read(notificationsProvider.notifier)
                                .markRead(notif.id);
                            if (notif.urlAccion != null &&
                                notif.urlAccion!.isNotEmpty) {
                              context.push(notif.urlAccion!);
                            }
                          },
                          borderRadius: BorderRadius.circular(16),
                          child: Container(
                            padding: const EdgeInsets.all(16),
                            decoration: BoxDecoration(
                              color: AppColors.bgCard,
                              borderRadius: BorderRadius.circular(16),
                              border: Border.all(
                                color: notif.isRead
                                    ? Colors.white.withOpacity(0.06)
                                    : AppColors.primary.withOpacity(0.35),
                              ),
                            ),
                            child: Row(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                CircleAvatar(
                                  radius: 22,
                                  backgroundColor: color.withOpacity(0.15),
                                  child: Icon(icon, color: color, size: 22),
                                ),
                                const SizedBox(width: 14),
                                Expanded(
                                  child: Column(
                                    crossAxisAlignment: CrossAxisAlignment.start,
                                    children: [
                                      Row(
                                        mainAxisAlignment:
                                            MainAxisAlignment.spaceBetween,
                                        children: [
                                          Expanded(
                                            child: Text(
                                              notif.title,
                                              style: const TextStyle(
                                                fontWeight: FontWeight.bold,
                                                color: Colors.white,
                                                fontSize: 14,
                                              ),
                                            ),
                                          ),
                                          Text(
                                            timeago.format(notif.createdAt,
                                                locale: 'es'),
                                            style: const TextStyle(
                                              color: AppColors.textMuted,
                                              fontSize: 11,
                                            ),
                                          ),
                                        ],
                                      ),
                                      const SizedBox(height: 4),
                                      Text(
                                        notif.message,
                                        style: const TextStyle(
                                          color: AppColors.textSecondary,
                                          fontSize: 12,
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                              ],
                            ),
                          ),
                        );
                      },
                    ),
                  ),
      ),
    );
  }
}
