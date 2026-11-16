import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:geocoding/geocoding.dart' as geo;
import 'package:geolocator/geolocator.dart';
import 'package:go_router/go_router.dart';
import '../../application/providers.dart';
import '../../domain/services/models/service_models.dart';
import '../../theme/app_theme.dart';
import '../../widgets/common_widgets.dart';

class ServiceRequestScreen extends ConsumerStatefulWidget {
  const ServiceRequestScreen({super.key});

  @override
  ConsumerState<ServiceRequestScreen> createState() => _ServiceRequestScreenState();
}

class _ServiceRequestScreenState extends ConsumerState<ServiceRequestScreen> {
  final _formKey = GlobalKey<FormState>();
  final _titleController = TextEditingController();
  final _descriptionController = TextEditingController();
  final _budgetController = TextEditingController();
  final _addressController = TextEditingController();

  ServiceCategory? _selectedCategory;

  /// Lugares guardados del cliente (GET /services/ubicaciones).
  List<Map<String, dynamic>> _savedLocations = [];
  int? _selectedSavedLocationId;
  bool _locating = false;

  @override
  void initState() {
    super.initState();
    Future.microtask(_loadSavedLocations);
  }

  Future<void> _loadSavedLocations() async {
    try {
      final res = await ref.read(apiClientProvider).get<Map<String, dynamic>>('/services/ubicaciones');
      final list = (res.data?['ubicaciones'] as List?) ?? [];
      if (mounted) {
        setState(() {
          _savedLocations = list.map((e) => Map<String, dynamic>.from(e as Map)).toList();
        });
      }
    } catch (_) {
      /* Sin conexión o endpoint no disponible: se oculta el selector. */
    }
  }

  /// Rellena la dirección desde un lugar guardado.
  void _applySavedLocation(int? id) {
    setState(() => _selectedSavedLocationId = id);
    if (id == null) return;
    final loc = _savedLocations.firstWhere(
      (l) => l['id'] == id,
      orElse: () => const {},
    );
    final direccion = loc['direccion']?.toString() ?? '';
    if (direccion.isNotEmpty) _addressController.text = direccion;
  }

  /// Geolocalización real + geocodificación inversa para llenar la dirección.
  Future<void> _fillCurrentLocation() async {
    setState(() => _locating = true);
    try {
      if (!await Geolocator.isLocationServiceEnabled()) {
        _toast('Activa el GPS del dispositivo e inténtalo de nuevo.');
        return;
      }
      var permission = await Geolocator.checkPermission();
      if (permission == LocationPermission.denied) {
        permission = await Geolocator.requestPermission();
      }
      if (permission == LocationPermission.denied ||
          permission == LocationPermission.deniedForever) {
        _toast('Permiso de ubicación denegado. Escríbe tu dirección manualmente.');
        return;
      }
      final pos = await Geolocator.getCurrentPosition();
      final placemarks = await geo.placemarkFromCoordinates(pos.latitude, pos.longitude);
      if (placemarks.isNotEmpty && mounted) {
        final p = placemarks.first;
        final calle = [p.street, p.subLocality ?? p.locality]
            .where((s) => (s ?? '').toString().isNotEmpty)
            .join(', ');
        setState(() {
          _addressController.text = calle;
          _selectedSavedLocationId = null;
        });
        _toast('Ubicación detectada. Revisa y completa tu dirección.');
      } else {
        _toast('No se pudo resolver la dirección de tu ubicación.');
      }
    } catch (_) {
      _toast('No se pudo obtener tu ubicación. Inténtalo de nuevo.');
    } finally {
      if (mounted) setState(() => _locating = false);
    }
  }

  void _toast(String message) {
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(message)));
  }

  /// Icono por palabra clave del nombre real de la categoría (catálogo del backend).
  IconData _iconForCategory(String nombre) {
    final n = nombre.toLowerCase();
    if (n.contains('laptop') || n.contains('portátil') || n.contains('portatil')) {
      return Icons.laptop_mac_rounded;
    }
    if (n.contains('red') || n.contains('wifi') || n.contains('wi-fi')) {
      return Icons.wifi_rounded;
    }
    if (n.contains('impresora')) return Icons.print_rounded;
    if (n.contains('servidor')) return Icons.dns_rounded;
    if (n.contains('software') || n.contains('programa')) return Icons.terminal_rounded;
    if (n.contains('mantenimiento')) return Icons.build_circle_rounded;
    if (n.contains('cctv') || n.contains('cámara') || n.contains('camara')) {
      return Icons.videocam_rounded;
    }
    return Icons.computer_rounded;
  }

  @override
  void dispose() {
    _titleController.dispose();
    _descriptionController.dispose();
    _budgetController.dispose();
    _addressController.dispose();
    super.dispose();
  }

  void _handleContinue() {
    if (!_formKey.currentState!.validate()) return;
    if (_selectedCategory == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Selecciona la categoría del servicio')),
      );
      return;
    }

    final draft = ServiceRequest(
      id: 'req_${DateTime.now().millisecondsSinceEpoch}',
      clientId: ref.read(authProvider).user?.id ?? '',
      clientName: ref.read(authProvider).user?.fullName ?? '',
      clientPhone: ref.read(authProvider).user?.phone ?? '',
      clientAddress: _addressController.text.trim(),
      title: _titleController.text.trim(),
      category: _selectedCategory!.nombre,
      categoryId: _selectedCategory!.id,
      description: _descriptionController.text.trim(),
      urgency: UrgencyLevel.medium,
      estimatedBudget: double.tryParse(_budgetController.text) ?? 0,
      createdAt: DateTime.now(),
    );

    ref.read(serviceRequestProvider.notifier).setDraft(draft);
    context.push('/client/schedule');
  }

  @override
  Widget build(BuildContext context) {
    final categoriesAsync = ref.watch(serviceCategoriesProvider);

    return Scaffold(
      appBar: const JypAppBar(
        title: 'Solicitud de Servicio IT',
        showBack: true,
      ),
      body: Container(
        decoration: const BoxDecoration(gradient: AppColors.gradientDark),
        child: Form(
          key: _formKey,
          child: ListView(
            padding: const EdgeInsets.all(20),
            children: [
              // Stepper Header
              Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  _buildStepCircle(1, 'Detalles', true),
                  _buildStepDivider(true),
                  _buildStepCircle(2, 'Agenda', false),
                  _buildStepDivider(false),
                  _buildStepCircle(3, 'Resumen', false),
                ],
              ),
              const SizedBox(height: 24),

              // Title Section
              Text(
                'Describe el problema técnico',
                style: Theme.of(context).textTheme.titleLarge?.copyWith(fontWeight: FontWeight.w800),
              ),
              const SizedBox(height: 6),
              Text(
                'Los técnicos certificados de J&P revisarán tu solicitud para postular o enviar contraofertas',
                style: Theme.of(context).textTheme.bodySmall?.copyWith(color: AppColors.textSecondary),
              ),
              const SizedBox(height: 20),

              // Category Selector (catálogo real del backend)
              Text(
                'CATEGORÍA DEL DISPOSITIVO',
                style: Theme.of(context).textTheme.labelSmall?.copyWith(
                      color: AppColors.primary,
                      fontWeight: FontWeight.w700,
                      letterSpacing: 1.1,
                    ),
              ),
              const SizedBox(height: 10),
              categoriesAsync.when(
                loading: () => const Padding(
                  padding: EdgeInsets.symmetric(vertical: 12),
                  child: Center(child: CircularProgressIndicator()),
                ),
                error: (_, __) => const Padding(
                  padding: EdgeInsets.symmetric(vertical: 12),
                  child: Text(
                    'No se pudo cargar el catálogo. Intenta de nuevo.',
                    style: TextStyle(color: AppColors.error, fontSize: 13),
                  ),
                ),
                data: (categories) => Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: categories.map((c) {
                    final isSelected = _selectedCategory?.id == c.id;
                    return ChoiceChip(
                      avatar: Icon(
                        _iconForCategory(c.nombre),
                        size: 18,
                        color: isSelected ? const Color(0xFF001A00) : AppColors.textSecondary,
                      ),
                      label: Text(c.nombre),
                      selected: isSelected,
                      onSelected: (val) {
                        if (val) setState(() => _selectedCategory = c);
                      },
                      selectedColor: AppColors.primary,
                      backgroundColor: AppColors.surface1,
                      labelStyle: TextStyle(
                        color: isSelected ? const Color(0xFF001A00) : AppColors.textPrimary,
                        fontWeight: isSelected ? FontWeight.w700 : FontWeight.w500,
                        fontSize: 13,
                      ),
                    );
                  }).toList(),
                ),
              ),
              const SizedBox(height: 20),

              // Title field
              JypTextField(
                label: 'Título del Problema',
                hint: 'Ej: Laptop se apaga sola al renderizar o jugar',
                controller: _titleController,
                prefixIcon: Icons.title_rounded,
                validator: (v) {
                  if (v == null || v.trim().isEmpty) return 'Ingresa un título descriptivo';
                  return null;
                },
              ),
              const SizedBox(height: 16),

              // Description
              JypTextField(
                label: 'Descripción Detallada del Fallo',
                hint: 'Explica qué ocurre, desde cuándo y si emite algún pitido o pantalla azul...',
                controller: _descriptionController,
                maxLines: 4,
                validator: (v) {
                  if (v == null || v.trim().length < 10) return 'Por favor describe el fallo con más detalle';
                  return null;
                },
              ),
              const SizedBox(height: 20),

              // La urgencia se define con la fecha y franja horaria elegidas en la agenda.

              // Estimated Budget & Address
              Row(
                children: [
                  Expanded(
                    flex: 2,
                    child: JypTextField(
                      label: 'Presupuesto Estimado (S/.)',
                      hint: 'Ej: 80.00',
                      controller: _budgetController,
                      keyboardType: const TextInputType.numberWithOptions(decimal: true),
                      prefixIcon: Icons.monetization_on_outlined,
                      validator: (v) {
                        if (v == null || double.tryParse(v) == null) return 'Monto válido';
                        final val = double.tryParse(v) ?? 0;
                        if (val < 35.0) return 'Mínimo S/. 35.00 (Tarifa regulada)';
                        if (val > 1000.0) return 'Máximo S/. 1,000.00';
                        return null;
                      },
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    flex: 3,
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        if (_savedLocations.isNotEmpty) ...[
                          DropdownButtonFormField<int>(
                            value: _selectedSavedLocationId,
                            isExpanded: true,
                            decoration: InputDecoration(
                              labelText: 'Mis lugares guardados',
                              labelStyle: const TextStyle(color: AppColors.textMuted, fontSize: 12),
                              filled: true,
                              fillColor: AppColors.bgInput,
                              border: OutlineInputBorder(borderRadius: BorderRadius.circular(8)),
                              contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                            ),
                            dropdownColor: AppColors.surface2,
                            style: const TextStyle(color: AppColors.textPrimary, fontSize: 13),
                            hint: const Text('Elegir dirección guardada…',
                                style: TextStyle(color: AppColors.textMuted, fontSize: 13)),
                            items: [
                              const DropdownMenuItem<int>(
                                value: null,
                                child: Text('Escribir otra dirección',
                                    style: TextStyle(fontSize: 13)),
                              ),
                              ..._savedLocations.map((l) {
                                final principal = l['es_principal'] == true || l['es_principal'] == 1;
                                return DropdownMenuItem<int>(
                                  value: l['id'] as int,
                                  child: Text(
                                    '${l['etiqueta']} — ${l['direccion']}${principal ? ' ★' : ''}',
                                    overflow: TextOverflow.ellipsis,
                                    style: const TextStyle(fontSize: 13),
                                  ),
                                );
                              }),
                            ],
                            onChanged: _applySavedLocation,
                          ),
                          const SizedBox(height: 8),
                        ],
                        JypTextField(
                          label: 'Dirección de Atención',
                          hint: 'Ej: Av. Larco 743, Dpto 402, Miraflores',
                          controller: _addressController,
                          prefixIcon: Icons.location_on_outlined,
                          validator: (v) {
                            if (v == null || v.trim().isEmpty) return 'Indica tu dirección';
                            return null;
                          },
                        ),
                        const SizedBox(height: 8),
                        OutlinedButton.icon(
                          onPressed: _locating ? null : _fillCurrentLocation,
                          icon: _locating
                              ? const SizedBox(
                                  width: 14,
                                  height: 14,
                                  child: CircularProgressIndicator(strokeWidth: 2),
                                )
                              : const Icon(Icons.my_location_rounded, size: 16),
                          label: Text(_locating ? 'Ubicando…' : 'Usar mi ubicación actual'),
                          style: OutlinedButton.styleFrom(
                            foregroundColor: AppColors.primary,
                            side: const BorderSide(color: AppColors.primary),
                            padding: const EdgeInsets.symmetric(vertical: 10),
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 30),

              // Submit Button
              JypButton(
                label: 'Continuar a Agenda',
                icon: Icons.arrow_forward_rounded,
                onPressed: _handleContinue,
              ),
              const SizedBox(height: 40),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildStepCircle(int step, String label, bool active) {
    return Column(
      children: [
        CircleAvatar(
          radius: 16,
          backgroundColor: active ? AppColors.primary : AppColors.surface2,
          child: Text(
            '$step',
            style: TextStyle(
              color: active ? const Color(0xFF001A00) : AppColors.textMuted,
              fontWeight: FontWeight.bold,
              fontSize: 13,
            ),
          ),
        ),
        const SizedBox(height: 4),
        Text(
          label,
          style: TextStyle(
            fontSize: 11,
            color: active ? AppColors.primary : AppColors.textMuted,
            fontWeight: active ? FontWeight.w700 : FontWeight.w500,
          ),
        ),
      ],
    );
  }

  Widget _buildStepDivider(bool active) {
    return Container(
      width: 40,
      height: 2,
      margin: const EdgeInsets.only(bottom: 16, left: 6, right: 6),
      color: active ? AppColors.primary : AppColors.border,
    );
  }
}
