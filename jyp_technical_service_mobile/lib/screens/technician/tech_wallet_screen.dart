import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../application/providers.dart';
import '../../core/utils/formatters.dart';
import '../../domain/technician/models/technician_models.dart';
import '../../theme/app_theme.dart';
import '../../widgets/common_widgets.dart';

class TechWalletScreen extends ConsumerStatefulWidget {
  const TechWalletScreen({super.key});

  @override
  ConsumerState<TechWalletScreen> createState() => _TechWalletScreenState();
}

class _TechWalletScreenState extends ConsumerState<TechWalletScreen> {
  final _amountController = TextEditingController();
  bool _isProcessing = false;

  @override
  void dispose() {
    _amountController.dispose();
    super.dispose();
  }

  void _showRechargeModal(BuildContext context) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: AppColors.bgCard,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setModalState) => Padding(
          padding: EdgeInsets.only(
            left: 20,
            right: 20,
            top: 24,
            bottom: MediaQuery.of(ctx).viewInsets.bottom + 24,
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  const Text(
                    'Recargar Saldo de Billetera',
                    style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: Colors.white),
                  ),
                  IconButton(
                    icon: const Icon(Icons.close, color: AppColors.textMuted),
                    onPressed: () => Navigator.pop(ctx),
                  ),
                ],
              ),
              const SizedBox(height: 10),
              const Text(
                'El saldo se utiliza exclusivamente para el débito de la comisión de servicio de la plataforma (10%). Recuerda que los pagos del cliente los recibes directo en efectivo o Yape.',
                style: TextStyle(color: AppColors.textSecondary, fontSize: 13),
              ),
              const SizedBox(height: 20),
              JypTextField(
                label: 'Monto a Recargar (S/.)',
                controller: _amountController,
                keyboardType: TextInputType.number,
                prefixIcon: Icons.attach_money,
                hint: 'Ej. 50.00',
              ),
              const SizedBox(height: 14),
              Row(
                children: [20.0, 50.0, 100.0].map((amt) {
                  return Padding(
                    padding: const EdgeInsets.only(right: 8),
                    child: ActionChip(
                      label: Text('S/. ${amt.toInt()}'),
                      backgroundColor: AppColors.primarySurface,
                      labelStyle: const TextStyle(color: AppColors.primary, fontWeight: FontWeight.bold),
                      onPressed: () {
                        setModalState(() {
                          _amountController.text = amt.toStringAsFixed(0);
                        });
                      },
                    ),
                  );
                }).toList(),
              ),
              const SizedBox(height: 24),
              JypButton(
                label: 'Confirmar Recarga Inmediata',
                isLoading: _isProcessing,
                onPressed: () async {
                  final amount = double.tryParse(_amountController.text) ?? 0.0;
                  if (amount <= 0) return;

                  setModalState(() => _isProcessing = true);
                  await ref.read(technicianProvider.notifier).rechargeWallet(amount);
                  setModalState(() => _isProcessing = false);

                  if (!context.mounted) return;
                  Navigator.pop(ctx);
                  ScaffoldMessenger.of(context).showSnackBar(
                    SnackBar(
                      content: Text('Se recargaron S/. ${amount.toStringAsFixed(2)} a tu billetera.'),
                      backgroundColor: AppColors.primary,
                    ),
                  );
                },
              ),
            ],
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final techState = ref.watch(technicianProvider);
    final wallet = techState.wallet;
    final currentBalance = wallet?.currentBalance ?? 145.50;
    final pendingCommission = wallet?.pendingCommission ?? 15.00;
    final totalEarned = wallet?.totalEarnedThisMonth ?? 1840.00;

    return Scaffold(
      appBar: JypAppBar(title: 'Billetera & Ganancias'),
      body: Container(
        decoration: const BoxDecoration(gradient: AppColors.gradientDark),
        child: ListView(
          padding: const EdgeInsets.all(20),
          children: [
            // Tarjeta Principal de Balance
            Container(
              padding: const EdgeInsets.all(22),
              decoration: BoxDecoration(
                gradient: AppColors.gradientCard,
                borderRadius: BorderRadius.circular(22),
                border: Border.all(color: AppColors.primary.withOpacity(0.4)),
                boxShadow: [
                  BoxShadow(
                    color: AppColors.primary.withOpacity(0.08),
                    blurRadius: 24,
                    offset: const Offset(0, 10),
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
                        'SALDO DISPONIBLE EN PLATAFORMA',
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
                          color: AppColors.primarySurface,
                          borderRadius: BorderRadius.circular(6),
                          border: Border.all(color: AppColors.primary),
                        ),
                        child: const Text(
                          'Activo',
                          style: TextStyle(color: AppColors.primary, fontSize: 10, fontWeight: FontWeight.bold),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),
                  Text(
                    Formatters.formatCurrency(currentBalance),
                    style: const TextStyle(
                      fontFamily: 'Manrope',
                      color: AppColors.primary,
                      fontSize: 36,
                      fontWeight: FontWeight.w900,
                    ),
                  ),
                  const SizedBox(height: 6),
                  const Text(
                    'Utilizado para débitos automáticos de comisión J&P (10%)',
                    style: TextStyle(color: AppColors.textSecondary, fontSize: 12),
                  ),
                  const SizedBox(height: 20),
                  Row(
                    children: [
                      Expanded(
                        child: ElevatedButton.icon(
                          onPressed: () => _showRechargeModal(context),
                          icon: const Icon(Icons.add_card_rounded, size: 16),
                          label: const Text('Recargar Saldo'),
                          style: ElevatedButton.styleFrom(
                            backgroundColor: AppColors.primary,
                            foregroundColor: const Color(0xFF001A00),
                            padding: const EdgeInsets.symmetric(vertical: 12),
                            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                          ),
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
            const SizedBox(height: 18),

            // Resumen de Métricas Financieras
            Row(
              children: [
                Expanded(
                  child: Container(
                    padding: const EdgeInsets.all(16),
                    decoration: BoxDecoration(
                      color: AppColors.bgCard,
                      borderRadius: BorderRadius.circular(16),
                      border: Border.all(color: AppColors.primary.withOpacity(0.2)),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Text(
                          'Ganancias del Mes',
                          style: TextStyle(color: AppColors.textMuted, fontSize: 11),
                        ),
                        const SizedBox(height: 6),
                        Text(
                          Formatters.formatCurrency(totalEarned),
                          style: const TextStyle(
                            fontSize: 18,
                            fontWeight: FontWeight.bold,
                            color: Colors.white,
                          ),
                        ),
                        const SizedBox(height: 4),
                        const Text('Cobro directo en efectivo/Yape', style: TextStyle(color: AppColors.textMuted, fontSize: 10)),
                      ],
                    ),
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Container(
                    padding: const EdgeInsets.all(16),
                    decoration: BoxDecoration(
                      color: AppColors.bgCard,
                      borderRadius: BorderRadius.circular(16),
                      border: Border.all(color: AppColors.warning.withOpacity(0.3)),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Text(
                          'Comisión Pendiente',
                          style: TextStyle(color: AppColors.textMuted, fontSize: 11),
                        ),
                        const SizedBox(height: 6),
                        Text(
                          Formatters.formatCurrency(pendingCommission),
                          style: const TextStyle(
                            fontSize: 18,
                            fontWeight: FontWeight.bold,
                            color: AppColors.warning,
                          ),
                        ),
                        const SizedBox(height: 4),
                        const Text('Por liquidar a plataforma', style: TextStyle(color: AppColors.textMuted, fontSize: 10)),
                      ],
                    ),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 24),

            // Historial de Movimientos (datos reales del backend)
            const SectionHeader(title: 'Historial de Movimientos Recientes'),
            const SizedBox(height: 12),

            if (techState.wallet?.transactions.isEmpty ?? true)
              Container(
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(
                  color: AppColors.bgCard,
                  borderRadius: BorderRadius.circular(14),
                  border: Border.all(color: Colors.white.withOpacity(0.06)),
                ),
                child: const Text(
                  'Aún no hay movimientos registrados en tu billetera.',
                  style: TextStyle(color: AppColors.textMuted, fontSize: 12),
                ),
              )
            else
              ...techState.wallet!.transactions.take(8).map((tx) {
                final isIncome =
                    tx.type == TransactionType.recharge || tx.type == TransactionType.jobEarning;
                return _buildTransactionItem(
                  title: tx.title,
                  sub: tx.paymentMethod,
                  amount: '${isIncome ? '+' : '-'} S/. ${tx.amount.toStringAsFixed(2)}',
                  isIncome: isIncome,
                  date: '${tx.date.day.toString().padLeft(2, '0')}/${tx.date.month.toString().padLeft(2, '0')}/${tx.date.year}',
                  method: tx.paymentMethod,
                );
              }),
          ],
        ),
      ),
    );
  }

  Widget _buildTransactionItem({
    required String title,
    required String sub,
    required String amount,
    required bool isIncome,
    required String date,
    required String method,
  }) {
    return Container(
      margin: const EdgeInsets.only(bottom: 10),
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: AppColors.bgCard,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: Colors.white.withOpacity(0.06)),
      ),
      child: Row(
        children: [
          CircleAvatar(
            radius: 20,
            backgroundColor: isIncome ? AppColors.primarySurface : AppColors.error.withOpacity(0.15),
            child: Icon(
              isIncome ? Icons.arrow_downward_rounded : Icons.arrow_upward_rounded,
              color: isIncome ? AppColors.primary : AppColors.error,
              size: 20,
            ),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  title,
                  style: const TextStyle(fontWeight: FontWeight.bold, color: Colors.white, fontSize: 13),
                ),
                const SizedBox(height: 2),
                Text(
                  sub,
                  style: const TextStyle(color: AppColors.textSecondary, fontSize: 11),
                ),
                const SizedBox(height: 4),
                Row(
                  children: [
                    Text(date, style: const TextStyle(color: AppColors.textMuted, fontSize: 10)),
                    const SizedBox(width: 8),
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 1),
                      decoration: BoxDecoration(
                        color: Colors.white.withOpacity(0.05),
                        borderRadius: BorderRadius.circular(4),
                      ),
                      child: Text(method, style: const TextStyle(color: AppColors.textMuted, fontSize: 9)),
                    ),
                  ],
                ),
              ],
            ),
          ),
          Text(
            amount,
            style: TextStyle(
              fontWeight: FontWeight.bold,
              fontSize: 14,
              color: isIncome ? AppColors.primary : AppColors.error,
            ),
          ),
        ],
      ),
    );
  }
}
