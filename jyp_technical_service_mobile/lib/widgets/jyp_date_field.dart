import 'package:flutter/material.dart';

import '../core/utils/formatters.dart';
import '../theme/app_theme.dart';

/// Campo de fecha de nacimiento con selector nativo.
///
/// Devuelve la fecha en formato `YYYY-MM-DD` (el que espera el backend) y
/// valida que el usuario sea mayor de edad cuando [requireAdult] es true.
class JypDateField extends StatelessWidget {
  final String label;
  final DateTime? value;
  final ValueChanged<DateTime?> onChanged;
  final bool requireAdult;

  const JypDateField({
    super.key,
    required this.label,
    required this.value,
    required this.onChanged,
    this.requireAdult = false,
  });

  static const int _majorityAge = 18;

  Future<void> _pickDate(BuildContext context) async {
    final now = DateTime.now();
    final initial = value ?? DateTime(now.year - 20, now.month, now.day);
    final picked = await showDatePicker(
      context: context,
      initialDate: initial,
      firstDate: DateTime(1930),
      lastDate: now,
      locale: const Locale('es'),
    );
    if (picked != null) onChanged(picked);
  }

  bool get _isAdult {
    final date = value;
    if (date == null) return false;
    final now = DateTime.now();
    var age = now.year - date.year;
    if (now.month < date.month || (now.month == date.month && now.day < date.day)) {
      age--;
    }
    return age >= _majorityAge;
  }

  @override
  Widget build(BuildContext context) {
    final hasValue = value != null;
    final showAdultError = hasValue && requireAdult && !_isAdult;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        InkWell(
          onTap: () => _pickDate(context),
          borderRadius: BorderRadius.circular(12),
          child: Container(
            padding: const EdgeInsets.symmetric(vertical: 16, horizontal: 16),
            decoration: BoxDecoration(
              color: AppColors.surface1,
              borderRadius: BorderRadius.circular(12),
              border: Border.all(
                color: showAdultError ? AppColors.error : AppColors.border,
              ),
            ),
            child: Row(
              children: [
                Icon(
                  Icons.cake_outlined,
                  size: 20,
                  color: hasValue ? AppColors.primary : AppColors.textMuted,
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Text(
                    hasValue ? Formatters.formatDate(value!) : label,
                    style: TextStyle(
                      fontSize: 14,
                      color: hasValue ? AppColors.textPrimary : AppColors.textMuted,
                    ),
                  ),
                ),
                const Icon(Icons.arrow_drop_down, color: AppColors.textMuted),
              ],
            ),
          ),
        ),
        if (showAdultError)
          const Padding(
            padding: EdgeInsets.only(top: 6, left: 4),
            child: Text(
              'Debes ser mayor de 18 años para registrarte en J&P.',
              style: TextStyle(color: AppColors.error, fontSize: 12),
            ),
          ),
      ],
    );
  }
}
