import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../application/providers.dart';
import '../../theme/app_theme.dart';
import '../../widgets/common_widgets.dart';

class RegisterBranchScreen extends ConsumerStatefulWidget {
  const RegisterBranchScreen({super.key});

  @override
  ConsumerState<RegisterBranchScreen> createState() => _RegisterBranchScreenState();
}

class _RegisterBranchScreenState extends ConsumerState<RegisterBranchScreen> {
  final _formKey = GlobalKey<FormState>();
  final _nameController = TextEditingController();
  final _rucController = TextEditingController();
  final _emailController = TextEditingController();
  final _phoneController = TextEditingController();
  final _addressController = TextEditingController();
  final _districtController = TextEditingController(text: 'Miraflores');
  final _passwordController = TextEditingController();

  bool _isLoading = false;
  String? _facadePhotoPath;
  String? _licensePath;

  @override
  void dispose() {
    _nameController.dispose();
    _rucController.dispose();
    _emailController.dispose();
    _phoneController.dispose();
    _addressController.dispose();
    _districtController.dispose();
    _passwordController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: const JypAppBar(
        title: 'Registro de Tienda / Sucursal',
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
                Text('Registrar Sucursal Externa', style: Theme.of(context).textTheme.displaySmall),
                const SizedBox(height: 8),
                Text(
                  'Publica tu catálogo de productos, vende con Culqi y atiende servicios con tus propios técnicos de planta.',
                  style: Theme.of(context).textTheme.bodyMedium,
                ),
                const SizedBox(height: 28),

                const SectionHeader(title: '1. Datos de la Empresa y Ubicación'),
                const SizedBox(height: 12),
                JypTextField(
                  label: 'Nombre comercial de la Tienda / Sucursal',
                  controller: _nameController,
                  prefixIcon: Icons.store_rounded,
                  validator: (v) => v == null || v.isEmpty ? 'Requerido' : null,
                ),
                const SizedBox(height: 14),
                JypTextField(
                  label: 'Número de RUC (11 dígitos)',
                  controller: _rucController,
                  keyboardType: TextInputType.number,
                  prefixIcon: Icons.business_rounded,
                  validator: (v) => v == null || v.length != 11 ? 'RUC debe tener 11 dígitos' : null,
                ),
                const SizedBox(height: 14),
                JypTextField(
                  label: 'Correo de contacto corporativo',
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
                        label: 'Teléfono de atención',
                        controller: _phoneController,
                        keyboardType: TextInputType.phone,
                        prefixIcon: Icons.phone_outlined,
                        validator: (v) => v == null || v.length < 7 ? 'Requerido' : null,
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      flex: 4,
                      child: JypTextField(
                        label: 'Distrito',
                        controller: _districtController,
                        prefixIcon: Icons.map_outlined,
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 14),
                JypTextField(
                  label: 'Dirección física del local',
                  controller: _addressController,
                  prefixIcon: Icons.location_on_outlined,
                  validator: (v) => v == null || v.isEmpty ? 'Dirección requerida' : null,
                ),
                const SizedBox(height: 14),
                JypTextField(
                  label: 'Contraseña para panel administrativo',
                  controller: _passwordController,
                  obscureText: true,
                  prefixIcon: Icons.lock_outline,
                  validator: (v) => v == null || v.length < 6 ? 'Mínimo 6 caracteres' : null,
                ),
                const SizedBox(height: 24),

                const SectionHeader(title: '2. Evidencia Física y Legal'),
                const SizedBox(height: 8),
                Text(
                  'El Administrador Central de J&P validará estos archivos en su panel Web:',
                  style: Theme.of(context).textTheme.bodySmall,
                ),
                const SizedBox(height: 12),
                Row(
                  children: [
                    Expanded(
                      child: DocumentPhotoPicker(
                        title: 'Foto de Fachada',
                        filePath: _facadePhotoPath,
                        onChanged: (p) => setState(() => _facadePhotoPath = p),
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: DocumentPhotoPicker(
                        title: 'Licencia / Ficha RUC',
                        filePath: _licensePath,
                        onChanged: (p) => setState(() => _licensePath = p),
                      ),
                    ),
                  ],
                ),

                const SizedBox(height: 36),
                JypButton(
                  label: 'Enviar Solicitud de Sucursal',
                  isLoading: _isLoading,
                  onPressed: () async {
                    if (!_formKey.currentState!.validate()) return;
                    if (_facadePhotoPath == null || _licensePath == null) {
                      ScaffoldMessenger.of(context).showSnackBar(
                        const SnackBar(
                          content: Text('Adjunta la foto de fachada y la licencia de funcionamiento'),
                        ),
                      );
                      return;
                    }
                    setState(() => _isLoading = true);
                    final email = _emailController.text.trim();
                    final ok = await ref
                        .read(authProvider.notifier)
                        .registerBranch(
                          storeName: _nameController.text.trim(),
                          email: email,
                          phone: _phoneController.text.trim(),
                          password: _passwordController.text,
                          address: _addressController.text.trim(),
                          managerName: _nameController.text.trim(),
                          ruc: _rucController.text.trim(),
                          district: _districtController.text.trim(),
                          facadePhotoPath: _facadePhotoPath,
                          licensePath: _licensePath,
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
                  },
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
