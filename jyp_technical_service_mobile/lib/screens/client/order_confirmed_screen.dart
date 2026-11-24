import 'dart:async';
import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../application/providers.dart';
import '../../core/utils/formatters.dart';
import '../../theme/app_theme.dart';
import '../../widgets/common_widgets.dart';

class OrderConfirmedScreen extends ConsumerStatefulWidget {
  final Order? order;

  const OrderConfirmedScreen({super.key, this.order});

  @override
  ConsumerState<OrderConfirmedScreen> createState() =>
      _OrderConfirmedScreenState();
}

class _OrderConfirmedScreenState extends ConsumerState<OrderConfirmedScreen> {
  Order? _order;
  Timer? _pollTimer;
  bool _isRefreshing = false;

  @override
  void initState() {
    super.initState();
    _order = widget.order;
    if (_order?.isAwaitingQrPayment ?? false) _startPolling();
  }

  @override
  void dispose() {
    _pollTimer?.cancel();
    super.dispose();
  }

  void _startPolling() {
    _pollTimer?.cancel();
    _pollTimer = Timer.periodic(const Duration(seconds: 4), (_) => _refreshOrder());
  }

  Future<void> _refreshOrder() async {
    final orderId = _order?.id;
    if (orderId == null || orderId.isEmpty || _isRefreshing) return;
    _isRefreshing = true;
    try {
      final updated =
          await ref.read(storeRepositoryProvider).getOrderById(orderId);
      if (!mounted) return;
      setState(() => _order = updated);
      if (!updated.isAwaitingQrPayment) _pollTimer?.cancel();
    } catch (_) {
      // Reintentamos en el siguiente tick; no interrumpimos al usuario.
    } finally {
      _isRefreshing = false;
    }
  }

  @override
  Widget build(BuildContext context) {
    final order = _order;
    final awaitingPayment = order?.isAwaitingQrPayment ?? false;

    return Scaffold(
      appBar: JypAppBar(
        title: awaitingPayment ? 'Pago pendiente' : 'Pedido confirmado',
        showBackButton: false,
      ),
      body: Container(
        decoration: const BoxDecoration(gradient: AppColors.gradientDark),
        child: SafeArea(
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(24),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                const SizedBox(height: 12),
                Container(
                  width: 104,
                  height: 104,
                  decoration: BoxDecoration(
                    gradient: AppColors.gradientPrimary,
                    shape: BoxShape.circle,
                    boxShadow: [
                      BoxShadow(
                        color: AppColors.primary.withValues(alpha: 0.35),
                        blurRadius: 30,
                        spreadRadius: 6,
                      ),
                    ],
                  ),
                  child: Icon(
                    awaitingPayment ? Icons.qr_code_2_rounded : Icons.check_rounded,
                    color: Colors.white,
                    size: 56,
                  ),
                ),
                const SizedBox(height: 26),
                Text(
                  awaitingPayment ? 'Falta tu pago' : '¡Pedido Confirmado!',
                  textAlign: TextAlign.center,
                  style: Theme.of(context).textTheme.headlineMedium?.copyWith(
                        color: AppColors.primaryLight,
                        fontWeight: FontWeight.w800,
                      ),
                ),
                const SizedBox(height: 10),
                Text(
                  awaitingPayment
                      ? 'Escanea el QR con Yape o Plin. Confirmaremos tu pago automáticamente.'
                      : 'Tu pedido fue registrado correctamente. Te avisaremos cuando esté listo.',
                  textAlign: TextAlign.center,
                  style: Theme.of(context).textTheme.bodyMedium,
                ),
                const SizedBox(height: 28),

                if (order == null)
                  JypCard(
                    padding: const EdgeInsets.all(18),
                    child: Text(
                      'No hay datos del pedido. Puedes verlo en tu historial de compras.',
                      textAlign: TextAlign.center,
                      style: Theme.of(context).textTheme.bodyMedium,
                    ),
                  )
                else ...[
                  JypCard(
                    padding: const EdgeInsets.all(18),
                    child: Column(
                      children: [
                        _InfoRow(
                          label: 'Número de pedido',
                          value: order.orderNumber ?? '#${order.id}',
                        ),
                        const Divider(color: AppColors.border, height: 22),
                        _InfoRow(
                          label: 'Total ${awaitingPayment ? 'a pagar' : 'pagado'}',
                          value: Formatters.formatCurrency(order.total),
                        ),
                        const Divider(color: AppColors.border, height: 22),
                        _InfoRow(
                          label: 'Método de pago',
                          value: order.paymentMethod.label,
                        ),
                        if (order.culqiChargeId != null) ...[
                          const Divider(color: AppColors.border, height: 22),
                          _InfoRow(
                            label: 'ID de transacción',
                            value: order.culqiChargeId!,
                          ),
                        ],
                        const Divider(color: AppColors.border, height: 22),
                        _InfoRow(
                          label: order.isDelivery ? 'Entrega estimada' : 'Retiro',
                          value: order.isDelivery
                              ? '2-3 días hábiles'
                              : 'En tienda',
                        ),
                      ],
                    ),
                  ),

                  if (awaitingPayment) ...[
                    const SizedBox(height: 20),
                    JypCard(
                      padding: const EdgeInsets.all(18),
                      child: Column(
                        children: [
                          const Text(
                            'Código QR de pago',
                            style: TextStyle(
                              color: AppColors.textPrimary,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                          const SizedBox(height: 14),
                          _QrDisplay(data: order.qrData),
                          const SizedBox(height: 14),
                          Row(
                            children: [
                              const SizedBox(
                                width: 14,
                                height: 14,
                                child: CircularProgressIndicator(
                                  strokeWidth: 2,
                                  color: AppColors.primaryLight,
                                ),
                              ),
                              const SizedBox(width: 10),
                              const Expanded(
                                child: Text(
                                  'Esperando confirmación de Culqi…',
                                  style: TextStyle(
                                    color: AppColors.textMuted,
                                    fontSize: 12,
                                  ),
                                ),
                              ),
                              TextButton(
                                onPressed: _isRefreshing ? null : _refreshOrder,
                                child: const Text('Actualizar'),
                              ),
                            ],
                          ),
                        ],
                      ),
                    ),
                  ],
                ],
                const SizedBox(height: 28),
                JypButton(
                  label: 'Ver mis pedidos',
                  icon: Icons.receipt_long_outlined,
                  onPressed: () => context.go('/client/orders'),
                ),
                const SizedBox(height: 12),
                JypButton(
                  label: 'Ir al inicio',
                  outlined: true,
                  onPressed: () => context.go('/client'),
                ),
                const SizedBox(height: 16),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _InfoRow extends StatelessWidget {
  final String label;
  final String value;

  const _InfoRow({required this.label, required this.value});

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(label, style: Theme.of(context).textTheme.bodyMedium),
        const SizedBox(width: 12),
        Flexible(
          child: Text(
            value,
            textAlign: TextAlign.end,
            style: Theme.of(context).textTheme.titleMedium?.copyWith(
                  color: AppColors.primaryLight,
                  fontSize: 14,
                ),
          ),
        ),
      ],
    );
  }
}

/// Muestra el QR según lo que devuelva el backend: data URI, URL o payload.
class _QrDisplay extends StatelessWidget {
  final String? data;

  const _QrDisplay({this.data});

  @override
  Widget build(BuildContext context) {
    final value = data?.trim() ?? '';
    if (value.isEmpty) {
      return const Text(
        'El código QR estará disponible en unos segundos.',
        textAlign: TextAlign.center,
        style: TextStyle(color: AppColors.textMuted, fontSize: 13),
      );
    }

    late final Widget image;
    if (value.startsWith('data:image/')) {
      final comma = value.indexOf(',');
      if (comma > 0 &&
          value.substring(0, comma).toLowerCase().contains('base64')) {
        try {
          image = Image.memory(
            base64Decode(value.substring(comma + 1)),
            height: 200,
            width: 200,
            fit: BoxFit.contain,
          );
        } catch (_) {
          image = _fallbackText(value);
        }
      } else {
        image = _fallbackText(value);
      }
    } else if (value.startsWith('http://') ||
        value.startsWith('https://')) {
      image = Image.network(
        value,
        height: 200,
        width: 200,
        fit: BoxFit.contain,
        errorBuilder: (_, __, ___) => _fallbackText(value),
      );
    } else {
      image = _fallbackText(value);
    }

    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(12),
      ),
      child: ConstrainedBox(
        constraints: const BoxConstraints(minHeight: 80, maxHeight: 220),
        child: image,
      ),
    );
  }

  Widget _fallbackText(String value) {
    return SelectableText(
      value,
      textAlign: TextAlign.center,
      style: const TextStyle(color: Color(0xFF101222), fontSize: 12),
    );
  }
}
