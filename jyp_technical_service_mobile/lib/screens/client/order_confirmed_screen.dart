import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import '../../theme/app_theme.dart';
import '../../widgets/common_widgets.dart';

class OrderConfirmedScreen extends StatelessWidget {
  const OrderConfirmedScreen({super.key});
  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Container(
        decoration: const BoxDecoration(gradient: AppColors.gradientDark),
        child: SafeArea(
          child: Padding(
            padding: const EdgeInsets.all(24),
            child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
              Container(
                width: 120, height: 120,
                decoration: BoxDecoration(gradient: AppColors.gradientPrimary, shape: BoxShape.circle, boxShadow: [BoxShadow(color: AppColors.primary.withOpacity(0.4), blurRadius: 40, spreadRadius: 10)]),
                child: const Icon(Icons.check_rounded, color: Color(0xFF001A00), size: 64),
              ),
              const SizedBox(height: 32),
              Text('Pedido Confirmado!', style: Theme.of(context).textTheme.displaySmall?.copyWith(color: AppColors.primary)),
              const SizedBox(height: 12),
              Text('Tu pedido #JP-2024-0042 ha sido confirmado y sera enviado pronto.', style: Theme.of(context).textTheme.bodyMedium, textAlign: TextAlign.center),
              const SizedBox(height: 40),
              JypCard(child: Column(children: [
                _InfoRow(label: 'Numero de pedido', value: '#JP-2024-0042'),
                const Divider(height: 20),
                _InfoRow(label: 'Total pagado', value: 'S/. 269.80'),
                const Divider(height: 20),
                _InfoRow(label: 'Metodo de pago', value: 'Yape'),
                const Divider(height: 20),
                _InfoRow(label: 'Entrega estimada', value: '2-3 dias habiles'),
              ])),
              const SizedBox(height: 32),
              JypButton(label: 'Ver mis pedidos', onPressed: () => context.go('/client')),
              const SizedBox(height: 12),
              JypButton(label: 'Ir al inicio', outlined: true, onPressed: () => context.go('/client')),
            ]),
          ),
        ),
      ),
    );
  }
}
class _InfoRow extends StatelessWidget {
  final String label, value;
  const _InfoRow({required this.label, required this.value});
  @override
  Widget build(BuildContext context) => Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
    Text(label, style: Theme.of(context).textTheme.bodyMedium),
    Text(value, style: Theme.of(context).textTheme.titleMedium?.copyWith(color: AppColors.primary)),
  ]);
}
