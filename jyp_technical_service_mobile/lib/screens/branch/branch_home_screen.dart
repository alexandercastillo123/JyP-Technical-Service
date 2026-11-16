import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../application/providers.dart';
import '../../core/utils/formatters.dart';
import '../../domain/services/models/service_models.dart';
import '../../theme/app_theme.dart';
import '../../widgets/common_widgets.dart';
import 'branch_catalog_mgmt_screen.dart';
import 'branch_chats_screen.dart';
import 'branch_orders_screen.dart';

class BranchHomeScreen extends ConsumerStatefulWidget {
  const BranchHomeScreen({super.key});

  @override
  ConsumerState<BranchHomeScreen> createState() => _BranchHomeScreenState();
}

class _BranchHomeScreenState extends ConsumerState<BranchHomeScreen> {
  int _currentTab = 0;
  bool _isOpen = true;

  @override
  Widget build(BuildContext context) {
    final user = ref.watch(authProvider).user;

    final pages = [
      _BranchDashboardTab(
        isOpen: _isOpen,
        onNavigateTab: (tabIndex) => setState(() => _currentTab = tabIndex),
      ),
      const BranchCatalogMgmtScreen(),
      const BranchOrdersScreen(),
      _BranchMarketplaceTab(branchName: user?.fullName ?? 'J&P Sucursal'),
      const BranchChatsScreen(),
    ];

    return Scaffold(
      appBar: AppBar(
        backgroundColor: AppColors.bgDark,
        elevation: 0,
        title: GestureDetector(
          onTap: () => context.push('/branch/profile'),
          child: Row(
            children: [
              Container(
                padding: const EdgeInsets.all(6),
                decoration: BoxDecoration(
                  color: AppColors.branchColor.withOpacity(0.2),
                  borderRadius: BorderRadius.circular(10),
                ),
                child: const Icon(Icons.storefront_rounded, color: AppColors.branchColor, size: 24),
              ),
              const SizedBox(width: 10),
              Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    user?.fullName ?? 'J&P Sucursal Miraflores',
                    style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14),
                  ),
                  Text(
                    _isOpen ? 'Abierto • Lun-Sáb 9am - 8pm' : 'Cerrado temporalmente',
                    style: TextStyle(
                      fontSize: 11,
                      color: _isOpen ? AppColors.success : AppColors.error,
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
        actions: [
          Row(
            children: [
              Text(
                _isOpen ? 'ABIERTO' : 'CERRADO',
                style: TextStyle(
                  fontSize: 10,
                  fontWeight: FontWeight.bold,
                  color: _isOpen ? AppColors.success : AppColors.error,
                ),
              ),
              Switch(
                value: _isOpen,
                activeColor: AppColors.primary,
                onChanged: (val) => setState(() => _isOpen = val),
              ),
            ],
          ),
        ],
      ),
      body: IndexedStack(
        index: _currentTab,
        children: pages,
      ),
      bottomNavigationBar: Container(
        decoration: BoxDecoration(
          color: AppColors.bgCard,
          border: Border(top: BorderSide(color: AppColors.border)),
        ),
        child: NavigationBar(
          selectedIndex: _currentTab,
          onDestinationSelected: (i) => setState(() => _currentTab = i),
          destinations: const [
            NavigationDestination(icon: Icon(Icons.storefront_rounded), label: 'Panel'),
            NavigationDestination(icon: Icon(Icons.inventory_2_rounded), label: 'Stock'),
            NavigationDestination(icon: Icon(Icons.receipt_rounded), label: 'Pedidos'),
            NavigationDestination(icon: Icon(Icons.handyman_rounded), label: 'Solicitudes'),
            NavigationDestination(icon: Icon(Icons.chat_bubble_outline_rounded), label: 'Mensajes'),
          ],
        ),
      ),
    );
  }
}

class _BranchDashboardTab extends ConsumerWidget {
  final bool isOpen;
  final Function(int) onNavigateTab;

  const _BranchDashboardTab({
    required this.isOpen,
    required this.onNavigateTab,
  });

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final storeState = ref.watch(storeProvider);
    final orders = storeState.clientOrders;

    return Container(
      decoration: const BoxDecoration(gradient: AppColors.gradientDark),
      child: ListView(
        padding: const EdgeInsets.all(20),
        children: [
          // Revenue & Metrics Banner
          Container(
            padding: const EdgeInsets.all(20),
            decoration: BoxDecoration(
              gradient: AppColors.gradientCard,
              borderRadius: BorderRadius.circular(20),
              border: Border.all(color: AppColors.branchColor.withOpacity(0.4)),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    const Text(
                      'VENTAS DEL DÍA (Móvil + Local)',
                      style: TextStyle(
                        color: AppColors.textMuted,
                        fontSize: 11,
                        fontWeight: FontWeight.bold,
                        letterSpacing: 1.1,
                      ),
                    ),
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                      decoration: BoxDecoration(
                        color: AppColors.branchColor.withOpacity(0.2),
                        borderRadius: BorderRadius.circular(6),
                      ),
                      child: const Text(
                        '+18% vs ayer',
                        style: TextStyle(color: AppColors.branchColor, fontSize: 10, fontWeight: FontWeight.bold),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 10),
                const Text(
                  'S/. 1,480.00',
                  style: TextStyle(
                    fontFamily: 'Manrope',
                    color: AppColors.primary,
                    fontSize: 32,
                    fontWeight: FontWeight.w900,
                  ),
                ),
                const SizedBox(height: 16),
                Row(
                  children: [
                    _buildMiniMetric('Pedidos Hoy', '${orders.length + 3}', Icons.shopping_bag_rounded),
                    const SizedBox(width: 12),
                    _buildMiniMetric('Citas en Local', '4', Icons.calendar_today_rounded),
                    const SizedBox(width: 12),
                    _buildMiniMetric('Productos', '${storeState.products.length}', Icons.inventory_2_rounded),
                  ],
                ),
              ],
            ),
          ),
          const SizedBox(height: 24),

          // Fast actions grid
          const SectionHeader(title: 'Gestión de Sucursal'),
          const SizedBox(height: 12),
          GridView.count(
            crossAxisCount: 2,
            shrinkWrap: true,
            physics: const NeverScrollableScrollPhysics(),
            crossAxisSpacing: 12,
            mainAxisSpacing: 12,
            childAspectRatio: 1.4,
            children: [
              _buildActionCard(
                'Catálogo & Stock',
                '${storeState.products.length} productos',
                Icons.inventory_rounded,
                AppColors.primary,
                () => onNavigateTab(1),
              ),
              _buildActionCard(
                'Agregar Producto',
                'Nuevo ingreso',
                Icons.add_box_rounded,
                AppColors.clientColor,
                () => context.push('/branch/catalog/add'),
              ),
              _buildActionCard(
                'Pedidos Tienda',
                '${orders.length} órdenes',
                Icons.receipt_long_rounded,
                AppColors.branchColor,
                () => onNavigateTab(2),
              ),
              _buildActionCard(
                'Bolsa Solicitudes',
                'Postular con técnicos',
                Icons.handyman_rounded,
                AppColors.warning,
                () => onNavigateTab(3),
              ),
            ],
          ),
          const SizedBox(height: 24),

          // Low Stock Alert
          Container(
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              color: AppColors.warning.withOpacity(0.1),
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: AppColors.warning.withOpacity(0.4)),
            ),
            child: Row(
              children: [
                const Icon(Icons.warning_amber_rounded, color: AppColors.warning, size: 28),
                const SizedBox(width: 12),
                const Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text('Alerta de Stock Bajo', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 13, color: AppColors.warning)),
                      SizedBox(height: 2),
                      Text('Quedan menos de 3 unidades en Fuente EVGA 600W y Memoria RAM 16GB.', style: TextStyle(color: AppColors.textSecondary, fontSize: 12)),
                    ],
                  ),
                ),
                TextButton(
                  onPressed: () => onNavigateTab(1),
                  child: const Text('Reponer'),
                ),
              ],
            ),
          ),
          const SizedBox(height: 24),

          // Pending Orders Preview
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              const SectionHeader(title: 'Pedidos para Despacho'),
              TextButton(
                onPressed: () => onNavigateTab(2),
                child: const Text('Ver todos'),
              ),
            ],
          ),
          const SizedBox(height: 10),
          ...orders.map((o) {
            return Container(
              margin: const EdgeInsets.only(bottom: 10),
              child: JypCard(
                onTap: () => onNavigateTab(2),
                padding: const EdgeInsets.all(14),
                child: Row(
                  children: [
                    Container(
                      padding: const EdgeInsets.all(10),
                      decoration: BoxDecoration(
                        color: AppColors.surface2,
                        borderRadius: BorderRadius.circular(10),
                      ),
                      child: const Icon(Icons.shopping_bag_outlined, color: AppColors.primary),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'Pedido #${o.id.toUpperCase()} • ${o.clientName}',
                            style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13),
                          ),
                          const SizedBox(height: 2),
                          Text(
                            '${o.items.length} items • ${o.isDelivery ? 'Delivery' : 'Retiro en tienda'}',
                            style: const TextStyle(color: AppColors.textMuted, fontSize: 12),
                          ),
                        ],
                      ),
                    ),
                    Column(
                      crossAxisAlignment: CrossAxisAlignment.end,
                      children: [
                        StatusBadge(label: o.status.label, color: AppColors.warning),
                        const SizedBox(height: 4),
                        Text(Formatters.formatCurrency(o.total), style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13, color: AppColors.primary)),
                      ],
                    ),
                  ],
                ),
              ),
            );
          }),
          const SizedBox(height: 30),
        ],
      ),
    );
  }

  Widget _buildMiniMetric(String title, String value, IconData icon) {
    return Expanded(
      child: Container(
        padding: const EdgeInsets.symmetric(vertical: 8, horizontal: 8),
        decoration: BoxDecoration(
          color: AppColors.surface1,
          borderRadius: BorderRadius.circular(10),
        ),
        child: Row(
          children: [
            Icon(icon, size: 16, color: AppColors.primary),
            const SizedBox(width: 6),
            Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(value, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
                Text(title, style: const TextStyle(color: AppColors.textMuted, fontSize: 9)),
              ],
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildActionCard(String title, String subtitle, IconData icon, Color color, VoidCallback onTap) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(16),
      child: Container(
        padding: const EdgeInsets.all(14),
        decoration: BoxDecoration(
          color: AppColors.surface1,
          borderRadius: BorderRadius.circular(16),
          border: Border.all(color: AppColors.border),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(icon, color: color, size: 26),
            const SizedBox(height: 8),
            Text(title, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
            const SizedBox(height: 2),
            Text(subtitle, style: const TextStyle(color: AppColors.textMuted, fontSize: 11)),
          ],
        ),
      ),
    );
  }
}

class _BranchMarketplaceTab extends ConsumerWidget {
  final String branchName;

  const _BranchMarketplaceTab({required this.branchName});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final serviceState = ref.watch(serviceRequestProvider);
    final openRequests = serviceState.requests
        .where((r) => r.status == ServiceStatus.pending || r.status == ServiceStatus.offersReceived)
        .toList();

    return Container(
      decoration: const BoxDecoration(gradient: AppColors.gradientDark),
      child: Column(
        children: [
          Container(
            padding: const EdgeInsets.fromLTRB(20, 16, 20, 12),
            color: AppColors.bgDark,
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                const Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Bolsa de Solicitudes Abiertas',
                      style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16),
                    ),
                    Text(
                      'inDrive Marketplace • Postula con tu sucursal',
                      style: TextStyle(fontSize: 12, color: AppColors.textMuted),
                    ),
                  ],
                ),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                  decoration: BoxDecoration(
                    color: AppColors.primary.withOpacity(0.15),
                    borderRadius: BorderRadius.circular(20),
                    border: Border.all(color: AppColors.primary.withOpacity(0.4)),
                  ),
                  child: Text(
                    '${openRequests.length} abiertas',
                    style: const TextStyle(fontSize: 11, fontWeight: FontWeight.bold, color: AppColors.primary),
                  ),
                ),
              ],
            ),
          ),
          Expanded(
            child: openRequests.isEmpty
                ? const Center(
                    child: EmptyState(
                      title: 'No hay solicitudes abiertas',
                      subtitle: 'Las solicitudes de clientes en tu zona se mostrarán en tiempo real.',
                      icon: Icons.radar_rounded,
                    ),
                  )
                : ListView.separated(
                    padding: const EdgeInsets.all(16),
                    itemCount: openRequests.length,
                    separatorBuilder: (_, __) => const SizedBox(height: 12),
                    itemBuilder: (context, i) {
                      final req = openRequests[i];
                      return JypCard(
                        padding: const EdgeInsets.all(16),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              mainAxisAlignment: MainAxisAlignment.spaceBetween,
                              children: [
                                Text(
                                  req.category,
                                  style: const TextStyle(
                                    fontSize: 11,
                                    fontWeight: FontWeight.bold,
                                    color: AppColors.primary,
                                  ),
                                ),
                                StatusBadge(label: 'Presupuesto: S/. ${req.estimatedBudget.toStringAsFixed(2)}', color: AppColors.success),
                              ],
                            ),
                            const SizedBox(height: 6),
                            Text(
                              req.title,
                              style: const TextStyle(fontSize: 15, fontWeight: FontWeight.bold),
                            ),
                            const SizedBox(height: 4),
                            Text(
                              req.description,
                              maxLines: 2,
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(fontSize: 12, color: AppColors.textSecondary),
                            ),
                            const SizedBox(height: 10),
                            Row(
                              children: [
                                const Icon(Icons.location_on_outlined, size: 14, color: AppColors.textMuted),
                                const SizedBox(width: 4),
                                Expanded(
                                  child: Text(
                                    req.clientAddress,
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    style: const TextStyle(fontSize: 11, color: AppColors.textMuted),
                                  ),
                                ),
                              ],
                            ),
                            const SizedBox(height: 12),
                            const Divider(color: AppColors.border),
                            const SizedBox(height: 8),
                            Row(
                              mainAxisAlignment: MainAxisAlignment.end,
                              children: [
                                ElevatedButton.icon(
                                  onPressed: () => _showBranchOfferDialog(context, ref, req),
                                  icon: const Icon(Icons.send_rounded, size: 14),
                                  label: const Text('Postular Técnico de Tienda'),
                                  style: ElevatedButton.styleFrom(
                                    backgroundColor: AppColors.primary,
                                    foregroundColor: const Color(0xFF001A00),
                                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
                                  ),
                                ),
                              ],
                            ),
                          ],
                        ),
                      );
                    },
                  ),
          ),
        ],
      ),
    );
  }

  void _showBranchOfferDialog(BuildContext context, WidgetRef ref, ServiceRequest req) {
    final priceCtrl = TextEditingController(text: req.estimatedBudget.toStringAsFixed(2));
    final msgCtrl = TextEditingController(
      text: 'Servicio oficial respaldado por $branchName con garantía escrita y técnico especializado.',
    );

    showDialog(
      context: context,
      builder: (ctx) {
        return AlertDialog(
          backgroundColor: AppColors.bgCardElevated,
          title: const Row(
            children: [
              Icon(Icons.storefront_rounded, color: AppColors.primary, size: 22),
              SizedBox(width: 8),
              Text('Propuesta de Sucursal', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
            ],
          ),
          content: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('Ticket: ${req.title}', style: const TextStyle(fontSize: 12, color: AppColors.textMuted)),
              const SizedBox(height: 12),
              JypTextField(
                label: 'Monto Propuesto (S/.)',
                controller: priceCtrl,
                keyboardType: TextInputType.number,
              ),
              const SizedBox(height: 10),
              JypTextField(
                label: 'Mensaje para el cliente',
                controller: msgCtrl,
                maxLines: 2,
              ),
            ],
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(ctx),
              child: const Text('Cancelar'),
            ),
            ElevatedButton(
              style: ElevatedButton.styleFrom(
                backgroundColor: AppColors.primary,
                foregroundColor: const Color(0xFF001A00),
              ),
              onPressed: () {
                final user = ref.read(authProvider).user;
                if (user == null) return;
                final offer = TechnicianOffer(
                  id: 'off_branch_${DateTime.now().millisecondsSinceEpoch}',
                  serviceRequestId: req.id,
                  technicianId: user.id,
                  technicianName: '$branchName (Sucursal)',
                  technicianRating: 0,
                  technicianAvatar: user.avatarUrl,
                  proposedPrice: double.tryParse(priceCtrl.text) ?? req.estimatedBudget,
                  estimatedArrival: '30-45 mins',
                  message: msgCtrl.text,
                  createdAt: DateTime.now(),
                );
                ref.read(serviceRepositoryProvider).submitOffer(offer);
                Navigator.pop(ctx);
                ScaffoldMessenger.of(context).showSnackBar(
                  const SnackBar(content: Text('¡Propuesta de la sucursal enviada al cliente con éxito!')),
                );
              },
              child: const Text('Enviar Oferta'),
            ),
          ],
        );
      },
    );
  }
}
