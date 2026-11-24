import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../application/providers.dart';
import '../../core/utils/formatters.dart';
import '../../theme/app_theme.dart';
import '../../widgets/common_widgets.dart';

/// Formulario de tarjeta: tokeniza contra Culqi y devuelve el token al
/// checkout con `context.pop(token)`. Los datos de tarjeta nunca se envían
/// al backend de J&P.
class CulqiCardScreen extends ConsumerStatefulWidget {
  final double amount;
  final String email;
  final String? publicKey;
  final bool isTestMode;

  const CulqiCardScreen({
    super.key,
    required this.amount,
    required this.email,
    this.publicKey,
    this.isTestMode = false,
  });

  @override
  ConsumerState<CulqiCardScreen> createState() => _CulqiCardScreenState();
}

class _CulqiCardScreenState extends ConsumerState<CulqiCardScreen> {
  static const List<MapEntry<String, String>> _testCards = [
    MapEntry('Visa aprobada', '4111 1111 1111 1111'),
    MapEntry('Mastercard aprobada', '5111 1111 1111 1118'),
    MapEntry('Visa rechazada', '4000 0000 0000 0002'),
  ];

  final GlobalKey<FormState> _formKey = GlobalKey<FormState>();
  final TextEditingController _holderController = TextEditingController();
  final TextEditingController _emailController = TextEditingController();
  final TextEditingController _cardController = TextEditingController();
  final TextEditingController _expiryController = TextEditingController();
  final TextEditingController _cvvController = TextEditingController();

  bool _isSubmitting = false;
  String? _errorMessage;

  @override
  void initState() {
    super.initState();
    _emailController.text = widget.email.isNotEmpty
        ? widget.email
        : (widget.isTestMode ? 'test@culqi.com' : '');
    if (widget.isTestMode) _holderController.text = 'Prueba Culqi';
  }

  @override
  void dispose() {
    _holderController.dispose();
    _emailController.dispose();
    _cardController.dispose();
    _expiryController.dispose();
    _cvvController.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (!(_formKey.currentState?.validate() ?? false)) return;
    FocusScope.of(context).unfocus();

    setState(() {
      _isSubmitting = true;
      _errorMessage = null;
    });

    final expiry = _expiryController.text.split('/');
    try {
      final token = await ref.read(culqiTokenServiceProvider).tokenize(
            publicKey: widget.publicKey ?? '',
            simulated: widget.isTestMode,
            cardNumber: _cardController.text,
            cvv: _cvvController.text,
            expirationMonth: expiry.first,
            expirationYear: expiry.length > 1 ? expiry[1] : '',
            email: _emailController.text.trim(),
          );

      if (!mounted) return;
      setState(() => _isSubmitting = false);
      context.pop(token);
    } catch (e) {
      if (mounted) {
        setState(() {
          _isSubmitting = false;
          _errorMessage = e.toString();
        });
      }
    }
  }

  void _useTestCard(String cardNumber) {
    _applyFormatted(_cardController, _formatCardNumber(cardNumber));
    _applyFormatted(_expiryController, '12/30');
    _cvvController.text = '123';
    if (_emailController.text.isEmpty) _emailController.text = 'test@culqi.com';
    if (_holderController.text.isEmpty) _holderController.text = 'Prueba Culqi';
  }

  String _formatCardNumber(String value) {
    final digits = value.replaceAll(RegExp(r'\D'), '');
    final clean = digits.length > 16 ? digits.substring(0, 16) : digits;
    final buffer = StringBuffer();
    for (var i = 0; i < clean.length; i++) {
      if (i > 0 && i % 4 == 0) buffer.write(' ');
      buffer.write(clean[i]);
    }
    return buffer.toString();
  }

  String _formatExpiry(String value) {
    final digits = value.replaceAll(RegExp(r'\D'), '');
    final clean = digits.length > 4 ? digits.substring(0, 4) : digits;
    if (clean.length <= 2) return clean;
    return '${clean.substring(0, 2)}/${clean.substring(2)}';
  }

  void _applyFormatted(TextEditingController controller, String text) {
    if (controller.text == text) return;
    controller.value = TextEditingValue(
      text: text,
      selection: TextSelection.collapsed(offset: text.length),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: const JypAppBar(title: 'Pago con tarjeta', showBack: true),
      body: Container(
        decoration: const BoxDecoration(gradient: AppColors.gradientDark),
        child: Form(
          key: _formKey,
          child: ListView(
            padding: const EdgeInsets.all(20),
            children: [
              JypCard(
                padding: const EdgeInsets.all(18),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Text('Total a pagar',
                        style: TextStyle(color: AppColors.textMuted, fontSize: 13)),
                    const SizedBox(height: 4),
                    Text(
                      Formatters.formatCurrency(widget.amount),
                      style: Theme.of(context).textTheme.headlineMedium?.copyWith(
                            color: AppColors.primaryLight,
                            fontWeight: FontWeight.w800,
                          ),
                    ),
                    const SizedBox(height: 8),
                    const Row(
                      children: [
                        Icon(Icons.lock_outline, size: 14, color: AppColors.textMuted),
                        SizedBox(width: 6),
                        Expanded(
                          child: Text(
                            'Procesado por Culqi · No almacenamos datos de tu tarjeta',
                            style: TextStyle(color: AppColors.textMuted, fontSize: 11),
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 20),

              if (widget.isTestMode) ...[
                Container(
                  padding: const EdgeInsets.all(14),
                  decoration: BoxDecoration(
                    color: AppColors.warning.withValues(alpha:0.08),
                    borderRadius: BorderRadius.circular(12),
                    border: Border.all(color: AppColors.warning.withValues(alpha:0.4)),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Row(
                        children: [
                          Icon(Icons.science_outlined, size: 16, color: AppColors.warning),
                          SizedBox(width: 8),
                          Text(
                            'MODO PRUEBA — tarjetas de prueba',
                            style: TextStyle(
                              color: AppColors.warning,
                              fontSize: 12,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 10),
                      Wrap(
                        spacing: 8,
                        runSpacing: 8,
                        children: _testCards
                            .map(
                              (card) => ActionChip(
                                label: Text(card.key,
                                    style: const TextStyle(fontSize: 11)),
                                onPressed: () => _useTestCard(card.value),
                              ),
                            )
                            .toList(),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 20),
              ],

              const SectionHeader(title: 'Datos de la tarjeta'),
              const SizedBox(height: 12),
              JypTextField(
                label: 'Titular de la tarjeta',
                hint: 'Nombre como aparece en la tarjeta',
                controller: _holderController,
                prefixIcon: Icons.person_outline,
                textInputAction: TextInputAction.next,
                validator: (value) => (value?.trim().length ?? 0) < 3
                    ? 'Ingresa el nombre del titular.'
                    : null,
              ),
              const SizedBox(height: 14),
              JypTextField(
                label: 'Correo electrónico',
                hint: 'cliente@correo.com',
                controller: _emailController,
                keyboardType: TextInputType.emailAddress,
                prefixIcon: Icons.email_outlined,
                textInputAction: TextInputAction.next,
                validator: (value) => RegExp(r'^\S+@\S+\.\S+$')
                        .hasMatch(value?.trim() ?? '')
                    ? null
                    : 'Ingresa un correo válido.',
              ),
              const SizedBox(height: 14),
              JypTextField(
                label: 'Número de tarjeta',
                hint: '0000 0000 0000 0000',
                controller: _cardController,
                keyboardType: TextInputType.number,
                prefixIcon: Icons.credit_card_outlined,
                textInputAction: TextInputAction.next,
                onChanged: (value) =>
                    _applyFormatted(_cardController, _formatCardNumber(value)),
                validator: (value) => value?.replaceAll(RegExp(r'\D'), '').length == 16
                    ? null
                    : 'El número de tarjeta debe tener 16 dígitos.',
              ),
              const SizedBox(height: 14),
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Expanded(
                    child: JypTextField(
                      label: 'Vencimiento',
                      hint: 'MM/AA',
                      controller: _expiryController,
                      keyboardType: TextInputType.number,
                      prefixIcon: Icons.calendar_month_outlined,
                      textInputAction: TextInputAction.next,
                      onChanged: (value) =>
                          _applyFormatted(_expiryController, _formatExpiry(value)),
                      validator: (value) => RegExp(r'^(0[1-9]|1[0-2])/\d{2}$')
                              .hasMatch(value?.trim() ?? '')
                          ? null
                          : 'Usa el formato MM/AA.',
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: JypTextField(
                      label: 'CVV',
                      hint: '123',
                      controller: _cvvController,
                      keyboardType: TextInputType.number,
                      obscureText: true,
                      prefixIcon: Icons.lock_outline,
                      textInputAction: TextInputAction.done,
                      validator: (value) => RegExp(r'^\d{3,4}$')
                              .hasMatch(value?.trim() ?? '')
                          ? null
                          : 'El CVV debe tener 3 o 4 dígitos.',
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 20),

              if (_errorMessage != null) ...[
                Container(
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(
                    color: AppColors.error.withValues(alpha:0.1),
                    borderRadius: BorderRadius.circular(12),
                    border: Border.all(color: AppColors.error.withValues(alpha:0.5)),
                  ),
                  child: Row(
                    children: [
                      const Icon(Icons.error_outline, color: AppColors.error, size: 18),
                      const SizedBox(width: 8),
                      Expanded(
                        child: Text(
                          _errorMessage!,
                          style: const TextStyle(color: AppColors.error, fontSize: 12),
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 16),
              ],

              JypButton(
                label: 'Pagar ${Formatters.formatCurrency(widget.amount)}',
                icon: Icons.lock_rounded,
                isLoading: _isSubmitting,
                onPressed: _submit,
              ),
              const SizedBox(height: 30),
            ],
          ),
        ),
      ),
    );
  }
}
