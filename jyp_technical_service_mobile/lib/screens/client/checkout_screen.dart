import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../application/providers.dart';
import '../../core/utils/formatters.dart';
import '../../theme/app_theme.dart';
import '../../widgets/common_widgets.dart';

class CheckoutScreen extends ConsumerStatefulWidget {
  const CheckoutScreen({super.key});

  @override
  ConsumerState<CheckoutScreen> createState() => _CheckoutScreenState();
}

class _CheckoutScreenState extends ConsumerState<CheckoutScreen> {
  PaymentMethod? _selectedPayment;
  bool _isDelivery = true;
  String _address = 'Av. Larco 743, Dpto 402, Miraflores';
  bool _isSubmitting = false;

  @override
  void initState() {
    super.initState();
    final address = ref.read(authProvider).user?.address;
    if (address != null && address.trim().isNotEmpty) _address = address.trim();
  }

  List<PaymentMethod> _availableMethods(CulqiConfig config) {
    return [
      if (config.enabled && config.acceptCard) PaymentMethod.card,
      if (config.enabled && config.acceptQr) PaymentMethod.yapePlin,
      if (config.acceptCash) ...[
        PaymentMethod.cash,
        PaymentMethod.storePickup,
      ],
    ];
  }

  IconData _iconFor(PaymentMethod method) {
    switch (method) {
      case PaymentMethod.card:
        return Icons.credit_card_rounded;
      case PaymentMethod.yapePlin:
        return Icons.qr_code_rounded;
      case PaymentMethod.cash:
        return Icons.payments_outlined;
      case PaymentMethod.storePickup:
        return Icons.storefront_outlined;
    }
  }

  Future<void> _handlePlaceOrder({
    required PaymentMethod method,
    required CulqiConfig config,
    required double total,
    required double deliveryFee,
  }) async {
    setState(() => _isSubmitting = true);
    String? culqiToken;

    try {
      // Tarjeta: se tokeniza en la app contra Culqi. Si el usuario cancela,
      // no se crea ninguna orden y el token nunca llega al backend.
      if (method == PaymentMethod.card) {
        final email = ref.read(authProvider).user?.email ?? '';
        final result = await context.push(
          '/client/payment/card',
          extra: {
            'amount': total,
            'email': email,
            'publicKey': config.publicKey,
            'isTestMode': config.isTestMode,
          },
        );
        if (result is! String || result.isEmpty) return;
        culqiToken = result;
      }

      final user = ref.read(authProvider).user;
      final order = await ref.read(cartProvider.notifier).checkout(
            clientId: user?.id ?? '',
            clientName: user?.fullName ?? '',
            clientPhone: user?.phone ?? '',
            paymentMethod: method,
            isDelivery: _isDelivery,
            deliveryAddress: _isDelivery ? _address : null,
            culqiToken: culqiToken,
            deliveryFee: _isDelivery ? deliveryFee : 0.0,
          );

      if (!mounted) return;
      if (order != null) {
        setState(() => _isSubmitting = false);
        context.go('/client/order-confirmed', extra: order);
      } else {
        _showError(ref.read(cartProvider).error ?? 'No se pudo crear el pedido.');
      }
    } catch (e) {
      if (mounted) _showError(e.toString());
    } finally {
      if (mounted) setState(() => _isSubmitting = false);
    }
  }

  void _showError(String message) {
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(message),
        backgroundColor: AppColors.error,
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final cartState = ref.watch(cartProvider);
    final branchId = cartState.items.isEmpty
        ? ''
        : cartState.items.first.product.branchId;
    final configAsync = ref.watch(culqiConfigProvider(branchId));
    final deliveryFee =
        ref.watch(branchDeliveryFeeProvider(branchId)).value ?? 0.0;
    final config = configAsync.value;
    final availableMethods = config == null
        ? <PaymentMethod>[]
        : _availableMethods(config);
    final selected = _selectedPayment != null &&
            availableMethods.contains(_selectedPayment)
        ? _selectedPayment!
        : (availableMethods.isNotEmpty ? availableMethods.first : null);
    final total = _isDelivery ? cartState.subtotal + deliveryFee : cartState.subtotal;

    return Scaffold(
      appBar: const JypAppBar(title: 'Entrega y Pago', showBack: true),
      body: Container(
        decoration: const BoxDecoration(gradient: AppColors.gradientDark),
        child: ListView(
          padding: const EdgeInsets.all(20),
          children: [
            Row(
              children: [
                Expanded(
                  child: ChoiceChip(
                    label: const Center(child: Text('Envío a Domicilio')),
                    selected: _isDelivery,
                    selectedColor: AppColors.primary,
                    backgroundColor: AppColors.surface1,
                    labelStyle: TextStyle(
                      color: _isDelivery ? Colors.white : AppColors.textPrimary,
                      fontWeight: FontWeight.bold,
                    ),
                    onSelected: (_) => setState(() => _isDelivery = true),
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: ChoiceChip(
                    label: const Center(child: Text('Retiro en Tienda')),
                    selected: !_isDelivery,
                    selectedColor: AppColors.primary,
                    backgroundColor: AppColors.surface1,
                    labelStyle: TextStyle(
                      color: !_isDelivery ? Colors.white : AppColors.textPrimary,
                      fontWeight: FontWeight.bold,
                    ),
                    onSelected: (_) => setState(() => _isDelivery = false),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 20),

            if (_isDelivery) ...[
              const SectionHeader(title: 'Dirección de Entrega'),
              const SizedBox(height: 12),
              JypCard(
                child: Row(
                  children: [
                    const Icon(Icons.location_on_rounded,
                        color: AppColors.primaryLight, size: 28),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const Text('Principal (Casa)',
                              style: TextStyle(fontWeight: FontWeight.bold)),
                          const SizedBox(height: 2),
                          Text(_address,
                              style: const TextStyle(
                                  color: AppColors.textMuted, fontSize: 13)),
                        ],
                      ),
                    ),
                    TextButton(
                      onPressed: () => context.push('/client/addresses'),
                      child: const Text('Cambiar'),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 20),
            ],

            const SectionHeader(title: 'Método de Pago'),
            const SizedBox(height: 12),
            if (configAsync.isLoading)
              const Padding(
                padding: EdgeInsets.symmetric(vertical: 16),
                child: Center(child: CircularProgressIndicator()),
              ),
            if (configAsync.hasError)
              Container(
                padding: const EdgeInsets.all(14),
                decoration: BoxDecoration(
                  color: AppColors.error.withValues(alpha:0.08),
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(color: AppColors.error.withValues(alpha:0.4)),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Text(
                      'No se pudo cargar la configuración de pagos.',
                      style: TextStyle(color: AppColors.error, fontSize: 13),
                    ),
                    const SizedBox(height: 6),
                    TextButton(
                      onPressed: () =>
                          ref.invalidate(culqiConfigProvider(branchId)),
                      child: const Text('Reintentar'),
                    ),
                  ],
                ),
              ),
            if (config != null && availableMethods.isEmpty)
              const Padding(
                padding: EdgeInsets.symmetric(vertical: 8),
                child: Text(
                  'Esta sucursal no tiene métodos de pago habilitados.',
                  style: TextStyle(color: AppColors.textMuted, fontSize: 13),
                ),
              ),
            ...availableMethods.map((method) {
              final isSelected = selected == method;
              return Container(
                margin: const EdgeInsets.only(bottom: 8),
                decoration: BoxDecoration(
                  color: isSelected ? AppColors.surface2 : AppColors.surface1,
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(
                    color: isSelected ? AppColors.primaryLight : AppColors.border,
                    width: isSelected ? 1.5 : 1,
                  ),
                ),
                child: RadioListTile<PaymentMethod>(
                  value: method,
                  groupValue: selected,
                  activeColor: AppColors.primaryLight,
                  secondary: Icon(_iconFor(method),
                      color: isSelected
                          ? AppColors.primaryLight
                          : AppColors.textMuted),
                  onChanged: _isSubmitting
                      ? null
                      : (value) => setState(() => _selectedPayment = value),
                  title: Text(
                    method.label,
                    style: TextStyle(
                      fontWeight:
                          isSelected ? FontWeight.bold : FontWeight.normal,
                      color: isSelected
                          ? AppColors.primaryLight
                          : AppColors.textPrimary,
                      fontSize: 14,
                    ),
                  ),
                ),
              );
            }),
            if (selected == PaymentMethod.yapePlin)
              _PaymentHint(
                icon: Icons.qr_code_2_rounded,
                text: config!.isTestMode
                    ? 'Modo prueba: se generará un QR simulado. El estado se actualizará automáticamente.'
                    : 'Al confirmar recibirás un QR de Culqi. Escanea con Yape/Plin y espera la confirmación.',
              ),
            if (selected == PaymentMethod.card && config!.isTestMode)
              const _PaymentHint(
                icon: Icons.science_outlined,
                text: 'Modo prueba: usarás una tarjeta de prueba de Culqi.',
              ),
            if (selected == PaymentMethod.cash ||
                selected == PaymentMethod.storePickup)
              const _PaymentHint(
                icon: Icons.info_outline,
                text: 'Pagarás al recibir tu pedido. No se realiza ningún cargo en línea.',
              ),
            const SizedBox(height: 20),

            const SectionHeader(title: 'Resumen del Pedido'),
            const SizedBox(height: 12),
            JypCard(
              padding: const EdgeInsets.all(16),
              child: Column(
                children: [
                  ...cartState.items.map((item) {
                    return Padding(
                      padding: const EdgeInsets.symmetric(vertical: 6),
                      child: Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Expanded(
                            child: Text(
                              '${item.product.name} (x${item.quantity})',
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(fontSize: 13),
                            ),
                          ),
                          const SizedBox(width: 8),
                          Text(
                            Formatters.formatCurrency(item.subtotal),
                            style: const TextStyle(
                                fontWeight: FontWeight.w600, fontSize: 13),
                          ),
                        ],
                      ),
                    );
                  }),
                  const Divider(color: AppColors.border, height: 24),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const Text('Subtotal',
                          style: TextStyle(color: AppColors.textMuted)),
                      Text(Formatters.formatCurrency(cartState.subtotal)),
                    ],
                  ),
                  const SizedBox(height: 6),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const Text('Envío',
                          style: TextStyle(color: AppColors.textMuted)),
                      Text(_isDelivery
                          ? Formatters.formatCurrency(deliveryFee)
                          : 'Gratis (Retiro)'),
                    ],
                  ),
                  const SizedBox(height: 10),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Text('Total',
                          style: Theme.of(context)
                              .textTheme
                              .titleMedium
                              ?.copyWith(fontWeight: FontWeight.bold)),
                      Text(
                        Formatters.formatCurrency(total),
                        style: const TextStyle(
                          color: AppColors.primaryLight,
                          fontWeight: FontWeight.w800,
                          fontSize: 20,
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
            const SizedBox(height: 30),

            JypButton(
              label: 'Confirmar y Pagar Pedido',
              icon: Icons.check_circle_rounded,
              isLoading: _isSubmitting,
              onPressed: (cartState.items.isEmpty ||
                      selected == null ||
                      config == null ||
                      _isSubmitting)
                  ? null
                  : () => _handlePlaceOrder(
                        method: selected,
                        config: config,
                        total: total,
                        deliveryFee: deliveryFee,
                      ),
            ),
            const SizedBox(height: 40),
          ],
        ),
      ),
    );
  }
}

class _PaymentHint extends StatelessWidget {
  final IconData icon;
  final String text;

  const _PaymentHint({required this.icon, required this.text});

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.only(top: 6),
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: AppColors.info.withValues(alpha:0.08),
        borderRadius: BorderRadius.circular(10),
        border: Border.all(color: AppColors.info.withValues(alpha:0.3)),
      ),
      child: Row(
        children: [
          Icon(icon, size: 18, color: AppColors.info),
          const SizedBox(width: 10),
          Expanded(
            child: Text(text,
                style: const TextStyle(color: AppColors.textSecondary, fontSize: 12)),
          ),
        ],
      ),
    );
  }
}
