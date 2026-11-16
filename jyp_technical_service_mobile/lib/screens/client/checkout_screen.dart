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
  PaymentMethod _selectedPayment = PaymentMethod.yapePlin;
  bool _isDelivery = true;
  String _address = 'Av. Larco 743, Dpto 402, Miraflores';
  bool _isSubmitting = false;

  Future<void> _handlePlaceOrder() async {
    setState(() => _isSubmitting = true);
    final user = ref.read(authProvider).user;

    final order = await ref.read(cartProvider.notifier).checkout(
      clientId: user?.id ?? '',
      clientName: user?.fullName ?? '',
      clientPhone: user?.phone ?? '',
      paymentMethod: _selectedPayment,
      isDelivery: _isDelivery,
      deliveryAddress: _isDelivery ? _address : null,
    );

    if (mounted) {
      setState(() => _isSubmitting = false);
      if (order != null) {
        context.go('/client/order-confirmed');
      } else {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Error al procesar el pedido. Verifica el carrito.')),
        );
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final cartState = ref.watch(cartProvider);

    return Scaffold(
      appBar: const JypAppBar(
        title: 'Entrega y Pago',
        showBack: true,
      ),
      body: Container(
        decoration: const BoxDecoration(gradient: AppColors.gradientDark),
        child: ListView(
          padding: const EdgeInsets.all(20),
          children: [
            // Delivery Type Switch
            Row(
              children: [
                Expanded(
                  child: ChoiceChip(
                    label: const Center(child: Text('Envío a Domicilio')),
                    selected: _isDelivery,
                    selectedColor: AppColors.primary,
                    backgroundColor: AppColors.surface1,
                    labelStyle: TextStyle(
                      color: _isDelivery ? const Color(0xFF001A00) : AppColors.textPrimary,
                      fontWeight: FontWeight.bold,
                    ),
                    onSelected: (val) => setState(() => _isDelivery = true),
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
                      color: !_isDelivery ? const Color(0xFF001A00) : AppColors.textPrimary,
                      fontWeight: FontWeight.bold,
                    ),
                    onSelected: (val) => setState(() => _isDelivery = false),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 20),

            // Address section
            if (_isDelivery) ...[
              const SectionHeader(title: 'Dirección de Entrega'),
              const SizedBox(height: 12),
              JypCard(
                child: Row(
                  children: [
                    const Icon(Icons.location_on_rounded, color: AppColors.primary, size: 28),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const Text('Principal (Casa)', style: TextStyle(fontWeight: FontWeight.bold)),
                          const SizedBox(height: 2),
                          Text(_address, style: const TextStyle(color: AppColors.textMuted, fontSize: 13)),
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

            // Payment Methods
            const SectionHeader(title: 'Método de Pago'),
            const SizedBox(height: 12),
            Column(
              children: PaymentMethod.values.map((method) {
                final isSelected = _selectedPayment == method;
                return Container(
                  margin: const EdgeInsets.only(bottom: 8),
                  decoration: BoxDecoration(
                    color: isSelected ? AppColors.surface2 : AppColors.surface1,
                    borderRadius: BorderRadius.circular(12),
                    border: Border.all(
                      color: isSelected ? AppColors.primary : AppColors.border,
                      width: isSelected ? 1.5 : 1,
                    ),
                  ),
                  child: RadioListTile<PaymentMethod>(
                    value: method,
                    groupValue: _selectedPayment,
                    activeColor: AppColors.primary,
                    onChanged: (val) {
                      if (val != null) setState(() => _selectedPayment = val);
                    },
                    title: Text(
                      method.label,
                      style: TextStyle(
                        fontWeight: isSelected ? FontWeight.bold : FontWeight.normal,
                        color: isSelected ? AppColors.primaryLight : AppColors.textPrimary,
                        fontSize: 14,
                      ),
                    ),
                  ),
                );
              }).toList(),
            ),
            const SizedBox(height: 20),

            // Order items summary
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
                            style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13),
                          ),
                        ],
                      ),
                    );
                  }),
                  const Divider(color: AppColors.border, height: 24),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const Text('Subtotal', style: TextStyle(color: AppColors.textMuted)),
                      Text(Formatters.formatCurrency(cartState.subtotal)),
                    ],
                  ),
                  const SizedBox(height: 6),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const Text('Envío', style: TextStyle(color: AppColors.textMuted)),
                      Text(_isDelivery ? Formatters.formatCurrency(cartState.deliveryFee) : 'Gratis (Retiro)'),
                    ],
                  ),
                  const SizedBox(height: 10),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Text('Total', style: Theme.of(context).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.bold)),
                      Text(
                        Formatters.formatCurrency(
                          _isDelivery ? cartState.total : cartState.subtotal,
                        ),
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
            const SizedBox(height: 30),

            // Place Order Button
            JypButton(
              label: 'Confirmar y Pagar Pedido',
              icon: Icons.check_circle_rounded,
              isLoading: _isSubmitting,
              onPressed: cartState.items.isEmpty ? null : _handlePlaceOrder,
            ),
            const SizedBox(height: 40),
          ],
        ),
      ),
    );
  }
}
