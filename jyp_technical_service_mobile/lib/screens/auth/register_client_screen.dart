import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../application/providers.dart';
import '../../core/utils/formatters.dart';
import '../../domain/auth/repositories/auth_repository.dart';
import '../../theme/app_theme.dart';
import '../../widgets/common_widgets.dart';

class RegisterClientScreen extends ConsumerStatefulWidget {
  const RegisterClientScreen({super.key});

  @override
  ConsumerState<RegisterClientScreen> createState() => _RegisterClientScreenState();
}

class _RegisterClientScreenState extends ConsumerState<RegisterClientScreen> {
  final _formKey = GlobalKey<FormState>();
  final _nameController = TextEditingController();
  final _emailController = TextEditingController();
  final _phoneController = TextEditingController();
  final _dniController = TextEditingController();
  final _passwordController = TextEditingController();

  DateTime? _birthDate;
  String? _dniFrontPath;
  String? _dniBackPath;
  bool _isLoading = false;
  bool _acceptTerms = false;

  @override
  void dispose() {
    _nameController.dispose();
    _emailController.dispose();
    _phoneController.dispose();
    _dniController.dispose();
    _passwordController.dispose();
    super.dispose();
  }

  /// Fecha ISO YYYY-MM-DD para el backend; null si aún no se eligió.
  String? get _birthDateIso =>
      _birthDate == null ? null : Formatters.dateIso(_birthDate!);

  bool get _isAdult {
    final date = _birthDate;
    if (date == null) return false;
    final now = DateTime.now();
    var age = now.year - date.year;
    if (now.month < date.month || (now.month == date.month && now.day < date.day)) {
      age--;
    }
    return age >= 18;
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: const JypAppBar(
        title: 'Registro de Cliente',
        fallbackRoute: '/account-type',
      ),
      body: Container(
        decoration: const BoxDecoration(gradient: AppColors.gradientDark),
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(24),
          child: Form(
            key: _formKey,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'Crear cuenta de Cliente',
                  style: Theme.of(context).textTheme.displaySmall,
                ),
                const SizedBox(height: 8),
                Text(
                  'Solicita servicios técnicos a domicilio y compra partes IT en tiendas oficiales.',
                  style: Theme.of(context).textTheme.bodyMedium,
                ),
                const SizedBox(height: 28),
                JypTextField(
                  label: 'Nombre completo',
                  controller: _nameController,
                  prefixIcon: Icons.person_outline_rounded,
                  validator: (v) => v == null || v.isEmpty ? 'Requerido' : null,
                ),
                const SizedBox(height: 14),
                JypTextField(
                  label: 'Correo electrónico (Gmail)',
                  controller: _emailController,
                  keyboardType: TextInputType.emailAddress,
                  prefixIcon: Icons.email_outlined,
                  validator: (v) => v == null || !v.contains('@') ? 'Correo no válido' : null,
                ),
                const SizedBox(height: 14),
                Row(
                  children: [
                    Expanded(
                      flex: 4,
                      child: JypTextField(
                        label: 'Teléfono celular',
                        controller: _phoneController,
                        keyboardType: TextInputType.phone,
                        prefixIcon: Icons.phone_outlined,
                        validator: (v) => v == null || v.length < 9 ? 'Mínimo 9 dígitos' : null,
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      flex: 4,
                      child: JypTextField(
                        label: 'Número de DNI',
                        controller: _dniController,
                        keyboardType: TextInputType.number,
                        prefixIcon: Icons.badge_outlined,
                        validator: (v) => v == null || v.length != 8 ? '8 dígitos requeridos' : null,
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 14),
                JypDateField(
                  label: 'Fecha de nacimiento',
                  value: _birthDate,
                  requireAdult: true,
                  onChanged: (d) => setState(() => _birthDate = d),
                ),
                const SizedBox(height: 14),
                JypTextField(
                  label: 'Contraseña de acceso',
                  controller: _passwordController,
                  obscureText: true,
                  prefixIcon: Icons.lock_outline,
                  validator: (v) => v == null || v.length < 6 ? 'Mínimo 6 caracteres' : null,
                ),
                const SizedBox(height: 20),

                // Verificación de Mayoría de Edad con DNI
                Text(
                  'Verificación de Identidad y Mayoría de Edad (+18):',
                  style: Theme.of(context).textTheme.titleSmall,
                ),
                const SizedBox(height: 6),
                Text(
                  'Para seguridad en servicios a domicilio, adjunta foto de tu DNI:',
                  style: Theme.of(context).textTheme.bodySmall,
                ),
                const SizedBox(height: 12),
                Row(
                  children: [
                    Expanded(
                      child: DocumentPhotoPicker(
                        title: 'DNI Frontal',
                        filePath: _dniFrontPath,
                        onChanged: (p) => setState(() => _dniFrontPath = p),
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: DocumentPhotoPicker(
                        title: 'DNI Reverso',
                        filePath: _dniBackPath,
                        onChanged: (p) => setState(() => _dniBackPath = p),
                      ),
                    ),
                  ],
                ),

                const SizedBox(height: 24),
                Row(
                  children: [
                    Checkbox(
                      value: _acceptTerms,
                      activeColor: AppColors.primary,
                      onChanged: (v) => setState(() => _acceptTerms = v ?? false),
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: RichText(
                        text: TextSpan(
                          style: Theme.of(context).textTheme.bodySmall,
                          children: const [
                            TextSpan(text: 'Declaro ser mayor de edad y acepto los '),
                            TextSpan(
                              text: 'Términos y Condiciones',
                              style: TextStyle(color: AppColors.primary, fontWeight: FontWeight.w600),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 28),
                JypButton(
                  label: 'Crear cuenta y Recibir Código',
                  isLoading: _isLoading,
                  onPressed: _acceptTerms
                      ? () async {
                          if (!_formKey.currentState!.validate()) return;
                          if (_birthDate == null || !_isAdult) {
                            ScaffoldMessenger.of(context).showSnackBar(
                              const SnackBar(
                                content: Text('Indica tu fecha de nacimiento (debes ser mayor de edad)'),
                              ),
                            );
                            return;
                          }
                          if (_dniFrontPath == null || _dniBackPath == null) {
                            ScaffoldMessenger.of(context).showSnackBar(
                              const SnackBar(content: Text('Por favor adjunta ambas fotos de tu DNI')),
                            );
                            return;
                          }
                          setState(() => _isLoading = true);
                          final email = _emailController.text.trim();
                          final ok = await ref
                              .read(authProvider.notifier)
                              .registerClient(
                                fullName: _nameController.text.trim(),
                                email: email,
                                phone: _phoneController.text.trim(),
                                password: _passwordController.text,
                                address: '',
                                birthDate: _birthDateIso!,
                                dni: _dniController.text.trim(),
                                documents: IdentityDocuments(
                                  dniFrontPath: _dniFrontPath,
                                  dniBackPath: _dniBackPath,
                                ),
                              );
                          setState(() => _isLoading = false);
                          if (mounted && ok) {
                            context.push('/verify-code?email=$email');
                          } else if (mounted) {
                            ScaffoldMessenger.of(context).showSnackBar(
                              SnackBar(
                                content: Text(
                                  ref.read(authProvider).error ?? 'No se pudo registrar',
                                ),
                              ),
                            );
                          }
                        }
                      : null,
                ),
                const SizedBox(height: 12),
                Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    Text(
                      '¿Ya tienes cuenta?',
                      style: Theme.of(context).textTheme.bodyMedium,
                    ),
                    TextButton(
                      onPressed: () => context.go('/login'),
                      child: const Text('Iniciar sesión'),
                    ),
                  ],
                ),
                const SizedBox(height: 20),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
