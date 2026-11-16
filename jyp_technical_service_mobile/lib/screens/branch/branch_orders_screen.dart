import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../application/providers.dart';
import '../../core/utils/formatters.dart';
import '../../theme/app_theme.dart';
import '../../widgets/common_widgets.dart';

class BranchOrdersScreen extends ConsumerWidget {
  const BranchOrdersScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final storeState = ref.watch(storeProvider);
    final orders = storeState.clientOrders;

    return Scaffold(
      appBar: const JypAppBar(
        title: 'Pedidos de Sucursal',
        showBack: true,
      ),
      body: Container(
        decoration: const BoxDecoration(gradient: AppColors.gradientDark),
        child: orders.isEmpty
            ? const Center(
                child: EmptyState(
                  title: 'No hay pedidos activos',
                  subtitle: 'Los pedidos realizados a esta sucursal aparecerán aquí',
                  icon: Icons.receipt_long_outlined,
                ),
              )
            : ListView.separated(
                padding: const EdgeInsets.all(20),
                itemCount: orders.length,
                separatorBuilder: (_, __) => const SizedBox(height: 14),
                itemBuilder: (context, i) {
                  final order = orders[i];
                  return JypCard(
                    padding: const EdgeInsets.all(16),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Text(
                              'Pedido #${order.id.toUpperCase()}',
                              style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 15),
                            ),
                            StatusBadge(
                              label: order.status.label,
                              color: order.status == OrderStatus.delivered
                                  ? AppColors.success
                                  : (order.status == OrderStatus.outForDelivery || order.status == OrderStatus.readyForPickup)
                                      ? AppColors.primary
                                      : AppColors.warning,
                            ),
                          ],
                        ),
                        const SizedBox(height: 8),
                        Row(
                          children: [
                            Container(
                              padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                              decoration: BoxDecoration(
                                color: order.isDelivery
                                    ? Colors.blue.withOpacity(0.15)
                                    : Colors.amber.withOpacity(0.15),
                                borderRadius: BorderRadius.circular(6),
                                border: Border.all(
                                  color: order.isDelivery
                                      ? Colors.blue.withOpacity(0.4)
                                      : Colors.amber.withOpacity(0.4),
                                ),
                              ),
                              child: Row(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  Icon(
                                    order.isDelivery ? Icons.two_wheeler_rounded : Icons.storefront_rounded,
                                    size: 14,
                                    color: order.isDelivery ? Colors.blue : Colors.amber,
                                  ),
                                  const SizedBox(width: 4),
                                  Text(
                                    order.isDelivery ? 'Delivery a Domicilio' : 'Retiro en Mostrador',
                                    style: TextStyle(
                                      fontSize: 11,
                                      fontWeight: FontWeight.bold,
                                      color: order.isDelivery ? Colors.blue : Colors.amber,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 6),
                        Text(
                          'Cliente: ${order.clientName} (${order.clientPhone})',
                          style: const TextStyle(fontSize: 13, color: AppColors.textSecondary),
                        ),
                        if (order.isDelivery && order.deliveryAddress != null) ...[
                          const SizedBox(height: 4),
                          Text(
                            'Dirección: ${order.deliveryAddress}',
                            style: const TextStyle(fontSize: 12, color: AppColors.textMuted),
                          ),
                        ],
                        const SizedBox(height: 12),
                        const Divider(color: AppColors.border),
                        const SizedBox(height: 8),

                        // Products summary
                        ...order.items.map((item) {
                          return Padding(
                            padding: const EdgeInsets.symmetric(vertical: 3),
                            child: Row(
                              mainAxisAlignment: MainAxisAlignment.spaceBetween,
                              children: [
                                Expanded(
                                  child: Text(
                                    '${item.quantity}x ${item.product.name}',
                                    style: const TextStyle(fontSize: 12),
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                  ),
                                ),
                                Text(
                                  Formatters.formatCurrency(item.subtotal),
                                  style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600),
                                ),
                              ],
                            ),
                          );
                        }),

                        const SizedBox(height: 12),
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Text(
                              'Total: ${Formatters.formatCurrency(order.total)}',
                              style: const TextStyle(
                                fontFamily: 'Manrope',
                                fontWeight: FontWeight.bold,
                                fontSize: 16,
                                color: AppColors.primary,
                              ),
                            ),
                            _buildActionButton(context, ref, order),
                          ],
                        ),
                      ],
                    ),
                  );
                },
              ),
      ),
    );
  }

  Widget _buildActionButton(BuildContext context, WidgetRef ref, Order order) {
    if (order.status == OrderStatus.delivered) {
      return Container(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
        decoration: BoxDecoration(
          color: AppColors.success.withOpacity(0.12),
          borderRadius: BorderRadius.circular(6),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Icon(Icons.check_circle_outline, size: 14, color: AppColors.success),
            const SizedBox(width: 4),
            Text(
              order.isDelivery ? 'Entregado' : 'Retirado',
              style: const TextStyle(fontSize: 12, color: AppColors.success, fontWeight: FontWeight.bold),
            ),
          ],
        ),
      );
    }

    if (order.isDelivery) {
      // Flujo DELIVERY
      if (order.status == OrderStatus.confirmed || order.status == OrderStatus.pending) {
        return ElevatedButton.icon(
          onPressed: () => _updateStatus(context, ref, order, OrderStatus.preparing, 'Preparando pedido para envío'),
          icon: const Icon(Icons.inventory_2_outlined, size: 14),
          label: const Text('Comenzar Preparación'),
          style: ElevatedButton.styleFrom(backgroundColor: AppColors.warning, foregroundColor: Colors.black),
        );
      } else if (order.status == OrderStatus.preparing) {
        return ElevatedButton.icon(
          onPressed: () => _updateStatus(context, ref, order, OrderStatus.outForDelivery, 'Pedido despachado con repartidor (en camino)'),
          icon: const Icon(Icons.two_wheeler, size: 14),
          label: const Text('Despachar Delivery'),
          style: ElevatedButton.styleFrom(backgroundColor: Colors.blue, foregroundColor: Colors.white),
        );
      } else if (order.status == OrderStatus.outForDelivery) {
        return ElevatedButton.icon(
          onPressed: () => _updateStatus(context, ref, order, OrderStatus.delivered, 'Pedido entregado en destino exitosamente'),
          icon: const Icon(Icons.check_circle, size: 14),
          label: const Text('Marcar Entregado'),
          style: ElevatedButton.styleFrom(backgroundColor: AppColors.primary, foregroundColor: const Color(0xFF001A00)),
        );
      }
    } else {
      // Flujo RETIRO EN TIENDA
      if (order.status == OrderStatus.confirmed || order.status == OrderStatus.pending) {
        return ElevatedButton.icon(
          onPressed: () => _updateStatus(context, ref, order, OrderStatus.preparing, 'Preparando pedido para retiro en tienda'),
          icon: const Icon(Icons.inventory_2_outlined, size: 14),
          label: const Text('Comenzar Preparación'),
          style: ElevatedButton.styleFrom(backgroundColor: AppColors.warning, foregroundColor: Colors.black),
        );
      } else if (order.status == OrderStatus.preparing) {
        return ElevatedButton.icon(
          onPressed: () => _updateStatus(context, ref, order, OrderStatus.readyForPickup, 'Pedido listo en mostrador para ser recogido'),
          icon: const Icon(Icons.storefront, size: 14),
          label: const Text('Listo para Recojo'),
          style: ElevatedButton.styleFrom(backgroundColor: AppColors.primary, foregroundColor: const Color(0xFF001A00)),
        );
      } else if (order.status == OrderStatus.readyForPickup) {
        return ElevatedButton.icon(
          onPressed: () => _updateStatus(context, ref, order, OrderStatus.delivered, 'Pedido retirado por el cliente en mostrador'),
          icon: const Icon(Icons.handshake_outlined, size: 14),
          label: const Text('Entregar en Mostrador'),
          style: ElevatedButton.styleFrom(backgroundColor: AppColors.success, foregroundColor: Colors.white),
        );
      }
    }

    return const SizedBox.shrink();
  }

  void _updateStatus(BuildContext context, WidgetRef ref, Order order, OrderStatus newStatus, String msg) {
    ref.read(storeRepositoryProvider).updateOrderStatus(order.id, newStatus);
    ref.read(storeProvider.notifier).init();
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text('Pedido #${order.id}: $msg')),
    );
  }
}
