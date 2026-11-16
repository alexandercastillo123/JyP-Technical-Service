import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:image_picker/image_picker.dart';

import '../application/providers.dart';
import '../theme/app_theme.dart';

/// Hoja modal para reportar una incidencia contra el técnico asignado.
/// Persiste en POST /incidents (multipart opcional con evidencia).
class ReportIncidentSheet extends ConsumerStatefulWidget {
  final int reportedUserId;
  final int? solicitudId;

  const ReportIncidentSheet({
    super.key,
    required this.reportedUserId,
    this.solicitudId,
  });

  static Future<void> show(BuildContext context, {
    required int reportedUserId,
    int? solicitudId,
  }) {
    return showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: AppColors.bgCard,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
      ),
      builder: (_) => Padding(
        padding: EdgeInsets.only(bottom: MediaQuery.of(context).viewInsets.bottom),
        child: ReportIncidentSheet(
          reportedUserId: reportedUserId,
          solicitudId: solicitudId,
        ),
      ),
    );
  }

  @override
  ConsumerState<ReportIncidentSheet> createState() => _ReportIncidentSheetState();
}

class _ReportIncidentSheetState extends ConsumerState<ReportIncidentSheet> {
  final _descriptionController = TextEditingController();
  final _picker = ImagePicker();
  IncidentType _type = IncidentType.noShow;
  String? _evidencePath;
  bool _isSubmitting = false;

  @override
  void dispose() {
    _descriptionController.dispose();
    super.dispose();
  }

  Future<void> _pickEvidence() async {
    final picked = await _picker.pickImage(source: ImageSource.gallery, imageQuality: 80);
    if (picked != null) setState(() => _evidencePath = picked.path);
  }

  Future<void> _submit() async {
    final description = _descriptionController.text.trim();
    if (description.length < 20) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Describe la incidencia con al menos 20 caracteres.')),
      );
      return;
    }
    setState(() => _isSubmitting = true);
    try {
      await ref.read(incidentRepositoryProvider).reportIncident(
            reportedUserId: widget.reportedUserId,
            solicitudId: widget.solicitudId,
            type: _type,
            description: description,
            evidencePath: _evidencePath,
          );
      if (!mounted) return;
      Navigator.pop(context);
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Incidencia reportada. El administrador la revisará.')),
      );
    } catch (_) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('No se pudo reportar la incidencia. Inténtalo nuevamente.')),
      );
    } finally {
      if (mounted) setState(() => _isSubmitting = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return SafeArea(
      child: SingleChildScrollView(
        padding: const EdgeInsets.fromLTRB(24, 20, 24, 24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                const Icon(Icons.flag_outlined, color: AppColors.error),
                const SizedBox(width: 10),
                Expanded(
                  child: Text(
                    'Reportar incidencia',
                    style: Theme.of(context).textTheme.titleLarge,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 6),
            const Text(
              'El administrador central revisará tu reporte y tomará las medidas correspondientes.',
              style: TextStyle(color: AppColors.textSecondary, fontSize: 13),
            ),
            const SizedBox(height: 16),
            DropdownButtonFormField<IncidentType>(
              initialValue: _type,
              decoration: InputDecoration(
                filled: true,
                fillColor: AppColors.surface1,
                border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
              ),
              dropdownColor: AppColors.bgCardElevated,
              style: const TextStyle(color: AppColors.textPrimary, fontSize: 14),
              items: IncidentType.values
                  .map((t) => DropdownMenuItem(value: t, child: Text(t.label)))
                  .toList(),
              onChanged: (v) => setState(() => _type = v ?? IncidentType.noShow),
            ),
            const SizedBox(height: 14),
            TextFormField(
              controller: _descriptionController,
              maxLines: 4,
              decoration: InputDecoration(
                hintText: 'Describe lo ocurrido (mín. 20 caracteres)...',
                hintStyle: const TextStyle(fontSize: 13, color: AppColors.textMuted),
                filled: true,
                fillColor: AppColors.surface1,
                border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
              ),
            ),
            const SizedBox(height: 12),
            OutlinedButton.icon(
              onPressed: _pickEvidence,
              icon: const Icon(Icons.attach_file, size: 18),
              label: Text(
                _evidencePath == null ? 'Adjuntar evidencia (opcional)' : 'Evidencia adjunta',
                style: const TextStyle(fontSize: 13),
              ),
            ),
            const SizedBox(height: 20),
            SizedBox(
              width: double.infinity,
              child: ElevatedButton(
                style: ElevatedButton.styleFrom(
                  backgroundColor: AppColors.error,
                  foregroundColor: Colors.white,
                  padding: const EdgeInsets.symmetric(vertical: 14),
                ),
                onPressed: _isSubmitting ? null : _submit,
                child: _isSubmitting
                    ? const SizedBox(
                        height: 18,
                        width: 18,
                        child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white),
                      )
                    : const Text('Enviar reporte'),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
