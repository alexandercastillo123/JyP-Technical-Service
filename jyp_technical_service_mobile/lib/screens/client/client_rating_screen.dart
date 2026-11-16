import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../application/providers.dart';
import '../../theme/app_theme.dart';
import '../../widgets/common_widgets.dart';

class ClientRatingScreen extends ConsumerStatefulWidget {
  final String appointmentId;
  final String technicianName;

  const ClientRatingScreen({
    super.key,
    required this.appointmentId,
    required this.technicianName,
  });

  @override
  ConsumerState<ClientRatingScreen> createState() => _ClientRatingScreenState();
}

class _ClientRatingScreenState extends ConsumerState<ClientRatingScreen> {
  int _rating = 5;
  final _commentController = TextEditingController();
  final Set<String> _selectedTags = {};
  bool _isSubmitting = false;
  String? _error;

  @override
  void dispose() {
    _commentController.dispose();
    super.dispose();
  }

  Future<void> _submitRating() async {
    setState(() {
      _isSubmitting = true;
      _error = null;
    });
    try {
      final tags = await ref.read(ratingTagsProvider.future);
      final selectedIds = tags
          .where((t) => _selectedTags.contains(t.nombre))
          .map((t) => t.id)
          .toList();
      await ref.read(ratingRepositoryProvider).rateService(
            solicitudId: int.parse(widget.appointmentId),
            stars: _rating,
            comment: _commentController.text,
            tagIds: selectedIds,
          );

      if (!mounted) return;
      setState(() => _isSubmitting = false);

      showDialog(
        context: context,
        barrierDismissible: false,
        builder: (ctx) => AlertDialog(
          backgroundColor: AppColors.bgCard,
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
          title: const Row(
            children: [
              Icon(Icons.check_circle, color: AppColors.primary, size: 28),
              SizedBox(width: 10),
              Text('¡Gracias por tu opinión!', style: TextStyle(color: Colors.white, fontSize: 18)),
            ],
          ),
          content: Text(
            'Tu calificación de $_rating estrellas ayuda a la comunidad de J&P a mantener un estándar técnico de calidad.',
            style: const TextStyle(color: AppColors.textSecondary, fontSize: 14),
          ),
          actions: [
            ElevatedButton(
              style: ElevatedButton.styleFrom(
                backgroundColor: AppColors.primary,
                foregroundColor: const Color(0xFF001A00),
              ),
              onPressed: () {
                Navigator.pop(ctx);
                context.go('/client');
              },
              child: const Text('Volver al Inicio'),
            ),
          ],
        ),
      );
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _isSubmitting = false;
        _error = 'No se pudo enviar tu calificación. Inténtalo nuevamente.';
      });
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(_error!)),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: JypAppBar(title: 'Calificar Servicio'),
      body: Container(
        decoration: const BoxDecoration(gradient: AppColors.gradientDark),
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(24),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.center,
            children: [
              const SizedBox(height: 10),
              CircleAvatar(
                radius: 44,
                backgroundColor: AppColors.primarySurface,
                child: const Icon(Icons.person, size: 48, color: AppColors.primary),
              ),
              const SizedBox(height: 14),
              Text(
                '¿Cómo fue tu experiencia con ${widget.technicianName}?',
                textAlign: TextAlign.center,
                style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: Colors.white),
              ),
              const SizedBox(height: 6),
              const Text(
                'Tu retroalimentación construye la reputación comunitaria',
                style: TextStyle(color: AppColors.textSecondary, fontSize: 13),
              ),
              const SizedBox(height: 24),

              // Selector de estrellas grandes interactivas
              Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: List.generate(5, (index) {
                  final starIndex = index + 1;
                  return IconButton(
                    iconSize: 42,
                    splashRadius: 28,
                    icon: Icon(
                      starIndex <= _rating ? Icons.star_rounded : Icons.star_outline_rounded,
                      color: starIndex <= _rating ? AppColors.warning : AppColors.textMuted,
                    ),
                    onPressed: () => setState(() => _rating = starIndex),
                  );
                }),
              ),
              const SizedBox(height: 8),
              Text(
                _getRatingDescription(_rating),
                style: TextStyle(
                  color: _rating >= 4 ? AppColors.primary : AppColors.warning,
                  fontWeight: FontWeight.bold,
                  fontSize: 15,
                ),
              ),
              const SizedBox(height: 28),

              // Tags de retroalimentación (catálogo real del backend)
              const Align(
                alignment: Alignment.centerLeft,
                child: Text(
                  '¿Qué destacarías de este especialista?',
                  style: TextStyle(color: Colors.white, fontWeight: FontWeight.bold, fontSize: 14),
                ),
              ),
              const SizedBox(height: 12),
              ref.watch(ratingTagsProvider).when(
                    loading: () => const Padding(
                      padding: EdgeInsets.symmetric(vertical: 10),
                      child: Center(
                        child: SizedBox(
                          height: 20,
                          width: 20,
                          child: CircularProgressIndicator(strokeWidth: 2),
                        ),
                      ),
                    ),
                    error: (_, __) => const SizedBox.shrink(),
                    data: (tags) => Wrap(
                      spacing: 8,
                      runSpacing: 8,
                      children: tags.map((tag) {
                        final isSelected = _selectedTags.contains(tag.nombre);
                        return FilterChip(
                          label: Text(tag.nombre),
                          selected: isSelected,
                          selectedColor: AppColors.primarySurface,
                          checkmarkColor: AppColors.primary,
                          labelStyle: TextStyle(
                            color: isSelected ? AppColors.primary : AppColors.textSecondary,
                            fontWeight: isSelected ? FontWeight.bold : FontWeight.normal,
                            fontSize: 12,
                          ),
                          backgroundColor: AppColors.bgCard,
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(10),
                            side: BorderSide(
                              color: isSelected ? AppColors.primary : Colors.white.withOpacity(0.08),
                            ),
                          ),
                          onSelected: (selected) {
                            setState(() {
                              if (selected) {
                                _selectedTags.add(tag.nombre);
                              } else {
                                _selectedTags.remove(tag.nombre);
                              }
                            });
                          },
                        );
                      }).toList(),
                    ),
                  ),
              const SizedBox(height: 24),

              // Caja de comentarios
              const Align(
                alignment: Alignment.centerLeft,
                child: Text(
                  'Comentario adicional (opcional)',
                  style: TextStyle(color: Colors.white, fontWeight: FontWeight.bold, fontSize: 14),
                ),
              ),
              const SizedBox(height: 10),
              JypTextField(
                label: 'Escribe tu reseña...',
                controller: _commentController,
                maxLines: 4,
                hint: 'Cuéntanos cómo resolvió la avería o si cumplió con los tiempos prometidos...',
              ),
              const SizedBox(height: 32),

              JypButton(
                label: 'Enviar Calificación',
                isLoading: _isSubmitting,
                onPressed: _submitRating,
              ),
              const SizedBox(height: 12),
              TextButton(
                onPressed: () => context.go('/client'),
                child: const Text('Omitir por ahora', style: TextStyle(color: AppColors.textMuted)),
              ),
            ],
          ),
        ),
      ),
    );
  }

  String _getRatingDescription(int rating) {
    switch (rating) {
      case 5:
        return '¡Excelente servicio y profesionalismo!';
      case 4:
        return 'Muy buen trabajo';
      case 3:
        return 'Servicio regular / Aceptable';
      case 2:
        return 'Hubo inconvenientes';
      case 1:
        return 'Mala experiencia';
      default:
        return '';
    }
  }
}
