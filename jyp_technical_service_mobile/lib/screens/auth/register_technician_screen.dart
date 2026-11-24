import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../application/providers.dart';
import '../../core/utils/formatters.dart';
import '../../domain/auth/repositories/auth_repository.dart';
import '../../theme/app_theme.dart';
import '../../widgets/common_widgets.dart';

class RegisterTechnicianScreen extends ConsumerStatefulWidget {
  const RegisterTechnicianScreen({super.key});

  @override
  ConsumerState<RegisterTechnicianScreen> createState() => _RegisterTechnicianScreenState();
}

class _RegisterTechnicianScreenState extends ConsumerState<RegisterTechnicianScreen> {
  final _formKey = GlobalKey<FormState>();
  final _nameController = TextEditingController();
  final _emailController = TextEditingController();
  final _phoneController = TextEditingController();
  final _dniController = TextEditingController();
  final _passwordController = TextEditingController();

  // Acreditación y Certificados
  AcademicPrestige _selectedPrestige = AcademicPrestige.highPrestige;
  final _institutionController = TextEditingController(text: 'SENATI');
  final _certificateTitleController = TextEditingController(text: 'Técnico en Soporte y Redes');
  final _empiricalBioController = TextEditingController();
  final _baseRateController = TextEditingController(text: '50.00');

  DateTime? _birthDate;
  String? _dniFrontPath;
  String? _dniBackPath;
  String? _certificatePath;
  final Set<int> _selectedSpecialtyIds = {};
  bool _isLoading = false;

  @override
  void dispose() {
    _nameController.dispose();
    _emailController.dispose();
    _phoneController.dispose();
    _dniController.dispose();
    _passwordController.dispose();
    _institutionController.dispose();
    _certificateTitleController.dispose();
    _empiricalBioController.dispose();
    _baseRateController.dispose();
    super.dispose();
  }

  bool get _isEmpirical => _selectedPrestige == AcademicPrestige.empirical;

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

  Future<void> _submit() async {
    if (!_formKey.currentState!.validate()) return;
    if (_birthDate == null || !_isAdult) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Indica tu fecha de nacimiento (debes ser mayor de edad)')),
      );
      return;
    }
    if (_dniFrontPath == null || _dniBackPath == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Por favor adjunta las fotos de tu DNI')),
      );
      return;
    }
    if (!_isEmpirical && _certificatePath == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Adjunta el certificado que acredita tu nivel')),
      );
      return;
    }
    if (_selectedSpecialtyIds.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Selecciona al menos una especialidad')),
      );
      return;
    }
    setState(() => _isLoading = true);
    final email = _emailController.text.trim();
    final ok = await ref
        .read(authProvider.notifier)
        .registerTechnician(
          fullName: _nameController.text.trim(),
          email: email,
          phone: _phoneController.text.trim(),
          password: _passwordController.text,
          dniRuc: _dniController.text.trim(),
          birthDate: _birthDateIso!,
          prestige: _selectedPrestige,
          specializationIds: _selectedSpecialtyIds.toList(),
          institution: _institutionController.text.trim(),
          certificateTitle: _certificateTitleController.text.trim(),
          empiricalBio: _empiricalBioController.text.trim(),
          baseRate: double.tryParse(_baseRateController.text.trim()),
          documents: IdentityDocuments(
            dniFrontPath: _dniFrontPath,
            dniBackPath: _dniBackPath,
          ),
          certificatePath: _certificatePath,
        );
    setState(() => _isLoading = false);
    if (mounted && ok) {
      context.push('/verify-code?email=$email');
    } else if (mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(ref.read(authProvider).error ?? 'No se pudo registrar')),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final specialtiesAsync = ref.watch(specialtiesCatalogProvider);

    return Scaffold(
      appBar: const JypAppBar(
        title: 'Registro de Técnico',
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
                Text('Únete como Técnico IT', style: Theme.of(context).textTheme.displaySmall),
                const SizedBox(height: 8),
                Text(
                  'Postula a solicitudes con el modelo inDrive, fija tus tarifas y aumenta tus ingresos.',
                  style: Theme.of(context).textTheme.bodyMedium,
                ),
                const SizedBox(height: 28),

                // ── 1. Datos Personales y DNI ──
                const SectionHeader(title: '1. Datos Personales y DNI'),
                const SizedBox(height: 12),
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
                  validator: (v) => v == null || !v.contains('@') ? 'Correo inválido' : null,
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
                const SizedBox(height: 16),

                // Subida de DNI
                Text(
                  'Fotos del Documento de Identidad (Verificación de mayoría de edad)',
                  style: Theme.of(context).textTheme.labelMedium?.copyWith(color: AppColors.textSecondary),
                ),
                const SizedBox(height: 10),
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
                        title: 'DNI Dorsal',
                        filePath: _dniBackPath,
                        onChanged: (p) => setState(() => _dniBackPath = p),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 28),

                // ── 2. Acreditación Profesional y Certificados ──
                const SectionHeader(title: '2. Nivel de Acreditación y Certificados'),
                const SizedBox(height: 8),
                Text(
                  'El Administrador en la Web verificará tu expediente para darte de alta.',
                  style: Theme.of(context).textTheme.bodySmall,
                ),
                const SizedBox(height: 14),

                _buildPrestigeOption(
                  prestige: AcademicPrestige.highPrestige,
                  title: 'Certificado de Alto Prestigio',
                  badge: 'Prioridad Alta',
                  badgeColor: AppColors.primary,
                  subtitle: 'SENATI, UNMSM, UNI, CIBERTEC, TECSUP. Validación prioritaria rápida.',
                ),
                const SizedBox(height: 10),
                _buildPrestigeOption(
                  prestige: AcademicPrestige.otherInstitute,
                  title: 'Otro Instituto o Centro Técnico',
                  badge: 'Revisión Extendida',
                  badgeColor: AppColors.warning,
                  subtitle: 'Institutos locales, cursos o academias. Evaluación estándar de validez.',
                ),
                const SizedBox(height: 10),
                _buildPrestigeOption(
                  prestige: AcademicPrestige.empirical,
                  title: 'Empírico / Por Oficio (Sin Certificado)',
                  badge: 'Evaluación Manual',
                  badgeColor: AppColors.info,
                  subtitle: 'Sin título formal. Requiere explicación detallada de trayectoria y experiencia.',
                ),
                const SizedBox(height: 16),

                // Campos condicionales según nivel seleccionado
                if (!_isEmpirical) ...[
                  JypTextField(
                    label: 'Institución emisora (ej. SENATI)',
                    controller: _institutionController,
                    prefixIcon: Icons.school_outlined,
                  ),
                  const SizedBox(height: 12),
                  JypTextField(
                    label: 'Título de la Certificación',
                    controller: _certificateTitleController,
                    prefixIcon: Icons.workspace_premium_outlined,
                  ),
                  const SizedBox(height: 12),
                  DocumentPhotoPicker(
                    title: 'Certificado (foto)',
                    filePath: _certificatePath,
                    onChanged: (p) => setState(() => _certificatePath = p),
                  ),
                ] else ...[
                  Text(
                    'Caja Explicativa de Experiencia Práctica:',
                    style: Theme.of(context).textTheme.titleSmall,
                  ),
                  const SizedBox(height: 6),
                  TextFormField(
                    controller: _empiricalBioController,
                    maxLines: 4,
                    decoration: InputDecoration(
                      hintText: 'Ej: Soy técnico de computadoras desde los 17 años en Wilson CompuPlaza, con más de 8 años armando PCs gamer y haciendo microsoldadura...',
                      hintStyle: const TextStyle(fontSize: 13, color: AppColors.textMuted),
                      filled: true,
                      fillColor: AppColors.surface1,
                      border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
                    ),
                    validator: (v) => v == null || v.trim().length < 20
                        ? 'Por favor detalla tu experiencia (mínimo 20 caracteres)'
                        : null,
                  ),
                ],

                const SizedBox(height: 28),

                // ── 3. Especialidades y Tarifa Base para el Algoritmo ──
                const SectionHeader(title: '3. Especialidades y Tarifa Base para el Algoritmo'),
                const SizedBox(height: 8),
                Text(
                  'Tus precios declarados ayudan al algoritmo a calcular cotizaciones justas en tu zona.',
                  style: Theme.of(context).textTheme.bodySmall,
                ),
                const SizedBox(height: 14),
                JypTextField(
                  label: 'Tarifa base estimada (S/.) por servicio estándar',
                  controller: _baseRateController,
                  keyboardType: TextInputType.number,
                  prefixIcon: Icons.payments_outlined,
                  validator: (v) => v == null || double.tryParse(v) == null ? 'Ingresa un monto válido' : null,
                ),
                const SizedBox(height: 16),
                Text('Especialidades que atiendes:', style: Theme.of(context).textTheme.titleSmall),
                const SizedBox(height: 10),
                specialtiesAsync.when(
                  loading: () => const Padding(
                    padding: EdgeInsets.symmetric(vertical: 12),
                    child: Center(child: CircularProgressIndicator()),
                  ),
                  error: (_, __) => const Padding(
                    padding: EdgeInsets.symmetric(vertical: 8),
                    child: Text(
                      'No se pudo cargar el catálogo de especialidades. Revisa tu conexión.',
                      style: TextStyle(color: AppColors.error, fontSize: 12),
                    ),
                  ),
                  data: (specialties) => Wrap(
                    spacing: 8,
                    runSpacing: 8,
                    children: specialties.map((s) {
                      final selected = _selectedSpecialtyIds.contains(s.id);
                      return FilterChip(
                        label: Text(s.nombre),
                        selected: selected,
                        onSelected: (v) {
                          setState(() {
                            if (v) {
                              _selectedSpecialtyIds.add(s.id);
                            } else {
                              _selectedSpecialtyIds.remove(s.id);
                            }
                          });
                        },
                        selectedColor: AppColors.primarySurface,
                        checkmarkColor: AppColors.primary,
                      );
                    }).toList(),
                  ),
                ),

                const SizedBox(height: 36),

                JypButton(
                  label: 'Enviar Solicitud de Registro',
                  icon: Icons.assignment_turned_in_outlined,
                  isLoading: _isLoading,
                  onPressed: _submit,
                ),
                const SizedBox(height: 20),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildPrestigeOption({
    required AcademicPrestige prestige,
    required String title,
    required String badge,
    required Color badgeColor,
    required String subtitle,
  }) {
    final isSelected = _selectedPrestige == prestige;
    return InkWell(
      onTap: () => setState(() => _selectedPrestige = prestige),
      borderRadius: BorderRadius.circular(12),
      child: Container(
        padding: const EdgeInsets.all(14),
        decoration: BoxDecoration(
          color: isSelected ? AppColors.surface2 : AppColors.surface1,
          borderRadius: BorderRadius.circular(12),
          border: Border.all(
            color: isSelected ? AppColors.primary : AppColors.border,
            width: isSelected ? 1.5 : 1,
          ),
        ),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Radio<AcademicPrestige>(
              value: prestige,
              groupValue: _selectedPrestige,
              activeColor: AppColors.primary,
              onChanged: (val) {
                if (val != null) setState(() => _selectedPrestige = val);
              },
            ),
            const SizedBox(width: 8),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Expanded(
                        child: Text(
                          title,
                          style: TextStyle(
                            fontWeight: FontWeight.bold,
                            fontSize: 14,
                            color: isSelected ? AppColors.primary : AppColors.textPrimary,
                          ),
                        ),
                      ),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                        decoration: BoxDecoration(
                          color: badgeColor.withOpacity(0.15),
                          borderRadius: BorderRadius.circular(6),
                        ),
                        child: Text(
                          badge,
                          style: TextStyle(color: badgeColor, fontSize: 10, fontWeight: FontWeight.bold),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 4),
                  Text(
                    subtitle,
                    style: const TextStyle(fontSize: 12, color: AppColors.textSecondary),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
