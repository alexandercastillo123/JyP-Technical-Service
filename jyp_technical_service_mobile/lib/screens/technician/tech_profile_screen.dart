import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../application/providers.dart';
import '../../theme/app_theme.dart';
import '../../widgets/common_widgets.dart';

class TechProfileScreen extends ConsumerStatefulWidget {
  const TechProfileScreen({super.key});

  @override
  ConsumerState<TechProfileScreen> createState() => _TechProfileScreenState();
}

class _TechProfileScreenState extends ConsumerState<TechProfileScreen> {
  final _formKey = GlobalKey<FormState>();
  late TextEditingController _nameController;
  late TextEditingController _phoneController;
  late TextEditingController _rateController;
  late TextEditingController _bioController;
  double _coverageKm = 15.0;
  bool _isSaving = false;

  // New certificate modal fields
  final _certTitleController = TextEditingController();
  final _certInstController = TextEditingController();
  AcademicPrestige _selectedCertPrestige = AcademicPrestige.highPrestige;

  @override
  void initState() {
    super.initState();
    final user = ref.read(authProvider).user;
    _nameController = TextEditingController(text: user?.fullName ?? '');
    _phoneController = TextEditingController(text: user?.phone ?? '');
    _rateController = TextEditingController(
        text: (user?.baseHourlyRate ?? 45.0).toStringAsFixed(0));
    _bioController = TextEditingController(text: user?.empiricalBio ?? '');
  }

  @override
  void dispose() {
    _nameController.dispose();
    _phoneController.dispose();
    _rateController.dispose();
    _bioController.dispose();
    _certTitleController.dispose();
    _certInstController.dispose();
    super.dispose();
  }

  Future<void> _saveProfile() async {
    if (!_formKey.currentState!.validate()) return;
    final currentUser = ref.read(authProvider).user;
    if (currentUser == null) return;

    setState(() => _isSaving = true);
    final updated = currentUser.copyWith(
      fullName: _nameController.text.trim(),
      phone: _phoneController.text.trim(),
      baseHourlyRate: double.tryParse(_rateController.text) ?? 45.0,
      empiricalBio: _bioController.text.trim(),
    );

    final ok = await ref.read(authProvider.notifier).updateProfile(updated);
    setState(() => _isSaving = false);

    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(ok
            ? 'Perfil técnico actualizado con éxito.'
            : 'No se pudo guardar el perfil.'),
        backgroundColor: ok ? AppColors.primary : AppColors.error,
      ),
    );
  }

  Future<void> _submitCertificate(BuildContext ctx) async {
    if (_certTitleController.text.trim().isEmpty ||
        _certInstController.text.trim().isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Por favor completa título e institución.')),
      );
      return;
    }

    final api = ref.read(apiClientProvider);
    try {
      await api.post<Map<String, dynamic>>(
        '/technicians/certificates',
        data: {
          'titulo': _certTitleController.text.trim(),
          'institucion': _certInstController.text.trim(),
          'nivel_prestigio': _selectedCertPrestige == AcademicPrestige.highPrestige
              ? 'ALTO_PRESTIGIO'
              : 'OTRO_INSTITUTO',
        },
      );
      if (!mounted) return;
      Navigator.pop(ctx);
      setState(() {});
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Certificado enviado a cola de revisión del Admin.'),
          backgroundColor: AppColors.primary,
        ),
      );
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('No se pudo enviar el certificado: $e')),
      );
    }
  }

  void _showAddCertificateDialog() {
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
                    'Subir Nueva Acreditación',
                    style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: Colors.white),
                  ),
                  IconButton(
                    icon: const Icon(Icons.close, color: AppColors.textMuted),
                    onPressed: () => Navigator.pop(ctx),
                  ),
                ],
              ),
              const SizedBox(height: 12),
              const Text(
                'Los certificados entran en estado PENDIENTE y son revisados por el Administrador en la plataforma Web.',
                style: TextStyle(color: AppColors.textSecondary, fontSize: 13),
              ),
              const SizedBox(height: 16),
              JypTextField(
                label: 'Título de la Certificación',
                controller: _certTitleController,
                hint: 'Ej. Técnico Especialista en Placas Madre',
              ),
              const SizedBox(height: 12),
              JypTextField(
                label: 'Institución Emisora',
                controller: _certInstController,
                hint: 'Ej. SENATI, TECSUP, CIBERTEC',
              ),
              const SizedBox(height: 16),
              const Text(
                'Categoría de Prestigio',
                style: TextStyle(color: AppColors.textMuted, fontSize: 13, fontWeight: FontWeight.bold),
              ),
              const SizedBox(height: 8),
              Row(
                children: [
                  Expanded(
                    child: ChoiceChip(
                      label: const Text('Alto Prestigio'),
                      selected: _selectedCertPrestige == AcademicPrestige.highPrestige,
                      selectedColor: AppColors.primary,
                      onSelected: (val) {
                        if (val) setModalState(() => _selectedCertPrestige = AcademicPrestige.highPrestige);
                      },
                    ),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: ChoiceChip(
                      label: const Text('Otro Instituto'),
                      selected: _selectedCertPrestige == AcademicPrestige.otherInstitute,
                      selectedColor: AppColors.primary,
                      onSelected: (val) {
                        if (val) setModalState(() => _selectedCertPrestige = AcademicPrestige.otherInstitute);
                      },
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 20),
              JypButton(
                label: 'Enviar Certificado a Revisión',
                onPressed: () => _submitCertificate(ctx),
              ),
            ],
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final user = ref.watch(authProvider).user;
    if (user == null) {
      return const Scaffold(body: Center(child: CircularProgressIndicator()));
    }
    final certificates = user.certificates;

    String prestigeLabel = 'Empírico / Por Oficio';
    Color prestigeColor = AppColors.warning;
    if (user.academicPrestige == AcademicPrestige.highPrestige) {
      prestigeLabel = 'Alto Prestigio (SENATI / UNI / TECSUP)';
      prestigeColor = AppColors.primary;
    } else if (user.academicPrestige == AcademicPrestige.otherInstitute) {
      prestigeLabel = 'Instituto Técnico Acreditado';
      prestigeColor = AppColors.info;
    }

    return Scaffold(
      appBar: JypAppBar(
        title: 'Mi Perfil de Técnico',
        actions: [
          IconButton(
            icon: const Icon(Icons.logout, color: AppColors.error),
            tooltip: 'Cerrar Sesión',
            onPressed: () {
              ref.read(authProvider.notifier).logout();
              context.go('/login');
            },
          ),
        ],
      ),
      body: Container(
        decoration: const BoxDecoration(gradient: AppColors.gradientDark),
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(20),
          child: Form(
            key: _formKey,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Center(
                  child: Column(
                    children: [
                      Stack(
                        children: [
                          CircleAvatar(
                            radius: 46,
                            backgroundColor: AppColors.primary.withOpacity(0.2),
                            backgroundImage: user.avatarUrl != null ? NetworkImage(user.avatarUrl!) : null,
                            child: user.avatarUrl == null
                                ? const Icon(Icons.person, size: 48, color: AppColors.primary)
                                : null,
                          ),
                          Positioned(
                            bottom: 0,
                            right: 0,
                            child: Container(
                              padding: const EdgeInsets.all(6),
                              decoration: const BoxDecoration(
                                color: AppColors.primary,
                                shape: BoxShape.circle,
                              ),
                              child: const Icon(Icons.verified, size: 18, color: Color(0xFF001A00)),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 12),
                      Text(
                        user.fullName,
                        style: const TextStyle(fontSize: 20, fontWeight: FontWeight.bold, color: Colors.white),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        user.email,
                        style: const TextStyle(color: AppColors.textMuted, fontSize: 13),
                      ),
                      const SizedBox(height: 8),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
                        decoration: BoxDecoration(
                          color: prestigeColor.withOpacity(0.15),
                          borderRadius: BorderRadius.circular(20),
                          border: Border.all(color: prestigeColor),
                        ),
                        child: Text(
                          prestigeLabel,
                          style: TextStyle(color: prestigeColor, fontSize: 11, fontWeight: FontWeight.bold),
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 24),

                const SectionHeader(title: 'Datos Personales'),
                const SizedBox(height: 12),
                JypTextField(
                  label: 'Nombre Completo',
                  controller: _nameController,
                  prefixIcon: Icons.badge_outlined,
                  validator: (v) => v == null || v.isEmpty ? 'Requerido' : null,
                ),
                const SizedBox(height: 14),
                JypTextField(
                  label: 'Teléfono Móvil',
                  controller: _phoneController,
                  prefixIcon: Icons.phone_outlined,
                  keyboardType: TextInputType.phone,
                  validator: (v) => v == null || v.isEmpty ? 'Requerido' : null,
                ),
                const SizedBox(height: 14),
                JypTextField(
                  label: 'Tarifa Base Referencial (S/.)',
                  controller: _rateController,
                  prefixIcon: Icons.monetization_on_outlined,
                  keyboardType: TextInputType.number,
                ),
                const SizedBox(height: 20),

                const SectionHeader(title: 'Radio de Cobertura de Despacho'),
                const SizedBox(height: 8),
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    const Text('Radio máximo de atención:', style: TextStyle(color: AppColors.textSecondary)),
                    Text(
                      '${_coverageKm.toInt()} km',
                      style: const TextStyle(color: AppColors.primary, fontWeight: FontWeight.bold),
                    ),
                  ],
                ),
                Slider(
                  value: _coverageKm,
                  min: 5,
                  max: 30,
                  divisions: 5,
                  activeColor: AppColors.primary,
                  inactiveColor: AppColors.bgCard,
                  label: '${_coverageKm.toInt()} km',
                  onChanged: (v) => setState(() => _coverageKm = v),
                ),
                const SizedBox(height: 20),

                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    const SectionHeader(title: 'Certificados & Diplomas'),
                    TextButton.icon(
                      onPressed: _showAddCertificateDialog,
                      icon: const Icon(Icons.add, size: 16, color: AppColors.primary),
                      label: const Text('Agregar', style: TextStyle(color: AppColors.primary)),
                    ),
                  ],
                ),
                const SizedBox(height: 8),
                if (certificates.isEmpty)
                  Container(
                    width: double.infinity,
                    padding: const EdgeInsets.all(16),
                    decoration: BoxDecoration(
                      color: AppColors.bgCard,
                      borderRadius: BorderRadius.circular(12),
                    ),
                    child: const Text(
                      'No tienes certificados adjuntos. Tu perfil opera como Técnico Empírico / Por Oficio.',
                      style: TextStyle(color: AppColors.textMuted, fontSize: 13),
                    ),
                  )
                else
                  ...certificates.map(
                    (cert) => Container(
                      margin: const EdgeInsets.only(bottom: 10),
                      padding: const EdgeInsets.all(14),
                      decoration: BoxDecoration(
                        color: AppColors.bgCard,
                        borderRadius: BorderRadius.circular(14),
                        border: Border.all(
                          color: cert.isApproved ? AppColors.primary.withOpacity(0.3) : AppColors.warning.withOpacity(0.3),
                        ),
                      ),
                      child: Row(
                        children: [
                          Icon(
                            cert.isApproved ? Icons.verified_user : Icons.pending_actions,
                            color: cert.isApproved ? AppColors.primary : AppColors.warning,
                            size: 28,
                          ),
                          const SizedBox(width: 12),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  cert.title,
                                  style: const TextStyle(fontWeight: FontWeight.bold, color: Colors.white, fontSize: 14),
                                ),
                                const SizedBox(height: 2),
                                Text(
                                  cert.institution,
                                  style: const TextStyle(color: AppColors.textSecondary, fontSize: 12),
                                ),
                              ],
                            ),
                          ),
                          StatusBadge(
                            label: cert.isApproved ? 'Aprobado' : 'Pendiente',
                            color: cert.isApproved ? AppColors.primary : AppColors.warning,
                          ),
                        ],
                      ),
                    ),
                  ),

                const SizedBox(height: 20),
                const SectionHeader(title: 'Reseña Profesional & Experiencia'),
                const SizedBox(height: 8),
                JypTextField(
                  label: 'Descripción de Experiencia Técnica',
                  controller: _bioController,
                  maxLines: 4,
                  hint: 'Ej. 7 años reparando laptops en Wilson, especialista en microelectrónica y MacBooks...',
                ),

                const SizedBox(height: 32),
                JypButton(
                  label: 'Guardar Cambios de Perfil',
                  isLoading: _isSaving,
                  onPressed: _saveProfile,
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
