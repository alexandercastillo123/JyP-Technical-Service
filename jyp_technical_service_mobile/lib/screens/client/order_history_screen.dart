import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../application/providers.dart';
import '../../core/utils/formatters.dart';
import '../../domain/services/models/service_models.dart';
import '../../theme/app_theme.dart';
import '../../widgets/common_widgets.dart';

class OrderHistoryScreen extends ConsumerStatefulWidget {
  final int initialTabIndex;

  const OrderHistoryScreen({super.key, this.initialTabIndex = 0});

  @override
  ConsumerState<OrderHistoryScreen> createState() => _OrderHistoryScreenState();
}

class _OrderHistoryScreenState extends ConsumerState<OrderHistoryScreen>
    with SingleTickerProviderStateMixin {
  late TabController _tabController;

  @override
  void initState() {
    super.initState();
    _tabController = TabController(
      length: 2,
      vsync: this,
      initialIndex: widget.initialTabIndex,
    );
  }

  @override
  void dispose() {
    _tabController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final serviceState = ref.watch(serviceRequestProvider);
    final storeState = ref.watch(storeProvider);

    final requests = serviceState.requests;
    final orders = storeState.clientOrders;

    final activeOffersCount = requests
        .where((r) =>
            r.status == ServiceStatus.offersReceived && r.offers.isNotEmpty)
        .fold<int>(0, (sum, r) => sum + r.offers.length);

    return Scaffold(
      appBar: AppBar(
        title: const Text('Mis Pedidos y Servicios'),
        centerTitle: true,
        automaticallyImplyLeading: false,
        backgroundColor: AppColors.bgDark,
        elevation: 0,
        bottom: TabBar(
          controller: _tabController,
          indicatorColor: AppColors.primary,
          indicatorWeight: 3,
          labelColor: AppColors.primary,
          unselectedLabelColor: AppColors.textMuted,
          labelStyle: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13),
          tabs: [
            Tab(
              icon: Badge(
                isLabelVisible: activeOffersCount > 0,
                label: Text('$activeOffersCount'),
                backgroundColor: AppColors.primary,
                textColor: const Color(0xFF001A00),
                child: const Icon(Icons.handyman_rounded, size: 20),
              ),
              text: 'Servicios IT',
            ),
            Tab(
              icon: Badge(
                isLabelVisible: orders.any((o) =>
                    o.status == OrderStatus.pending ||
                    o.status == OrderStatus.preparing),
                child: const Icon(Icons.shopping_bag_outlined, size: 20),
              ),
              text: 'Compras Tienda',
            ),
          ],
        ),
      ),
      body: Container(
        decoration: const BoxDecoration(gradient: AppColors.gradientDark),
        child: TabBarView(
          controller: _tabController,
          children: [
            // TAB 1: SERVICIOS TÉCNICOS IT (INDRIVE Y SOLICITUDES)
            _ServicesListView(requests: requests),

            // TAB 2: PEDIDOS DE TIENDA (PRODUCTOS Y REPUESTOS)
            _OrdersListView(orders: orders),
          ],
        ),
      ),
    );
  }
}

class _ServicesListView extends StatelessWidget {
  final List<ServiceRequest> requests;

  const _ServicesListView({required this.requests});

  @override
  Widget build(BuildContext context) {
    if (requests.isEmpty) {
      return Center(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const EmptyState(
                title: 'Sin solicitudes técnicas activas',
                subtitle:
                    'Publica una falla de tu PC, laptop o red y recibe propuestas y contraofertas de técnicos certificados.',
                icon: Icons.assignment_outlined,
              ),
              const SizedBox(height: 20),
              JypButton(
                label: 'Solicitar Soporte IT (inDrive)',
                icon: Icons.add_circle_outline_rounded,
                onPressed: () => context.push('/client/service-request'),
              ),
            ],
          ),
        ),
      );
    }

    return ListView.separated(
      padding: const EdgeInsets.all(16),
      itemCount: requests.length,
      separatorBuilder: (_, __) => const SizedBox(height: 12),
      itemBuilder: (context, i) {
        final req = requests[i];
        final hasOffers = req.offers.isNotEmpty &&
            (req.status == ServiceStatus.offersReceived ||
                req.status == ServiceStatus.pending);
        final isSearching = req.status == ServiceStatus.pending;
        final isAssigned = req.status == ServiceStatus.assigned ||
            req.status == ServiceStatus.onTheWay ||
            req.status == ServiceStatus.inDiagnosis ||
            req.status == ServiceStatus.inProgress;
        final isCompleted = req.status == ServiceStatus.confirmed ||
            req.status == ServiceStatus.completed;

        Color badgeColor = AppColors.info;
        String badgeText = req.status.label;

        if (hasOffers) {
          badgeColor = AppColors.primary;
          badgeText = '${req.offers.length} propuesta(s)';
        } else if (isSearching) {
          badgeColor = AppColors.warning;
          badgeText = 'Buscando técnicos';
        } else if (isAssigned) {
          badgeColor = AppColors.info;
          badgeText = req.status.label;
        } else if (isCompleted) {
          badgeColor = AppColors.success;
          badgeText = 'Finalizado';
        }

        return JypCard(
          onTap: () {
            if (hasOffers || isSearching) {
              context.push('/client/searching-technician/${req.id}');
            } else if (isAssigned || isCompleted) {
              context.push('/client/appointment/${req.id}');
            }
          },
          padding: const EdgeInsets.all(14),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // Header fila: icono, titulo y badge
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Container(
                    width: 44,
                    height: 44,
                    decoration: BoxDecoration(
                      color: hasOffers
                          ? AppColors.primary.withOpacity(0.15)
                          : AppColors.surface2,
                      borderRadius: BorderRadius.circular(10),
                    ),
                    child: Icon(
                      hasOffers
                          ? Icons.assignment_ind_rounded
                          : Icons.laptop_chromebook_rounded,
                      color: hasOffers ? AppColors.primary : AppColors.textSecondary,
                      size: 22,
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          req.title,
                          style: const TextStyle(
                            fontWeight: FontWeight.bold,
                            fontSize: 14,
                            height: 1.25,
                          ),
                          maxLines: 2,
                          overflow: TextOverflow.ellipsis,
                        ),
                        const SizedBox(height: 4),
                        Text(
                          '${req.category} • ${Formatters.formatDate(req.createdAt)}',
                          style: const TextStyle(
                            fontSize: 11,
                            color: AppColors.textMuted,
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(width: 8),
                  StatusBadge(label: badgeText, color: badgeColor),
                ],
              ),

              const SizedBox(height: 10),

              // Fila presupuesto y detalles
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
                decoration: BoxDecoration(
                  color: AppColors.surface2,
                  borderRadius: BorderRadius.circular(8),
                ),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Row(
                      children: [
                        const Icon(Icons.attach_money,
                            size: 14, color: AppColors.textMuted),
                        Text(
                          'Presupuesto: ${Formatters.formatCurrency(req.estimatedBudget)}',
                          style: const TextStyle(
                            fontSize: 12,
                            fontWeight: FontWeight.w600,
                            color: AppColors.textSecondary,
                          ),
                        ),
                      ],
                    ),
                    if (req.assignedTechnicianName != null)
                      Row(
                        children: [
                          const Icon(Icons.person_pin_circle_rounded,
                              size: 14, color: AppColors.primary),
                          const SizedBox(width: 4),
                          Text(
                            req.assignedTechnicianName!,
                            style: const TextStyle(
                              fontSize: 12,
                              fontWeight: FontWeight.w700,
                              color: AppColors.primary,
                            ),
                          ),
                        ],
                      ),
                  ],
                ),
              ),

              // Banner interactivo si tiene propuestas pendientes
              if (hasOffers) ...[
                const SizedBox(height: 10),
                Container(
                  padding: const EdgeInsets.all(10),
                  decoration: BoxDecoration(
                    color: AppColors.primary.withOpacity(0.12),
                    borderRadius: BorderRadius.circular(8),
                    border: Border.all(color: AppColors.primary.withOpacity(0.4)),
                  ),
                  child: Row(
                    children: [
                      const Icon(Icons.touch_app_rounded,
                          size: 18, color: AppColors.primary),
                      const SizedBox(width: 8),
                      Expanded(
                        child: Text(
                          'Tienes ${req.offers.length} propuesta(s) de técnicos. Toca aquí para ver detalles y elegir.',
                          style: const TextStyle(
                            fontSize: 12,
                            fontWeight: FontWeight.w700,
                            color: AppColors.primary,
                          ),
                        ),
                      ),
                      const Icon(Icons.chevron_right_rounded,
                          color: AppColors.primary, size: 18),
                    ],
                  ),
                ),
              ],
            ],
          ),
        );
      },
    );
  }
}

class _OrdersListView extends StatelessWidget {
  final List<dynamic> orders;

  const _OrdersListView({required this.orders});

  @override
  Widget build(BuildContext context) {
    if (orders.isEmpty) {
      return const Center(
        child: EmptyState(
          title: 'Sin pedidos de tienda registrados',
          subtitle:
              'Tus compras de componentes, repuestos y accesorios en sucursales J&P aparecerán aquí.',
          icon: Icons.receipt_long_outlined,
        ),
      );
    }

    return ListView.separated(
      padding: const EdgeInsets.all(16),
      itemCount: orders.length,
      separatorBuilder: (_, __) => const SizedBox(height: 12),
      itemBuilder: (context, i) {
        final order = orders[i];
        Color statusColor = AppColors.info;
        if (order.status == OrderStatus.delivered ||
            order.status == OrderStatus.confirmed) {
          statusColor = AppColors.success;
        } else if (order.status == OrderStatus.cancelled) {
          statusColor = AppColors.error;
        } else if (order.status == OrderStatus.preparing ||
            order.status == OrderStatus.readyForPickup) {
          statusColor = AppColors.warning;
        }

        return JypCard(
          onTap: () => context.push('/client/orders/${order.id}'),
          padding: const EdgeInsets.all(16),
          child: Row(
            children: [
              Container(
                width: 48,
                height: 48,
                decoration: BoxDecoration(
                  color: AppColors.surface2,
                  borderRadius: BorderRadius.circular(12),
                ),
                child: const Icon(Icons.receipt_rounded, color: AppColors.primary),
              ),
              const SizedBox(width: 14),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Pedido #${order.id.toUpperCase()}',
                      style: Theme.of(context).textTheme.titleSmall?.copyWith(
                            fontWeight: FontWeight.bold,
                          ),
                    ),
                    const SizedBox(height: 3),
                    Text(
                      '${order.branchName} • ${order.items.length} ${order.items.length == 1 ? 'ítem' : 'ítems'}',
                      style: const TextStyle(
                          fontSize: 12, color: AppColors.textMuted),
                    ),
                    const SizedBox(height: 3),
                    Text(
                      Formatters.formatDate(order.createdAt),
                      style: const TextStyle(
                          fontSize: 11, color: AppColors.textMuted),
                    ),
                  ],
                ),
              ),
              Column(
                crossAxisAlignment: CrossAxisAlignment.end,
                children: [
                  StatusBadge(label: order.status.label, color: statusColor),
                  const SizedBox(height: 6),
                  Text(
                    Formatters.formatCurrency(order.total),
                    style: const TextStyle(
                      fontFamily: 'Manrope',
                      color: AppColors.primary,
                      fontWeight: FontWeight.w800,
                      fontSize: 15,
                    ),
                  ),
                ],
              ),
            ],
          ),
        );
      },
    );
  }
}
