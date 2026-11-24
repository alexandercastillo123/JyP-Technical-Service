import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:jyp_technical_service/screens/client/branch_list_screen.dart';
import 'package:jyp_technical_service/screens/client/order_history_screen.dart';
import 'package:jyp_technical_service/screens/client/profile_screen.dart';
import '../../application/providers.dart';
import '../../theme/app_theme.dart';
import '../../widgets/common_widgets.dart';

class ClientHomeScreen extends StatefulWidget {
  const ClientHomeScreen({super.key});
  @override
  State<ClientHomeScreen> createState() => _ClientHomeScreenState();
}

class _ClientHomeScreenState extends State<ClientHomeScreen> {
  int _currentIndex = 0;

  final List<Widget> _pages = [
    const _ClientDashboard(),
    const BranchListScreen(),
    const OrderHistoryScreen(),
    const ProfileScreen(),
  ];

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: IndexedStack(
        index: _currentIndex,
        children: _pages,
      ),
      bottomNavigationBar: Container(
        decoration: BoxDecoration(
          color: AppColors.bgCard,
          border: Border(top: BorderSide(color: AppColors.border)),
        ),
        child: NavigationBar(
          selectedIndex: _currentIndex,
          onDestinationSelected: (i) => setState(() => _currentIndex = i),
          destinations: const [
            NavigationDestination(
              icon: Icon(Icons.home_outlined),
              selectedIcon: Icon(Icons.home_rounded),
              label: 'Inicio',
            ),
            NavigationDestination(
              icon: Icon(Icons.store_outlined),
              selectedIcon: Icon(Icons.store_rounded),
              label: 'Tiendas',
            ),
            NavigationDestination(
              icon: Icon(Icons.assignment_outlined),
              selectedIcon: Icon(Icons.assignment_rounded),
              label: 'Pedidos y Servicios',
            ),
            NavigationDestination(
              icon: Icon(Icons.person_outlined),
              selectedIcon: Icon(Icons.person_rounded),
              label: 'Perfil',
            ),
          ],
        ),
      ),
    );
  }
}

class _ClientDashboard extends ConsumerWidget {
  const _ClientDashboard();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final storeState = ref.watch(storeProvider);
    return Scaffold(
      backgroundColor: AppColors.bgDark,
      body: CustomScrollView(
        slivers: [
          SliverAppBar(
            floating: true,
            backgroundColor: AppColors.bgDark,
            expandedHeight: 120,
            flexibleSpace: FlexibleSpaceBar(
              background: Container(
                decoration:
                    const BoxDecoration(gradient: AppColors.gradientDark),
                padding: const EdgeInsets.fromLTRB(24, 60, 24, 16),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  crossAxisAlignment: CrossAxisAlignment.end,
                  children: [
                    Column(
                      mainAxisAlignment: MainAxisAlignment.end,
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text('Hola, Alex!',
                            style: Theme.of(context).textTheme.bodyMedium),
                        Text('Buenas tardes',
                            style: Theme.of(context).textTheme.headlineMedium),
                      ],
                    ),
                    GestureDetector(
                      onTap: () => context.push('/client/profile'),
                      child: Stack(
                        children: [
                          const JypAvatar(initials: 'AP', size: 44),
                          Positioned(
                            right: 0,
                            bottom: 0,
                            child: Container(
                              width: 14,
                              height: 14,
                              decoration: BoxDecoration(
                                color: AppColors.success,
                                shape: BoxShape.circle,
                                border:
                                    Border.all(color: AppColors.bgDark, width: 2),
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
            ),
            actions: [
              IconButton(
                icon: const Icon(Icons.notifications_outlined, color: Colors.white),
                onPressed: () => context.push('/client/notifications'),
              ),
              const SizedBox(width: 8),
            ],
          ),
          SliverPadding(
            padding: const EdgeInsets.all(20),
            sliver: SliverList(
              delegate: SliverChildListDelegate([
                // Search bar
                Container(
                  padding:
                      const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
                  decoration: BoxDecoration(
                    color: AppColors.surface1,
                    borderRadius: BorderRadius.circular(16),
                    border: Border.all(color: AppColors.border),
                  ),
                  child: Row(
                    children: [
                      const Icon(Icons.search_rounded,
                          color: AppColors.textMuted),
                      const SizedBox(width: 12),
                      Text('Buscar servicios o tiendas...',
                          style: Theme.of(context).textTheme.bodyMedium),
                    ],
                  ),
                ),
                const SizedBox(height: 24),

                // ━━ Banner de solicitud activa (inDrive style) ━━━━━━━━━
                _ActiveSearchBanner(ref: ref),

                // Quick actions
                const SectionHeader(title: 'Acciones rapidas'),
                const SizedBox(height: 16),
                Row(
                  children: [
                    Expanded(
                        child: _QuickActionCard(
                      icon: Icons.build_rounded,
                      label: 'Solicitar\nServicio IT',
                      color: AppColors.technicianColor,
                      onTap: () => context.push('/client/service-request'),
                    )),
                    const SizedBox(width: 12),
                    Expanded(
                        child: _QuickActionCard(
                      icon: Icons.flash_on_rounded,
                      label: 'Servicio\nRapido',
                      color: AppColors.warning,
                      onTap: () => context.push('/client/quick-service'),
                    )),
                    const SizedBox(width: 12),
                    Expanded(
                        child: _QuickActionCard(
                      icon: Icons.store_rounded,
                      label: 'Ver\nTiendas',
                      color: AppColors.branchColor,
                      onTap: () => context.push('/client/branches'),
                    )),
                    const SizedBox(width: 12),
                    Expanded(
                        child: _QuickActionCard(
                      icon: Icons.chat_rounded,
                      label: 'Mis\nChats',
                      color: AppColors.clientColor,
                      onTap: () => context.push('/client/chat/1'),
                    )),
                  ],
                ),
                const SizedBox(height: 28),
                // Active service card (solo se muestra si hay una solicitud real en curso)
                const _ActiveServiceSection(),
                const SizedBox(height: 28),
                // IT Services available
                SectionHeader(
                  title: 'Servicios IT disponibles',
                  actionLabel: 'Ver todos',
                  onAction: () => context.push('/services'),
                ),
                const SizedBox(height: 16),
                SizedBox(
                  height: 120,
                  child: ListView.separated(
                    scrollDirection: Axis.horizontal,
                    itemCount: 5,
                    separatorBuilder: (_, __) => const SizedBox(width: 12),
                    itemBuilder: (context, i) {
                      final services = [
                        'Redes',
                        'Hardware',
                        'Software',
                        'CCTV',
                        'Electricidad'
                      ];
                      final icons = [
                        Icons.wifi_rounded,
                        Icons.memory_rounded,
                        Icons.code_rounded,
                        Icons.videocam_rounded,
                        Icons.electrical_services_rounded
                      ];
                      return _ServiceChip(label: services[i], icon: icons[i]);
                    },
                  ),
                ),
                const SizedBox(height: 28),
                // Sucursales reales del backend
                SectionHeader(
                  title: 'Sucursales cercanas',
                  actionLabel: 'Ver todas',
                  onAction: () => context.push('/client/branches'),
                ),
                const SizedBox(height: 16),
                if (storeState.branches.isEmpty)
                  const Padding(
                    padding: EdgeInsets.symmetric(vertical: 12),
                    child: Text('No hay sucursales disponibles.'),
                  )
                else
                  ...storeState.branches.take(3).map(
                        (branch) => Padding(
                          padding: const EdgeInsets.only(bottom: 12),
                          child: _BranchCard(
                            name: branch.name,
                            detail: '${branch.district} · ${branch.address}',
                            rating: branch.rating,
                            onTap: () => context.push(
                                '/client/branches/${branch.id}/catalog'),
                          ),
                        ),
                      ),
                const SizedBox(height: 100),
              ]),
            ),
          ),
        ],
      ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: () => context.push('/client/service-request'),
        icon: const Icon(Icons.add_rounded),
        label: const Text('Nuevo servicio',
            style:
                TextStyle(fontFamily: 'Manrope', fontWeight: FontWeight.w700)),
      ),
    );
  }
}

// ─── Banner de solicitud activa estilo inDrive ─────────────────────────────
class _ActiveSearchBanner extends StatelessWidget {
  final WidgetRef ref;
  const _ActiveSearchBanner({required this.ref});

  @override
  Widget build(BuildContext context) {
    final serviceState = ref.watch(serviceRequestProvider);
    final currentUserId = ref.read(authProvider).user?.id ?? '';

    // Buscar solicitudes activas del cliente actual (pending o offersReceived)
    final activeSearch = serviceState.requests.where((r) {
      return r.clientId == currentUserId &&
          (r.status == ServiceStatus.pending ||
              r.status == ServiceStatus.offersReceived);
    }).toList();

    if (activeSearch.isEmpty) return const SizedBox.shrink();

    final req = activeSearch.first;
    final hasOffers = req.offers.isNotEmpty;
    final offersCount = req.offers.length;

    return Container(
      margin: const EdgeInsets.only(bottom: 20),
      child: Material(
        color: Colors.transparent,
        child: InkWell(
          onTap: () => context.push('/client/searching-technician/${req.id}'),
          borderRadius: BorderRadius.circular(18),
          child: Container(
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              gradient: LinearGradient(
                colors: hasOffers
                    ? [
                        AppColors.primary.withOpacity(0.25),
                        AppColors.primary.withOpacity(0.10),
                      ]
                    : [
                        AppColors.warning.withOpacity(0.20),
                        AppColors.warning.withOpacity(0.08),
                      ],
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
              ),
              borderRadius: BorderRadius.circular(18),
              border: Border.all(
                color: hasOffers
                    ? AppColors.primary.withOpacity(0.5)
                    : AppColors.warning.withOpacity(0.4),
                width: 1.5,
              ),
            ),
            child: Row(
              children: [
                // Icono animado
                Container(
                  width: 48,
                  height: 48,
                  decoration: BoxDecoration(
                    color: (hasOffers ? AppColors.primary : AppColors.warning)
                        .withOpacity(0.15),
                    borderRadius: BorderRadius.circular(14),
                  ),
                  child: Icon(
                    hasOffers
                        ? Icons.assignment_ind_rounded
                        : Icons.radar_rounded,
                    color:
                        hasOffers ? AppColors.primary : AppColors.warning,
                    size: 26,
                  ),
                )
                    .animate(onPlay: (c) => c.repeat(reverse: true))
                    .scale(
                      begin: const Offset(1, 1),
                      end: const Offset(1.05, 1.05),
                      duration: 1200.ms,
                    ),
                const SizedBox(width: 14),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        hasOffers
                            ? '$offersCount propuesta${offersCount > 1 ? 's' : ''} recibida${offersCount > 1 ? 's' : ''}'
                            : 'Buscando técnicos...',
                        style: TextStyle(
                          fontFamily: 'Manrope',
                          fontWeight: FontWeight.w800,
                          fontSize: 14,
                          color: hasOffers
                              ? AppColors.primary
                              : AppColors.warning,
                        ),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        req.title,
                        style: const TextStyle(
                          fontSize: 12,
                          color: AppColors.textSecondary,
                        ),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                      ),
                    ],
                  ),
                ),
                const SizedBox(width: 8),
                Container(
                  padding:
                      const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                  decoration: BoxDecoration(
                    color: hasOffers
                        ? AppColors.primary
                        : AppColors.warning.withOpacity(0.2),
                    borderRadius: BorderRadius.circular(10),
                    border: Border.all(
                      color: hasOffers
                          ? Colors.transparent
                          : AppColors.warning.withOpacity(0.5),
                    ),
                  ),
                  child: Text(
                    hasOffers ? 'Ver propuestas' : 'Ver estado',
                    style: TextStyle(
                      fontSize: 11,
                      fontWeight: FontWeight.w700,
                      color: hasOffers
                          ? const Color(0xFF001A00)
                          : AppColors.warning,
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    ).animate().fadeIn(duration: 400.ms).slideY(begin: -0.1);
  }
}

class _QuickActionCard extends StatelessWidget {
  final IconData icon;
  final String label;
  final Color color;
  final VoidCallback onTap;

  const _QuickActionCard(
      {required this.icon,
      required this.label,
      required this.color,
      required this.onTap});

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.all(12),
        decoration: BoxDecoration(
          color: color.withOpacity(0.1),
          borderRadius: BorderRadius.circular(16),
          border: Border.all(color: color.withOpacity(0.2)),
        ),
        child: Column(children: [
          Icon(icon, color: color, size: 24),
          const SizedBox(height: 6),
          Text(label,
              style: TextStyle(
                  fontFamily: 'Manrope',
                  fontSize: 10,
                  fontWeight: FontWeight.w600,
                  color: color,
                  height: 1.2),
              textAlign: TextAlign.center),
        ]),
      ),
    );
  }
}

/// Sección "Servicio activo": solo se renderiza si el cliente tiene una
/// solicitud real en curso (con datos del backend, no mock).
class _ActiveServiceSection extends ConsumerWidget {
  const _ActiveServiceSection();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final state = ref.watch(serviceRequestProvider);
    final hasActive = state.requests.any(
      (r) =>
          r.status != ServiceStatus.cancelled &&
          r.status != ServiceStatus.completed,
    );
    if (!hasActive) return const SizedBox.shrink();
    return const Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        SectionHeader(title: 'Servicio activo'),
        SizedBox(height: 16),
        _ActiveServiceCard(),
        SizedBox(height: 28),
      ],
    );
  }
}

class _ActiveServiceCard extends ConsumerWidget {
  const _ActiveServiceCard();

  String _statusLabel(ServiceStatus s) {
    switch (s) {
      case ServiceStatus.pending:
        return 'Buscando técnicos';
      case ServiceStatus.offersReceived:
        return 'Propuestas recibidas';
      case ServiceStatus.assigned:
        return 'Técnico asignado';
      case ServiceStatus.onTheWay:
        return 'En camino';
      case ServiceStatus.inDiagnosis:
        return 'En diagnóstico';
      case ServiceStatus.inProgress:
        return 'En progreso';
      case ServiceStatus.confirmed:
        return 'Por confirmar';
      case ServiceStatus.completed:
        return 'Completado';
      case ServiceStatus.cancelled:
        return 'Cancelado';
    }
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final state = ref.watch(serviceRequestProvider);
    final active = state.requests
        .where(
          (r) =>
              r.status != ServiceStatus.cancelled &&
              r.status != ServiceStatus.completed,
        )
        .toList()
      ..sort((a, b) => b.createdAt.compareTo(a.createdAt));
    if (active.isEmpty) return const SizedBox.shrink();
    final req = active.first;
    final hasOffers = req.offers.isNotEmpty;
    final assigned = req.status == ServiceStatus.assigned ||
        req.status == ServiceStatus.onTheWay ||
        req.status == ServiceStatus.inDiagnosis ||
        req.status == ServiceStatus.inProgress;

    return JypCard(
      onTap: () {
        if (assigned) {
          context.push('/client/appointment/${req.id}');
        } else {
          context.push('/client/searching-technician/${req.id}');
        }
      },
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Expanded(
                child: Text(
                  req.title,
                  style: Theme.of(context).textTheme.titleLarge,
                  overflow: TextOverflow.ellipsis,
                ),
              ),
              const SizedBox(width: 8),
              StatusBadge(
                label: _statusLabel(req.status),
                color: (hasOffers || assigned) ? AppColors.primary : AppColors.warning,
                icon: assigned
                    ? Icons.check_circle_rounded
                    : hasOffers
                        ? Icons.mail_outline_rounded
                        : Icons.radar_rounded,
              ),
            ],
          ),
          const SizedBox(height: 12),
          Row(
            children: [
              if (req.assignedTechnicianAvatar != null)
                CircleAvatar(
                  radius: 18,
                  backgroundImage: NetworkImage(req.assignedTechnicianAvatar!),
                )
              else
                const JypAvatar(initials: 'J&P', size: 36),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      assigned
                          ? (req.assignedTechnicianName ?? 'Técnico asignado')
                          : hasOffers
                              ? '${req.offers.length} propuesta(s) recibida(s)'
                              : 'Buscando técnicos cercanos...',
                      style: Theme.of(context).textTheme.titleMedium,
                      overflow: TextOverflow.ellipsis,
                    ),
                    const SizedBox(height: 2),
                    Text(
                      hasOffers && !assigned
                          ? 'Toca para revisar las propuestas'
                          : 'Toca para ver el detalle',
                      style: const TextStyle(
                        fontSize: 12,
                        color: AppColors.textMuted,
                      ),
                    ),
                  ],
                ),
              ),
              Text(
                'S/. ${(req.agreedPrice ?? req.estimatedBudget).toStringAsFixed(2)}',
                style: const TextStyle(
                  fontFamily: 'Manrope',
                  color: AppColors.primary,
                  fontWeight: FontWeight.w700,
                  fontSize: 16,
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class _ServiceChip extends StatelessWidget {
  final String label;
  final IconData icon;
  const _ServiceChip({required this.label, required this.icon});

  @override
  Widget build(BuildContext context) {
    return Container(
      width: 90,
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: AppColors.surface1,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: AppColors.borderCard),
      ),
      child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
        Container(
            width: 40,
            height: 40,
            decoration: BoxDecoration(
                color: AppColors.primarySurface,
                borderRadius: BorderRadius.circular(12)),
            child: Icon(icon, color: AppColors.primary, size: 20)),
        const SizedBox(height: 8),
        Text(label,
            style: Theme.of(context).textTheme.labelSmall,
            textAlign: TextAlign.center),
      ]),
    );
  }
}

class _BranchCard extends StatelessWidget {
  final String name;
  final String detail;
  final double rating;
  final VoidCallback onTap;
  const _BranchCard(
      {required this.name,
      required this.detail,
      required this.rating,
      required this.onTap});

  @override
  Widget build(BuildContext context) {
    return JypCard(
        onTap: onTap,
        child: Row(children: [
          Container(
              width: 52,
              height: 52,
              decoration: BoxDecoration(
                  color: AppColors.branchColor.withOpacity(0.12),
                  borderRadius: BorderRadius.circular(14)),
              child: const Icon(Icons.store_rounded,
                  color: AppColors.branchColor, size: 26)),
          const SizedBox(width: 16),
          Expanded(
              child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                Text(name, style: Theme.of(context).textTheme.titleMedium),
                const SizedBox(height: 4),
                Row(children: [
                  RatingStars(rating: rating, size: 12),
                  const SizedBox(width: 6),
                  Text('$rating', style: Theme.of(context).textTheme.bodySmall),
                  const SizedBox(width: 12),
                  const Icon(Icons.location_on_outlined,
                      size: 12, color: AppColors.textMuted),
                  const SizedBox(width: 4),
                  Flexible(
                    child: Text(detail,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: Theme.of(context).textTheme.bodySmall),
                  ),
                ]),
              ])),
          const Icon(Icons.arrow_forward_ios_rounded,
              size: 14, color: AppColors.textMuted),
        ]));
  }
}
