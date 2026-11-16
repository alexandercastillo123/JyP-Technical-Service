import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../application/providers.dart';
import '../../core/utils/formatters.dart';
import '../../theme/app_theme.dart';
import '../../widgets/common_widgets.dart';

class OrderDetailScreen extends ConsumerWidget {
  final String orderId;

  const OrderDetailScreen({
    super.key,
    required this.orderId,
  });

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final storeState = ref.watch(storeProvider);
    if (storeState.clientOrders.isEmpty) {
      return Scaffold(
        appBar: JypAppBar(
          title: 'Detalle de Pedido #${orderId.toUpperCase()}',
          showBack: true,
        ),
        body: const EmptyState(
          icon: Icons.receipt_long_outlined,
          title: 'Pedido no encontrado',
          subtitle: 'No se encontró la información de este pedido. Inténtalo de nuevo.',
        ),
      );
    }

    final order = storeState.clientOrders.firstWhere(
      (o) => o.id == orderId,
      orElse: () => storeState.clientOrders.first,
    );

    return Scaffold(
      appBar: JypAppBar(
        title: 'Detalle de Pedido #${order.id.toUpperCase()}',
        showBack: true,
      ),
      body: Container(
        decoration: const BoxDecoration(gradient: AppColors.gradientDark),
        child: ListView(
          padding: const EdgeInsets.all(20),
          children: [
            // Status and Branch Card
            JypCard(
              padding: const EdgeInsets.all(18),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Text(
                        Formatters.formatDateTime(order.createdAt),
                        style: const TextStyle(fontSize: 12, color: AppColors.textMuted),
                      ),
                      StatusBadge(label: order.status.label, color: AppColors.primary),
                    ],
                  ),
                  const SizedBox(height: 12),
                  Row(
                    children: [
                      Container(
                        padding: const EdgeInsets.all(10),
                        decoration: BoxDecoration(
                          color: AppColors.surface2,
                          borderRadius: BorderRadius.circular(10),
                        ),
                        child: const Icon(Icons.storefront_rounded, color: AppColors.primary, size: 24),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              order.branchName,
                              style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 15),
                            ),
                            const SizedBox(height: 2),
                            const Text(
                              'Punto de despacho oficial J&P',
                              style: TextStyle(color: AppColors.textMuted, fontSize: 12),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
            const SizedBox(height: 16),

            // Stepper Timeline Card
            _buildStatusTimeline(order),
            const SizedBox(height: 20),

            // Products section
            const SectionHeader(title: 'Artículos Comprados'),
            const SizedBox(height: 12),
            ...order.items.map((item) {
              return Padding(
                padding: const EdgeInsets.only(bottom: 10),
                child: JypCard(
                  padding: const EdgeInsets.all(12),
                  child: Row(
                    children: [
                      ClipRRect(
                        borderRadius: BorderRadius.circular(8),
                        child: Image.network(
                          item.product.imageUrl,
                          width: 50,
                          height: 50,
                          fit: BoxFit.cover,
                          errorBuilder: (_, __, ___) => Container(
                            width: 50,
                            height: 50,
                            color: AppColors.surface2,
                            child: const Icon(Icons.memory, color: AppColors.primary),
                          ),
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              item.product.name,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13),
                            ),
                            const SizedBox(height: 4),
                            Text(
                              'Cantidad: ${item.quantity}',
                              style: const TextStyle(color: AppColors.textMuted, fontSize: 12),
                            ),
                          ],
                        ),
                      ),
                      Text(
                        Formatters.formatCurrency(item.subtotal),
                        style: const TextStyle(
                          color: AppColors.primary,
                          fontWeight: FontWeight.bold,
                          fontSize: 14,
                        ),
                      ),
                    ],
                  ),
                ),
              );
            }),
            const SizedBox(height: 14),

            // Delivery & Payment Details Card
            JypCard(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  _buildRow('Método de Entrega', order.isDelivery ? 'Envío a Domicilio' : 'Retiro en Tienda'),
                  if (order.deliveryAddress != null) ...[
                    const SizedBox(height: 8),
                    _buildRow('Dirección', order.deliveryAddress!),
                  ],
                  const SizedBox(height: 8),
                  _buildRow('Método de Pago', order.paymentMethod.label),
                  const SizedBox(height: 14),
                  const Divider(color: AppColors.border),
                  const SizedBox(height: 14),
                  _buildRow('Subtotal', Formatters.formatCurrency(order.subtotal)),
                  const SizedBox(height: 6),
                  _buildRow('Envío', Formatters.formatCurrency(order.deliveryFee)),
                  const SizedBox(height: 10),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const Text(
                        'Total Pagado',
                        style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16),
                      ),
                      Text(
                        Formatters.formatCurrency(order.total),
                        style: const TextStyle(
                          color: AppColors.primary,
                          fontWeight: FontWeight.w800,
                          fontSize: 20,
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
            const SizedBox(height: 28),

            // Actions
            Row(
              children: [
                Expanded(
                  child: JypButton(
                    label: 'Contactar a Tienda',
                    icon: Icons.chat_rounded,
                    onPressed: () => context.push('/client/chat/${order.id}'),
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: JypButton(
                    label: 'Boleta Electrónica',
                    outlined: true,
                    icon: Icons.receipt_long_rounded,
                    onPressed: () {
                      ScaffoldMessenger.of(context).showSnackBar(
                        const SnackBar(content: Text('Descargando boleta electrónica en PDF...')),
                      );
                    },
                  ),
                ),
              ],
            ),
            const SizedBox(height: 30),
          ],
        ),
      ),
    );
  }

  Widget _buildStatusTimeline(Order order) {
    final isDelivery = order.isDelivery;
    final List<Map<String, dynamic>> steps;

    if (isDelivery) {
      steps = [
        {'title': 'Pagado', 'desc': 'Culqi / Confirmado', 'icon': Icons.payment_rounded, 'done': true},
        {
          'title': 'Preparando',
          'desc': 'Empaquetando en tienda',
          'icon': Icons.inventory_2_outlined,
          'done': order.status == OrderStatus.preparing ||
              order.status == OrderStatus.outForDelivery ||
              order.status == OrderStatus.delivered
        },
        {
          'title': 'En Camino',
          'desc': 'Motorizado asignado',
          'icon': Icons.two_wheeler_rounded,
          'done': order.status == OrderStatus.outForDelivery || order.status == OrderStatus.delivered
        },
        {'title': 'Entregado', 'desc': 'En tu domicilio', 'icon': Icons.home_rounded, 'done': order.status == OrderStatus.delivered},
      ];
    } else {
      steps = [
        {'title': 'Pagado', 'desc': 'Culqi / Confirmado', 'icon': Icons.payment_rounded, 'done': true},
        {
          'title': 'Preparando',
          'desc': 'Alistando en mostrador',
          'icon': Icons.inventory_2_outlined,
          'done': order.status == OrderStatus.preparing ||
              order.status == OrderStatus.readyForPickup ||
              order.status == OrderStatus.delivered
        },
        {
          'title': 'Listo para Recojo',
          'desc': 'Disponible en sucursal',
          'icon': Icons.storefront_rounded,
          'done': order.status == OrderStatus.readyForPickup || order.status == OrderStatus.delivered
        },
        {'title': 'Retirado', 'desc': 'Entregado a cliente', 'icon': Icons.check_circle_outline, 'done': order.status == OrderStatus.delivered},
      ];
    }

    return JypCard(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                isDelivery ? 'Estado de Envío (Delivery)' : 'Estado de Retiro en Tienda',
                style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13),
              ),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                decoration: BoxDecoration(
                  color: isDelivery ? Colors.blue.withOpacity(0.12) : Colors.amber.withOpacity(0.12),
                  borderRadius: BorderRadius.circular(6),
                  border: Border.all(
                    color: isDelivery ? Colors.blue.withOpacity(0.3) : Colors.amber.withOpacity(0.3),
                  ),
                ),
                child: Text(
                  isDelivery ? 'Entrega a Domicilio' : 'Retiro en Sucursal',
                  style: TextStyle(
                    fontSize: 10.5,
                    fontWeight: FontWeight.w700,
                    color: isDelivery ? Colors.blue : Colors.amber,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 14),
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: List.generate(steps.length, (idx) {
              final step = steps[idx];
              final isDone = step['done'] as bool;
              final isLast = idx == steps.length - 1;

              return Expanded(
                child: Column(
                  children: [
                    Row(
                      children: [
                        Expanded(
                          child: Container(
                            height: 2,
                            color: idx == 0 ? Colors.transparent : (isDone ? AppColors.primary : AppColors.border),
                          ),
                        ),
                        Container(
                          width: 28,
                          height: 28,
                          decoration: BoxDecoration(
                            shape: BoxShape.circle,
                            color: isDone ? AppColors.primary : AppColors.surface2,
                            border: Border.all(
                              color: isDone ? AppColors.primary : AppColors.border,
                              width: 1.5,
                            ),
                          ),
                          child: Icon(
                            step['icon'] as IconData,
                            size: 14,
                            color: isDone ? Colors.black : AppColors.textMuted,
                          ),
                        ),
                        Expanded(
                          child: Container(
                            height: 2,
                            color: isLast ? Colors.transparent : (isDone ? AppColors.primary : AppColors.border),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 6),
                    Text(
                      step['title'] as String,
                      textAlign: TextAlign.center,
                      style: TextStyle(
                        fontSize: 10.5,
                        fontWeight: isDone ? FontWeight.bold : FontWeight.normal,
                        color: isDone ? AppColors.textPrimary : AppColors.textMuted,
                      ),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      step['desc'] as String,
                      textAlign: TextAlign.center,
                      style: const TextStyle(fontSize: 9, color: AppColors.textMuted),
                    ),
                  ],
                ),
              );
            }),
          ),
        ],
      ),
    );
  }

  Widget _buildRow(String label, String value) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        Text(label, style: const TextStyle(fontSize: 13, color: AppColors.textMuted)),
        Flexible(
          child: Text(
            value,
            textAlign: TextAlign.right,
            style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600),
          ),
        ),
      ],
    );
  }
}
