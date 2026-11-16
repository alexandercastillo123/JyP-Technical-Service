import 'package:flutter/material.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../application/providers.dart';
import '../../core/utils/formatters.dart';
import '../../theme/app_theme.dart';
import '../../widgets/common_widgets.dart';

/// Pantalla de espera mientras el sistema busca técnicos y recibe ofertas.
/// Reacciona al estado de [serviceRequestProvider] — cuando llegan ofertas
/// (status == offersReceived) las muestra en tiempo real sin simulación.
class SearchingTechnicianScreen extends ConsumerStatefulWidget {
  final String serviceId;

  const SearchingTechnicianScreen({
    super.key,
    required this.serviceId,
  });

  @override
  ConsumerState<SearchingTechnicianScreen> createState() =>
      _SearchingTechnicianScreenState();
}

class _SearchingTechnicianScreenState
    extends ConsumerState<SearchingTechnicianScreen> {
  bool _isCancelling = false;

  @override
  void initState() {
    super.initState();
    // Cargar el detalle de la solicitud con sus ofertas (el listado del
    // cliente no trae ofertas incluidas, solo el detalle por id).
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted) return;
      ref.read(serviceRequestProvider.notifier).loadRequestById(widget.serviceId);
    });
  }

  @override
  Widget build(BuildContext context) {
    final serviceState = ref.watch(serviceRequestProvider);
    final request = serviceState.requests.firstWhere(
      (r) => r.id == widget.serviceId,
      orElse: () => serviceState.requests.isNotEmpty
          ? serviceState.requests.first
          : ServiceRequest(
              id: widget.serviceId,
              clientId: '',
              clientName: 'Mi Perfil',
              clientPhone: '',
              clientAddress: 'Ubicación actual',
              title: 'Solicitud en Proceso',
              category: 'IT',
              description: '',
              urgency: UrgencyLevel.medium,
              estimatedBudget: 0,
              createdAt: DateTime.now(),
            ),
    );

    final hasOffers = request.offers.isNotEmpty;
    final isAssigned = request.status == ServiceStatus.assigned;

    return Scaffold(
      body: Container(
        decoration: const BoxDecoration(gradient: AppColors.gradientDark),
        child: SafeArea(
          child: Column(
            children: [
              // Top bar con opciones: volver al inicio o cancelar
              Padding(
                padding:
                    const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    const Text(
                      'J&P',
                      style: TextStyle(
                        color: AppColors.primary,
                        fontWeight: FontWeight.w900,
                        fontSize: 18,
                        letterSpacing: 1,
                      ),
                    ),
                    if (!isAssigned)
                      Row(
                        children: [
                          // Botón: mantener solicitud activa y volver al inicio
                          TextButton.icon(
                            onPressed: () => _goHomeKeepingRequest(context),
                            icon: const Icon(
                              Icons.home_outlined,
                              size: 16,
                              color: AppColors.primary,
                            ),
                            label: const Text(
                              'Ir al Inicio',
                              style: TextStyle(
                                color: AppColors.primary,
                                fontSize: 13,
                                fontWeight: FontWeight.w600,
                              ),
                            ),
                          ),
                          Container(
                            width: 1,
                            height: 16,
                            color: AppColors.border,
                            margin: const EdgeInsets.symmetric(horizontal: 4),
                          ),
                          // Botón: cancelar búsqueda
                          TextButton.icon(
                            onPressed:
                                _isCancelling ? null : () => _confirmCancel(context),
                            icon: const Icon(
                              Icons.close,
                              size: 15,
                              color: AppColors.error,
                            ),
                            label: const Text(
                              'Cancelar',
                              style: TextStyle(
                                color: AppColors.error,
                                fontSize: 13,
                              ),
                            ),
                          ),
                        ],
                      ),
                  ],
                ),
              ),

              const Spacer(),

              // ── Radar animado ──────────────────────────────────
              Center(
                child: Stack(
                  alignment: Alignment.center,
                  children: [
                    Container(
                      width: 220,
                      height: 220,
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        border: Border.all(
                            color: AppColors.primary.withOpacity(0.15), width: 2),
                      ),
                    )
                        .animate(
                            onPlay: (c) => c.repeat(reverse: true))
                        .scale(
                            begin: const Offset(1, 1),
                            end: const Offset(1.3, 1.3),
                            duration: 2000.ms),
                    Container(
                      width: 150,
                      height: 150,
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        color: AppColors.primary.withOpacity(0.08),
                        border: Border.all(
                            color: AppColors.primary.withOpacity(0.3),
                            width: 1.5),
                      ),
                    )
                        .animate(
                            onPlay: (c) => c.repeat(reverse: true))
                        .scale(
                            begin: const Offset(1, 1),
                            end: const Offset(1.15, 1.15),
                            duration: 1500.ms),
                    Container(
                      width: 80,
                      height: 80,
                      decoration: BoxDecoration(
                        gradient: AppColors.gradientPrimary,
                        shape: BoxShape.circle,
                        boxShadow: [
                          BoxShadow(
                            color: AppColors.primary.withOpacity(0.4),
                            blurRadius: 30,
                            offset: const Offset(0, 4),
                          ),
                        ],
                      ),
                      child: Icon(
                        isAssigned
                            ? Icons.check_circle_rounded
                            : Icons.radar_rounded,
                        color: const Color(0xFF001A00),
                        size: 40,
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 36),

              // ── Título de estado ───────────────────────────────
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: 24),
                child: Column(
                  children: [
                    Text(
                      isAssigned
                          ? '¡Técnico Asignado!'
                          : hasOffers
                              ? '${request.offers.length} Oferta(s) Recibida(s)'
                              : 'Buscando Técnicos Cercanos',
                      style: Theme.of(context)
                          .textTheme
                          .headlineMedium
                          ?.copyWith(fontWeight: FontWeight.bold),
                      textAlign: TextAlign.center,
                    ),
                    const SizedBox(height: 10),
                    Text(
                      isAssigned
                          ? '${request.assignedTechnicianName} ha sido asignado a tu solicitud.'
                          : hasOffers
                              ? 'Revisa las propuestas y elige al técnico ideal.'
                              : 'Notificando a técnicos calificados en tu zona en tiempo real...',
                      style: Theme.of(context)
                          .textTheme
                          .bodyMedium
                          ?.copyWith(color: AppColors.textSecondary),
                      textAlign: TextAlign.center,
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 24),

              // ── Lista de ofertas ───────────────────────────────
              if (hasOffers && !isAssigned)
                Flexible(
                  child: ListView.builder(
                    padding: const EdgeInsets.symmetric(horizontal: 20),
                    shrinkWrap: true,
                    itemCount: request.offers.length,
                    itemBuilder: (context, i) {
                      final offer = request.offers[i];
                      return _OfferCard(
                        offer: offer,
                        priceMin: request.priceMin,
                        priceMax: request.priceMax,
                        onAccept: () => _acceptOffer(offer),
                        onShowDetail: () =>
                            _showOfferDetailSheet(context, offer, request),
                      )
                          .animate()
                          .fadeIn(duration: 400.ms, delay: (i * 80).ms)
                          .slideY(begin: 0.2, end: 0);
                    },
                  ),
                ),

              // ── Card técnico asignado ──────────────────────────
              if (isAssigned) ...[
                Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 20),
                  child: JypCard(
                    padding: const EdgeInsets.all(16),
                    child: Row(
                      children: [
                        CircleAvatar(
                          radius: 26,
                          backgroundImage:
                              request.assignedTechnicianAvatar != null
                                  ? NetworkImage(
                                      request.assignedTechnicianAvatar!)
                                  : null,
                          child: request.assignedTechnicianAvatar == null
                              ? const Icon(Icons.person)
                              : null,
                        ),
                        const SizedBox(width: 14),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                request.assignedTechnicianName ?? 'Técnico',
                                style: const TextStyle(
                                    fontWeight: FontWeight.bold, fontSize: 16),
                              ),
                              const SizedBox(height: 2),
                              Text(
                                request.assignedTechnicianPhone ?? '',
                                style: const TextStyle(
                                    color: AppColors.textMuted, fontSize: 12),
                              ),
                            ],
                          ),
                        ),
                        if (request.agreedPrice != null)
                          Container(
                            padding: const EdgeInsets.symmetric(
                                horizontal: 10, vertical: 6),
                            decoration: BoxDecoration(
                              color: AppColors.primarySurface,
                              borderRadius: BorderRadius.circular(8),
                              border: Border.all(color: AppColors.primary),
                            ),
                            child: Text(
                              Formatters.formatCurrency(request.agreedPrice!),
                              style: const TextStyle(
                                  color: AppColors.primary,
                                  fontWeight: FontWeight.bold,
                                  fontSize: 13),
                            ),
                          ),
                      ],
                    ),
                  ).animate().fadeIn(duration: 500.ms).slideY(begin: 0.2),
                ),
              ],

              const Spacer(),

              // ── Botones de acción ──────────────────────────────
              Padding(
                padding:
                    const EdgeInsets.symmetric(horizontal: 20, vertical: 16),
                child: Column(
                  children: [
                    if (isAssigned) ...[
                      JypButton(
                        label: 'Ver Detalle del Servicio',
                        icon: Icons.assignment_turned_in_rounded,
                        onPressed: () =>
                            context.push('/client/appointment/${request.id}'),
                      ),
                      const SizedBox(height: 10),
                      if (request.chatEnabled)
                        JypButton(
                          label: 'Abrir Chat con el Técnico',
                          outlined: true,
                          icon: Icons.chat_bubble_outline_rounded,
                          onPressed: () =>
                              context.push('/client/chat/${request.id}'),
                        ),
                    ] else if (!hasOffers) ...[
                      // Botón principal: volver al inicio manteniendo solicitud
                      JypButton(
                        label: 'Mantener Solicitud y Ver Propuestas Después',
                        icon: Icons.home_outlined,
                        onPressed: () => _goHomeKeepingRequest(context),
                      ),
                      const SizedBox(height: 10),
                      // Botón secundario: cancelar
                      JypButton(
                        label: 'Cancelar Búsqueda',
                        outlined: true,
                        onPressed:
                            _isCancelling ? null : () => _confirmCancel(context),
                      ),
                    ] else if (hasOffers) ...[
                      // Cuando hay propuestas: botón secundario para ir al inicio
                      const SizedBox(height: 4),
                      TextButton.icon(
                        onPressed: () => _goHomeKeepingRequest(context),
                        icon: const Icon(Icons.home_outlined, size: 15),
                        label: const Text('Volver al Inicio (solicitud sigue activa)'),
                        style: TextButton.styleFrom(
                          foregroundColor: AppColors.textSecondary,
                          textStyle: const TextStyle(fontSize: 12),
                        ),
                      ),
                    ],
                    const SizedBox(height: 8),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Future<void> _acceptOffer(TechnicianOffer offer) async {
    await ref
        .read(serviceRequestProvider.notifier)
        .acceptOffer(widget.serviceId, offer.id);
  }

  /// Navega de vuelta al inicio del cliente SIN cancelar la solicitud.
  /// La solicitud continúa activa en segundo plano; el cliente puede volver
  /// a esta pantalla desde el home cuando lleguen nuevas propuestas.
  void _goHomeKeepingRequest(BuildContext context) {
    context.go('/client');
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(
        content: Row(
          children: [
            Icon(Icons.info_outline, color: Colors.white, size: 18),
            SizedBox(width: 8),
            Expanded(
              child: Text(
                'Tu solicitud sigue activa. Te avisaremos cuando lleguen propuestas.',
                style: TextStyle(fontSize: 12),
              ),
            ),
          ],
        ),
        duration: Duration(seconds: 4),
        behavior: SnackBarBehavior.floating,
      ),
    );
  }

  void _showOfferDetailSheet(
      BuildContext context, TechnicianOffer offer, ServiceRequest request) {
    final diff = offer.proposedPrice - request.estimatedBudget;
    final isOutOfRange = request.priceMin != null && request.priceMax != null
        ? (offer.proposedPrice < request.priceMin! ||
            offer.proposedPrice > request.priceMax!)
        : false;

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: AppColors.bgDark,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (ctx) {
        return DraggableScrollableSheet(
          initialChildSize: 0.75,
          minChildSize: 0.5,
          maxChildSize: 0.95,
          expand: false,
          builder: (ctx, scrollController) {
            return Container(
              padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 16),
              child: ListView(
                controller: scrollController,
                children: [
                  Center(
                    child: Container(
                      width: 40,
                      height: 4,
                      decoration: BoxDecoration(
                        color: AppColors.border,
                        borderRadius: BorderRadius.circular(2),
                      ),
                    ),
                  ),
                  const SizedBox(height: 16),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const Text(
                        'Detalle de la Propuesta',
                        style: TextStyle(
                          fontSize: 18,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                      IconButton(
                        onPressed: () => Navigator.pop(ctx),
                        icon: const Icon(Icons.close, size: 20),
                        padding: EdgeInsets.zero,
                        constraints: const BoxConstraints(),
                      ),
                    ],
                  ),
                  const SizedBox(height: 16),
                  JypCard(
                    padding: const EdgeInsets.all(16),
                    child: Row(
                      children: [
                        CircleAvatar(
                          radius: 28,
                          backgroundImage: offer.technicianAvatar != null
                              ? NetworkImage(offer.technicianAvatar!)
                              : null,
                          child: offer.technicianAvatar == null
                              ? const Icon(Icons.person, size: 28)
                              : null,
                        ),
                        const SizedBox(width: 14),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                offer.technicianName,
                                style: const TextStyle(
                                  fontWeight: FontWeight.bold,
                                  fontSize: 16,
                                ),
                              ),
                              const SizedBox(height: 4),
                              Row(
                                children: [
                                  const Icon(Icons.star_rounded,
                                      color: AppColors.warning, size: 16),
                                  const SizedBox(width: 3),
                                  Text(
                                    offer.technicianRating.toStringAsFixed(1),
                                    style: const TextStyle(
                                      fontWeight: FontWeight.bold,
                                      fontSize: 13,
                                    ),
                                  ),
                                  const SizedBox(width: 8),
                                  Container(
                                    padding: const EdgeInsets.symmetric(
                                        horizontal: 6, vertical: 2),
                                    decoration: BoxDecoration(
                                      color: AppColors.primarySurface,
                                      borderRadius: BorderRadius.circular(4),
                                    ),
                                    child: const Text(
                                      'Certificado J&P',
                                      style: TextStyle(
                                        fontSize: 10,
                                        color: AppColors.primary,
                                        fontWeight: FontWeight.w700,
                                      ),
                                    ),
                                  ),
                                ],
                              ),
                              const SizedBox(height: 4),
                              Text(
                                'Llegada estimada: ${offer.estimatedArrival}',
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
                  ),
                  const SizedBox(height: 14),
                  JypCard(
                    padding: const EdgeInsets.all(14),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Text(
                          'RESUMEN ECONÓMICO',
                          style: TextStyle(
                            fontSize: 11,
                            fontWeight: FontWeight.bold,
                            letterSpacing: 0.8,
                            color: AppColors.textMuted,
                          ),
                        ),
                        const SizedBox(height: 10),
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            const Text('Tu presupuesto base:'),
                            Text(
                              Formatters.formatCurrency(request.estimatedBudget),
                              style: const TextStyle(fontWeight: FontWeight.w600),
                            ),
                          ],
                        ),
                        const SizedBox(height: 6),
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            const Text('Monto ofertado:'),
                            Text(
                              Formatters.formatCurrency(offer.proposedPrice),
                              style: const TextStyle(
                                fontFamily: 'Manrope',
                                fontWeight: FontWeight.w900,
                                fontSize: 16,
                                color: AppColors.primary,
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 8),
                        Divider(color: AppColors.border),
                        const SizedBox(height: 4),
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Text(
                              offer.isCounterOffer
                                  ? (diff > 0
                                      ? 'Contrapropuesta (+${Formatters.formatCurrency(diff)})'
                                      : 'Contrapropuesta (${Formatters.formatCurrency(diff)})')
                                  : 'Mismo precio base acordado',
                              style: TextStyle(
                                fontSize: 12,
                                fontWeight: FontWeight.bold,
                                color: offer.isCounterOffer
                                    ? AppColors.warning
                                    : AppColors.primary,
                              ),
                            ),
                            StatusBadge(
                              label: offer.isCounterOffer
                                  ? 'Contraoferta'
                                  : 'Mismo Precio',
                              color: offer.isCounterOffer
                                  ? AppColors.warning
                                  : AppColors.primary,
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 14),
                  JypCard(
                    padding: const EdgeInsets.all(14),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Row(
                          children: [
                            Icon(Icons.handyman_outlined,
                                size: 16, color: AppColors.primary),
                            SizedBox(width: 8),
                            Text(
                              '¿Qué hará el técnico en este servicio?',
                              style: TextStyle(
                                fontSize: 13,
                                fontWeight: FontWeight.bold,
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 10),
                        Container(
                          width: double.infinity,
                          padding: const EdgeInsets.all(12),
                          decoration: BoxDecoration(
                            color: AppColors.surface2,
                            borderRadius: BorderRadius.circular(8),
                            border: Border.all(
                                color: AppColors.border.withOpacity(0.5)),
                          ),
                          child: Text(
                            offer.message.isNotEmpty
                                ? offer.message
                                : 'El técnico revisará minuciosamente tu equipo, ejecutará diagnóstico integral y resolverá la incidencia con repuestos oficiales o mantenimiento especializado.',
                            style: const TextStyle(
                              fontSize: 13,
                              height: 1.45,
                              color: AppColors.textPrimary,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 14),
                  Container(
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      color: AppColors.primary.withOpacity(0.08),
                      borderRadius: BorderRadius.circular(10),
                      border:
                          Border.all(color: AppColors.primary.withOpacity(0.25)),
                    ),
                    child: const Row(
                      children: [
                        Icon(Icons.shield_outlined,
                            size: 20, color: AppColors.primary),
                        SizedBox(width: 10),
                        Expanded(
                          child: Text(
                            'Garantía inDrive J&P: Tu pago queda retenido de forma segura. Solo se libera cuando confirmes tu total conformidad al terminar el servicio.',
                            style: TextStyle(
                              fontSize: 11,
                              height: 1.4,
                              color: AppColors.textSecondary,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 20),
                  ElevatedButton.icon(
                    onPressed: isOutOfRange
                        ? null
                        : () {
                            Navigator.pop(ctx);
                            _acceptOffer(offer);
                          },
                    icon: const Icon(Icons.check_circle_outline_rounded),
                    label: Text(
                      'Aceptar Propuesta (${Formatters.formatCurrency(offer.proposedPrice)})',
                      style: const TextStyle(
                          fontSize: 14, fontWeight: FontWeight.bold),
                    ),
                    style: ElevatedButton.styleFrom(
                      backgroundColor: AppColors.primary,
                      foregroundColor: const Color(0xFF001A00),
                      padding: const EdgeInsets.symmetric(vertical: 14),
                      shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(12)),
                    ),
                  ),
                  const SizedBox(height: 10),
                  TextButton(
                    onPressed: () => Navigator.pop(ctx),
                    child: const Text('Volver a la lista de ofertas'),
                  ),
                ],
              ),
            );
          },
        );
      },
    );
  }

  Future<void> _confirmCancel(BuildContext context) async {
    final reason = await _showCancelDialog(context);
    if (reason == null) return;

    setState(() => _isCancelling = true);
    final ok = await ref.read(serviceRequestProvider.notifier).cancelRequest(
          requestId: widget.serviceId,
          reason: reason,
        );
    if (!mounted) return;
    setState(() => _isCancelling = false);
    if (ok) {
      context.pop();
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Búsqueda cancelada. No se aplicó penalización.'),
        ),
      );
    }
  }

  /// Modal de cancelación durante la búsqueda (libre de penalización, ya que aún no se ha aceptado ningún técnico).
  Future<String?> _showCancelDialog(BuildContext context) async {
    final ctrl = TextEditingController();

    return showDialog<String>(
      context: context,
      builder: (ctx) {
        return StatefulBuilder(builder: (ctx, setModal) {
          return AlertDialog(
            backgroundColor: AppColors.bgCardElevated,
            title: const Row(
              children: [
                Icon(Icons.info_outline,
                    color: AppColors.primary, size: 22),
                SizedBox(width: 8),
                Text('Cancelar Búsqueda',
                    style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
              ],
            ),
            content: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Container(
                  padding: const EdgeInsets.all(10),
                  decoration: BoxDecoration(
                    color: AppColors.primary.withOpacity(0.08),
                    borderRadius: BorderRadius.circular(8),
                    border: Border.all(color: AppColors.primary.withOpacity(0.2)),
                  ),
                  child: const Text(
                    'Puedes cancelar libremente mientras estés buscando o recibiendo propuestas. No se descontará reputación ni se aplicará penalización.',
                    style: TextStyle(
                        fontSize: 12, color: AppColors.textSecondary, height: 1.4),
                  ),
                ),
                const SizedBox(height: 14),
                JypTextField(
                  label: 'Motivo opcional',
                  controller: ctrl,
                  maxLines: 2,
                  onChanged: (_) => setModal(() {}),
                ),
              ],
            ),
            actions: [
              TextButton(
                onPressed: () => Navigator.pop(ctx),
                child: const Text('Volver'),
              ),
              ElevatedButton(
                style: ElevatedButton.styleFrom(
                  backgroundColor: AppColors.error,
                  foregroundColor: Colors.white,
                ),
                onPressed: () => Navigator.pop(
                  ctx,
                  ctrl.text.trim().isEmpty
                      ? 'Cancelado por el cliente'
                      : ctrl.text.trim(),
                ),
                child: const Text('Cancelar Solicitud'),
              ),
            ],
          );
        });
      },
    );
  }
}

// ─── Widget de tarjeta de oferta ─────────────────────────────────────────────

class _OfferCard extends StatelessWidget {
  final TechnicianOffer offer;
  final double? priceMin;
  final double? priceMax;
  final VoidCallback onAccept;
  final VoidCallback onShowDetail;

  const _OfferCard({
    required this.offer,
    this.priceMin,
    this.priceMax,
    required this.onAccept,
    required this.onShowDetail,
  });

  @override
  Widget build(BuildContext context) {
    final isOutOfRange = priceMin != null && priceMax != null
        ? (offer.proposedPrice < priceMin! || offer.proposedPrice > priceMax!)
        : false;

    return Container(
      margin: const EdgeInsets.only(bottom: 12),
      child: JypCard(
        onTap: onShowDetail,
        padding: const EdgeInsets.all(14),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                CircleAvatar(
                  radius: 22,
                  backgroundImage: offer.technicianAvatar != null
                      ? NetworkImage(offer.technicianAvatar!)
                      : null,
                  child: offer.technicianAvatar == null
                      ? const Icon(Icons.person)
                      : null,
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        offer.technicianName,
                        style: const TextStyle(
                            fontWeight: FontWeight.bold, fontSize: 15),
                      ),
                      const SizedBox(height: 2),
                      Row(
                        children: [
                          const Icon(Icons.star_rounded,
                              color: AppColors.warning, size: 14),
                          const SizedBox(width: 3),
                          Text(
                            offer.technicianRating.toStringAsFixed(1),
                            style: const TextStyle(
                                fontSize: 12, color: AppColors.textMuted),
                          ),
                          const SizedBox(width: 8),
                          const Icon(Icons.access_time,
                              size: 12, color: AppColors.textMuted),
                          const SizedBox(width: 3),
                          Flexible(
                            child: Text(
                              offer.estimatedArrival,
                              style: const TextStyle(
                                  fontSize: 11, color: AppColors.textMuted),
                              overflow: TextOverflow.ellipsis,
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
                Column(
                  crossAxisAlignment: CrossAxisAlignment.end,
                  children: [
                    Text(
                      Formatters.formatCurrency(offer.proposedPrice),
                      style: TextStyle(
                        color: isOutOfRange
                            ? AppColors.error
                            : AppColors.primary,
                        fontWeight: FontWeight.w900,
                        fontSize: 16,
                        fontFamily: 'Manrope',
                      ),
                    ),
                    if (offer.isCounterOffer)
                      Container(
                        padding: const EdgeInsets.symmetric(
                            horizontal: 6, vertical: 2),
                        decoration: BoxDecoration(
                          color: AppColors.warning.withOpacity(0.15),
                          borderRadius: BorderRadius.circular(4),
                          border: Border.all(
                              color: AppColors.warning.withOpacity(0.5)),
                        ),
                        child: const Text(
                          'CONTRAPROPUESTA',
                          style: TextStyle(
                              fontSize: 9,
                              color: AppColors.warning,
                              fontWeight: FontWeight.bold),
                        ),
                      ),
                  ],
                ),
              ],
            ),
            if (offer.message.isNotEmpty) ...[
              const SizedBox(height: 10),
              Container(
                padding: const EdgeInsets.all(10),
                decoration: BoxDecoration(
                  color: AppColors.surface2,
                  borderRadius: BorderRadius.circular(8),
                ),
                child: Text(
                  offer.message,
                  style: const TextStyle(
                      fontSize: 12, color: AppColors.textSecondary),
                ),
              ),
            ],
            if (isOutOfRange) ...[
              const SizedBox(height: 8),
              Container(
                padding:
                    const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                decoration: BoxDecoration(
                  color: AppColors.error.withOpacity(0.1),
                  borderRadius: BorderRadius.circular(6),
                  border: Border.all(color: AppColors.error.withOpacity(0.4)),
                ),
                child: Text(
                  'Precio fuera del rango permitido (${Formatters.formatCurrency(priceMin!)} – ${Formatters.formatCurrency(priceMax!)})',
                  style: const TextStyle(
                      fontSize: 11,
                      color: AppColors.error,
                      fontWeight: FontWeight.w600),
                ),
              ),
            ],
            const SizedBox(height: 12),
            Row(
              children: [
                Expanded(
                  child: OutlinedButton.icon(
                    onPressed: onShowDetail,
                    icon: const Icon(Icons.info_outline, size: 15),
                    label: const Text('Ver Detalle',
                        style: TextStyle(fontSize: 12)),
                    style: OutlinedButton.styleFrom(
                      foregroundColor: AppColors.primary,
                      side: const BorderSide(color: AppColors.primary),
                      shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(10)),
                      padding: const EdgeInsets.symmetric(vertical: 10),
                    ),
                  ),
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: ElevatedButton.icon(
                    onPressed: isOutOfRange ? null : onAccept,
                    icon: const Icon(Icons.check_circle_outline_rounded, size: 15),
                    label: const Text('Aceptar',
                        style: TextStyle(fontSize: 12, fontWeight: FontWeight.bold)),
                    style: ElevatedButton.styleFrom(
                      backgroundColor: AppColors.primary,
                      foregroundColor: const Color(0xFF001A00),
                      disabledBackgroundColor: AppColors.surface2,
                      shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(10)),
                      padding: const EdgeInsets.symmetric(vertical: 10),
                    ),
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}
