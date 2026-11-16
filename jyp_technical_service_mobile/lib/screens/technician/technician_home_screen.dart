import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../application/providers.dart';
import '../../core/utils/formatters.dart';
import '../../theme/app_theme.dart';
import '../../widgets/common_widgets.dart';
import 'client_requests_screen.dart';

class TechnicianHomeScreen extends ConsumerStatefulWidget {
  const TechnicianHomeScreen({super.key});

  @override
  ConsumerState<TechnicianHomeScreen> createState() => _TechnicianHomeScreenState();
}

class _TechnicianHomeScreenState extends ConsumerState<TechnicianHomeScreen> {
  int _currentTab = 0;

  @override
  Widget build(BuildContext context) {
    final techState = ref.watch(technicianProvider);
    final techNotifier = ref.read(technicianProvider.notifier);
    final user = ref.watch(authProvider).user;
    final isBranchEmployee = user?.isBranchEmployee ?? false;

    final pages = isBranchEmployee
        ? [
            _TechnicianDashboardTab(
              isBranchEmployee: true,
              onNavigateTab: (idx) => setState(() => _currentTab = idx),
            ),
            const _TechJobsTab(),
            const _TechChatsTab(),
          ]
        : [
            _TechnicianDashboardTab(
              isBranchEmployee: false,
              onNavigateTab: (idx) => setState(() => _currentTab = idx),
            ),
            const ClientRequestsScreen(),
            const _TechJobsTab(),
            const _TechChatsTab(),
          ];

    return Scaffold(
      appBar: AppBar(
        backgroundColor: AppColors.bgDark,
        elevation: 0,
        title: GestureDetector(
          onTap: () => context.push('/technician/profile'),
          child: Row(
            children: [
              CircleAvatar(
                radius: 18,
                backgroundImage: user?.avatarUrl != null ? NetworkImage(user!.avatarUrl!) : null,
                child: user?.avatarUrl == null ? const Icon(Icons.person) : null,
              ),
              const SizedBox(width: 10),
              Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    user?.fullName ?? 'Técnico',
                    style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14),
                  ),
                  Text(
                    isBranchEmployee
                        ? 'Técnico de tienda (sin marketplace)'
                        : techState.isAvailable
                            ? 'Disponible para servicios'
                            : 'Desconectado',
                    style: TextStyle(
                      fontSize: 11,
                      color: techState.isAvailable ? AppColors.primary : AppColors.textMuted,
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
                techState.isAvailable ? 'ONLINE' : 'OFFLINE',
                style: TextStyle(
                  fontSize: 10,
                  fontWeight: FontWeight.bold,
                  color: techState.isAvailable ? AppColors.primary : AppColors.textMuted,
                ),
              ),
              Switch(
                value: techState.isAvailable,
                activeColor: AppColors.primary,
                onChanged: (val) => techNotifier.toggleAvailability(val),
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
          destinations: [
            const NavigationDestination(icon: Icon(Icons.dashboard_rounded), label: 'Panel'),
            if (!isBranchEmployee)
              const NavigationDestination(icon: Icon(Icons.list_alt_rounded), label: 'Solicitudes'),
            const NavigationDestination(icon: Icon(Icons.handyman_rounded), label: 'Trabajos'),
            const NavigationDestination(
              icon: Icon(Icons.chat_bubble_outline_rounded),
              label: 'Mensajes',
            ),
          ],
        ),
      ),
    );
  }
}

class _TechnicianDashboardTab extends ConsumerWidget {
  final bool isBranchEmployee;
  final Function(int) onNavigateTab;

  const _TechnicianDashboardTab({
    required this.isBranchEmployee,
    required this.onNavigateTab,
  });

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final serviceState = ref.watch(serviceRequestProvider);
    final techState = ref.watch(technicianProvider);
    final openRequests = serviceState.requests
        .where((r) => r.status == ServiceStatus.pending || r.status == ServiceStatus.offersReceived)
        .toList();

    final wallet = techState.wallet;
    final stats = techState.stats;

    return Container(
      decoration: const BoxDecoration(gradient: AppColors.gradientDark),
      child: ListView(
        padding: const EdgeInsets.all(20),
        children: [
          if (isBranchEmployee)
            _buildBranchEmployeeCard(context)
          else ...[
            // Reporte de ganancias con datos reales del backend
            Container(
              padding: const EdgeInsets.all(20),
              decoration: BoxDecoration(
                gradient: AppColors.gradientCard,
                borderRadius: BorderRadius.circular(20),
                border: Border.all(color: AppColors.primary.withOpacity(0.4)),
                boxShadow: [
                  BoxShadow(
                    color: AppColors.primary.withOpacity(0.08),
                    blurRadius: 20,
                    offset: const Offset(0, 8),
                  ),
                ],
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const Text(
                        'SEGUIMIENTO DE GANANCIAS & SERVICIOS',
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
                          color: AppColors.primary.withOpacity(0.2),
                          borderRadius: BorderRadius.circular(6),
                        ),
                        child: const Text(
                          'Actualizado en vivo',
                          style: TextStyle(
                            color: AppColors.primary,
                            fontSize: 10,
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),
                  Row(
                    crossAxisAlignment: CrossAxisAlignment.end,
                    children: [
                      Text(
                        Formatters.formatCurrency(wallet?.currentBalance ?? 0),
                        style: const TextStyle(
                          fontFamily: 'Manrope',
                          color: AppColors.primary,
                          fontSize: 32,
                          fontWeight: FontWeight.w900,
                        ),
                      ),
                      const SizedBox(width: 8),
                      const Padding(
                        padding: EdgeInsets.only(bottom: 6),
                        child: Text(
                          'saldo disponible',
                          style: TextStyle(color: AppColors.textSecondary, fontSize: 12),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 16),
                  const Divider(color: AppColors.border),
                  const SizedBox(height: 12),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      _buildReportColumn(
                        'Ganancias totales',
                        Formatters.formatCurrency(wallet?.totalEarnings ?? 0),
                        'servicios completados',
                      ),
                      Container(width: 1, height: 32, color: AppColors.border),
                      _buildReportColumn(
                        'Servicios',
                        '${stats?.completedJobs ?? 0}',
                        'trabajos exitosos',
                      ),
                      Container(width: 1, height: 32, color: AppColors.border),
                      _buildReportColumn(
                        'Calificación',
                        '${(stats?.rating ?? 5).toStringAsFixed(1)}★',
                        '${stats?.reviewsCount ?? 0} reseñas',
                      ),
                    ],
                  ),
                ],
              ),
            ),
            const SizedBox(height: 24),

            // KPIs Row
            Row(
              children: [
                _buildKpiCard(
                  'Calificación',
                  '${(stats?.rating ?? 5).toStringAsFixed(1)}★',
                  '${stats?.reviewsCount ?? 0} reseñas',
                  Icons.star_rounded,
                  AppColors.warning,
                ),
                const SizedBox(width: 12),
                _buildKpiCard(
                  'Servicios',
                  '${stats?.completedJobs ?? 0}',
                  'completados',
                  Icons.task_alt_rounded,
                  AppColors.success,
                ),
                const SizedBox(width: 12),
                _buildKpiCard(
                  'Aceptación',
                  '${(stats?.acceptanceRate ?? 100).toStringAsFixed(0)}%',
                  'de ofertas',
                  Icons.thumb_up_rounded,
                  AppColors.primary,
                ),
              ],
            ),
            const SizedBox(height: 24),
          ],

          // Requests in market (solo técnicos independientes)
          if (!isBranchEmployee) ...[
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                const SectionHeader(title: 'Solicitudes para Postular (inDrive)'),
                TextButton(
                  onPressed: () => onNavigateTab(1),
                  child: const Text('Ver Bolsa Completa'),
                ),
              ],
            ),
            const SizedBox(height: 12),
            if (openRequests.isEmpty)
              const Center(
                child: Padding(
                  padding: EdgeInsets.all(24.0),
                  child: EmptyState(
                    title: 'No hay solicitudes pendientes',
                    subtitle:
                        'Te notificaremos en tiempo real cuando un cliente solicite servicio en tu zona.',
                    icon: Icons.radar_rounded,
                  ),
                ),
              )
            else
              ...openRequests.take(4).map((req) {
                return Container(
                  margin: const EdgeInsets.only(bottom: 14),
                  child: JypCard(
                    padding: const EdgeInsets.all(16),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Container(
                              padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                              decoration: BoxDecoration(
                                color: AppColors.surface1,
                                borderRadius: BorderRadius.circular(6),
                              ),
                              child: Text(
                                req.category,
                                style: const TextStyle(
                                  fontSize: 11,
                                  fontWeight: FontWeight.bold,
                                  color: AppColors.primary,
                                ),
                              ),
                            ),
                            StatusBadge(label: req.status.label, color: AppColors.warning),
                          ],
                        ),
                        const SizedBox(height: 10),
                        Text(
                          req.title,
                          style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16),
                        ),
                        const SizedBox(height: 4),
                        Text(
                          req.description,
                          maxLines: 2,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(color: AppColors.textSecondary, fontSize: 13),
                        ),
                        const SizedBox(height: 12),
                        Row(
                          children: [
                            const Icon(Icons.location_on_outlined,
                                size: 14, color: AppColors.textMuted),
                            const SizedBox(width: 4),
                            Expanded(
                              child: Text(
                                req.clientAddress,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: const TextStyle(fontSize: 12, color: AppColors.textMuted),
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 14),
                        const Divider(color: AppColors.border),
                        const SizedBox(height: 10),
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                const Text(
                                  'Presupuesto cliente:',
                                  style: TextStyle(fontSize: 10, color: AppColors.textMuted),
                                ),
                                Text(
                                  Formatters.formatCurrency(req.estimatedBudget),
                                  style: const TextStyle(
                                    fontFamily: 'Manrope',
                                    fontSize: 18,
                                    fontWeight: FontWeight.bold,
                                    color: AppColors.primary,
                                  ),
                                ),
                              ],
                            ),
                            Row(
                              children: [
                                OutlinedButton(
                                  onPressed: () =>
                                      _showOfferDialog(context, ref, req, isCounter: true),
                                  style: OutlinedButton.styleFrom(
                                    side: const BorderSide(color: AppColors.primary),
                                    foregroundColor: AppColors.primary,
                                    shape: RoundedRectangleBorder(
                                      borderRadius: BorderRadius.circular(8),
                                    ),
                                  ),
                                  child: const Text('Contraoferta'),
                                ),
                                const SizedBox(width: 8),
                                ElevatedButton(
                                  onPressed: () =>
                                      _showOfferDialog(context, ref, req, isCounter: false),
                                  style: ElevatedButton.styleFrom(
                                    backgroundColor: AppColors.primary,
                                    foregroundColor: const Color(0xFF001A00),
                                    shape: RoundedRectangleBorder(
                                      borderRadius: BorderRadius.circular(8),
                                    ),
                                  ),
                                  child: const Text('Aceptar Precio'),
                                ),
                              ],
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),
                );
              }),
            const SizedBox(height: 24),
          ],
        ],
      ),
    );
  }

  /// Tarjeta informativa para técnicos internos de tienda.
  Widget _buildBranchEmployeeCard(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(18),
      decoration: BoxDecoration(
        color: AppColors.surface1,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: AppColors.primary),
      ),
      child: const Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Icon(Icons.storefront_rounded, color: AppColors.primary),
              SizedBox(width: 8),
              Text(
                'Técnico de Tienda',
                style: TextStyle(fontWeight: FontWeight.bold, fontSize: 15),
              ),
            ],
          ),
          SizedBox(height: 8),
          Text(
            'Solo recibes trabajos que tu sucursal te asigna. El marketplace y las ofertas no aplican a tu cuenta. Los pagos los coordina tu tienda.',
            style: TextStyle(color: AppColors.textSecondary, fontSize: 12, height: 1.5),
          ),
          SizedBox(height: 8),
          Text(
            'Recibirás recordatorios 24 h y 45 min antes de cada cita agendada.',
            style: TextStyle(color: AppColors.textMuted, fontSize: 11),
          ),
        ],
      ),
    );
  }

  Widget _buildReportColumn(String title, String amount, String detail) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(title, style: const TextStyle(fontSize: 11, color: AppColors.textMuted)),
        const SizedBox(height: 2),
        Text(
          amount,
          style: const TextStyle(
            fontSize: 14,
            fontWeight: FontWeight.bold,
            color: AppColors.textPrimary,
          ),
        ),
        const SizedBox(height: 1),
        Text(detail, style: const TextStyle(fontSize: 10, color: AppColors.textMuted)),
      ],
    );
  }

  Widget _buildKpiCard(
    String title,
    String value,
    String subtitle,
    IconData icon,
    Color color,
  ) {
    return Expanded(
      child: Container(
        padding: const EdgeInsets.all(12),
        decoration: BoxDecoration(
          color: AppColors.surface1,
          borderRadius: BorderRadius.circular(14),
          border: Border.all(color: AppColors.border),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Icon(icon, color: color, size: 20),
            const SizedBox(height: 8),
            Text(value, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
            const SizedBox(height: 2),
            Text(subtitle, style: const TextStyle(fontSize: 10, color: AppColors.textMuted)),
          ],
        ),
      ),
    );
  }

  void _showOfferDialog(
    BuildContext context,
    WidgetRef ref,
    ServiceRequest req, {
    required bool isCounter,
  }) {
    final priceCtrl = TextEditingController(
      text: isCounter
          ? (req.estimatedBudget + 15).toStringAsFixed(2)
          : req.estimatedBudget.toStringAsFixed(2),
    );
    final msgCtrl = TextEditingController(
      text: isCounter
          ? 'Incluye diagnóstico exhaustivo y garantía escrita de 90 días.'
          : 'Acepto realizar el servicio por el precio indicado. Tengo disponibilidad inmediata.',
    );

    showDialog(
      context: context,
      builder: (ctx) {
        return AlertDialog(
          backgroundColor: AppColors.bgCardElevated,
          title: Text(isCounter ? 'Enviar Contraoferta' : 'Lanzar Propuesta al Cliente'),
          content: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Text(
                'Propuesta para: ${req.title} (${req.clientName})',
                style: const TextStyle(fontSize: 12, color: AppColors.textMuted),
              ),
              const SizedBox(height: 14),
              JypTextField(
                label: 'Precio propuesto (S/.)',
                controller: priceCtrl,
                keyboardType: TextInputType.number,
                readOnly: !isCounter,
              ),
              const SizedBox(height: 10),
              JypTextField(
                label: 'Descripción de lo que harás en el servicio',
                controller: msgCtrl,
                maxLines: 2,
              ),
            ],
          ),
          actions: [
            TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Cancelar')),
            ElevatedButton(
              style: ElevatedButton.styleFrom(
                backgroundColor: AppColors.primary,
                foregroundColor: const Color(0xFF001A00),
              ),
              onPressed: () {
                final user = ref.read(authProvider).user;
                if (user == null) return;
                final offer = TechnicianOffer(
                  id: 'off_${DateTime.now().millisecondsSinceEpoch}',
                  serviceRequestId: req.id,
                  technicianId: user.id,
                  technicianName: user.fullName,
                  technicianRating: 0,
                  technicianAvatar: user.avatarUrl,
                  proposedPrice: double.tryParse(priceCtrl.text) ?? req.estimatedBudget,
                  estimatedArrival: '25-35 mins',
                  message: msgCtrl.text,
                  isCounterOffer: isCounter,
                  createdAt: DateTime.now(),
                );
                ref.read(serviceRepositoryProvider).submitOffer(offer);
                Navigator.pop(ctx);
                ScaffoldMessenger.of(context).showSnackBar(
                  const SnackBar(
                    content: Text('¡Propuesta enviada al cliente con éxito!'),
                    backgroundColor: AppColors.primary,
                  ),
                );
              },
              child: const Text('Enviar Propuesta'),
            ),
          ],
        );
      },
    );
  }
}

class _TechJobsTab extends ConsumerWidget {
  const _TechJobsTab();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final appointmentState = ref.watch(appointmentProvider);
    final appointments = appointmentState.appointments;

    return Scaffold(
      appBar: const JypAppBar(
        title: 'Mis Trabajos Asignados',
        showBack: false,
      ),
      body: Container(
        decoration: const BoxDecoration(gradient: AppColors.gradientDark),
        child: appointments.isEmpty
            ? const Center(
                child: EmptyState(
                  title: 'Sin trabajos activos',
                  subtitle:
                      'Cuando se te asigne un servicio, la cita con fecha y franja horaria aparecerá aquí.',
                  icon: Icons.assignment_turned_in_outlined,
                ),
              )
            : ListView.separated(
                padding: const EdgeInsets.all(16),
                itemCount: appointments.length,
                separatorBuilder: (_, __) => const SizedBox(height: 12),
                itemBuilder: (context, i) {
                  final apt = appointments[i];
                  return JypCard(
                    onTap: () => context.push('/technician/appointment/${apt.id}'),
                    padding: const EdgeInsets.all(16),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Text(
                              'Cita #${apt.id.toUpperCase()}',
                              style: const TextStyle(
                                fontWeight: FontWeight.bold,
                                fontSize: 13,
                              ),
                            ),
                            StatusBadge(label: apt.status.label, color: AppColors.primary),
                          ],
                        ),
                        const SizedBox(height: 8),
                        Text(
                          apt.serviceTitle,
                          style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 15),
                        ),
                        const SizedBox(height: 4),
                        Text(
                          'Cliente: ${apt.clientName} (${apt.clientPhone})',
                          style: const TextStyle(fontSize: 12, color: AppColors.textSecondary),
                        ),
                        const SizedBox(height: 4),
                        Text(
                          'Dirección: ${apt.clientAddress}',
                          style: const TextStyle(fontSize: 12, color: AppColors.textMuted),
                        ),
                        const SizedBox(height: 8),
                        Row(
                          children: [
                            const Icon(
                              Icons.event_available_rounded,
                              size: 14,
                              color: AppColors.primary,
                            ),
                            const SizedBox(width: 4),
                            Text(
                              '${Formatters.formatDate(apt.scheduledDate)} entre ${apt.timeSlot}',
                              style: const TextStyle(
                                fontSize: 12,
                                color: AppColors.primary,
                                fontWeight: FontWeight.w600,
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 12),
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Text(
                              Formatters.formatCurrency(apt.agreedPrice),
                              style: const TextStyle(
                                fontFamily: 'Manrope',
                                fontWeight: FontWeight.w800,
                                fontSize: 16,
                                color: AppColors.primary,
                              ),
                            ),
                            const Row(
                              children: [
                                Text(
                                  'Ver Cita',
                                  style: TextStyle(
                                    fontSize: 12,
                                    fontWeight: FontWeight.bold,
                                    color: AppColors.primary,
                                  ),
                                ),
                                SizedBox(width: 4),
                                Icon(
                                  Icons.arrow_forward_ios_rounded,
                                  size: 12,
                                  color: AppColors.primary,
                                ),
                              ],
                            ),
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
}

class _TechChatsTab extends ConsumerWidget {
  const _TechChatsTab();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final chatState = ref.watch(chatProvider);
    final convs = chatState.conversations;

    return Scaffold(
      appBar: const JypAppBar(
        title: 'Mensajes con Clientes',
        showBack: false,
      ),
      body: Container(
        decoration: const BoxDecoration(gradient: AppColors.gradientDark),
        child: convs.isEmpty
            ? const Center(
                child: EmptyState(
                  title: 'Sin mensajes activos',
                  subtitle: 'El chat se desbloquea únicamente cuando un cliente acepta tu propuesta.',
                  icon: Icons.chat_bubble_outline_rounded,
                ),
              )
            : ListView.separated(
                padding: const EdgeInsets.all(16),
                itemCount: convs.length,
                separatorBuilder: (_, __) => const SizedBox(height: 10),
                itemBuilder: (context, i) {
                  final conv = convs[i];
                  return JypCard(
                    onTap: () => context.push('/technician/chat/${conv.id}'),
                    padding: const EdgeInsets.all(14),
                    child: Row(
                      children: [
                        CircleAvatar(
                          radius: 24,
                          backgroundImage: conv.otherUserAvatar != null
                              ? NetworkImage(conv.otherUserAvatar!)
                              : null,
                          child: conv.otherUserAvatar == null ? const Icon(Icons.person) : null,
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                conv.otherUserName,
                                style: const TextStyle(
                                  fontWeight: FontWeight.bold,
                                  fontSize: 14,
                                ),
                              ),
                              const SizedBox(height: 3),
                              Text(
                                conv.lastMessage,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: const TextStyle(
                                  fontSize: 12,
                                  color: AppColors.textMuted,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  );
                },
              ),
      ),
    );
  }
}
