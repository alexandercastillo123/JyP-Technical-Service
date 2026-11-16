import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../application/providers.dart';
import '../../core/utils/formatters.dart';
import '../../theme/app_theme.dart';
import '../../widgets/common_widgets.dart';

class ClientRequestsScreen extends ConsumerStatefulWidget {
  const ClientRequestsScreen({super.key});

  @override
  ConsumerState<ClientRequestsScreen> createState() => _ClientRequestsScreenState();
}

class _ClientRequestsScreenState extends ConsumerState<ClientRequestsScreen> {
  String _selectedCategory = 'Todos';

  final List<String> _filters = [
    'Todos',
    'Laptop / PC',
    'Redes & Wi-Fi',
    'Software',
    'Impresoras',
  ];

  @override
  Widget build(BuildContext context) {
    final serviceState = ref.watch(serviceRequestProvider);
    final requests = serviceState.requests.where((r) {
      if (_selectedCategory == 'Todos') return true;
      return r.category.toLowerCase().contains(_selectedCategory.toLowerCase());
    }).toList();

    return Scaffold(
      appBar: const JypAppBar(
        title: 'Bolsa de Solicitudes IT',
        showBack: false,
      ),
      body: Container(
        decoration: const BoxDecoration(gradient: AppColors.gradientDark),
        child: Column(
          children: [
            // Filter chips
            Container(
              height: 52,
              padding: const EdgeInsets.symmetric(vertical: 8),
              child: ListView.builder(
                scrollDirection: Axis.horizontal,
                padding: const EdgeInsets.symmetric(horizontal: 16),
                itemCount: _filters.length,
                itemBuilder: (context, i) {
                  final cat = _filters[i];
                  final isSelected = _selectedCategory == cat;
                  return Padding(
                    padding: const EdgeInsets.only(right: 8),
                    child: ChoiceChip(
                      label: Text(cat),
                      selected: isSelected,
                      onSelected: (val) {
                        if (val) setState(() => _selectedCategory = cat);
                      },
                      selectedColor: AppColors.primary,
                      backgroundColor: AppColors.surface1,
                      labelStyle: TextStyle(
                        color: isSelected ? const Color(0xFF001A00) : AppColors.textPrimary,
                        fontWeight: FontWeight.bold,
                        fontSize: 12,
                      ),
                    ),
                  );
                },
              ),
            ),

            // Requests list
            Expanded(
              child: requests.isEmpty
                  ? const Center(
                      child: EmptyState(
                        title: 'No hay solicitudes disponibles',
                        subtitle: 'Cuando los clientes publiquen requerimientos aparecerán aquí en vivo.',
                        icon: Icons.assignment_outlined,
                      ),
                    )
                  : ListView.separated(
                      padding: const EdgeInsets.all(16),
                      itemCount: requests.length,
                      separatorBuilder: (_, __) => const SizedBox(height: 12),
                      itemBuilder: (context, i) {
                        final req = requests[i];
                        return JypCard(
                          padding: const EdgeInsets.all(16),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Row(
                                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                children: [
                                  Container(
                                    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                                    decoration: BoxDecoration(
                                      color: AppColors.surface2,
                                      borderRadius: BorderRadius.circular(6),
                                    ),
                                    child: Text(
                                      req.category,
                                      style: const TextStyle(
                                        color: AppColors.primary,
                                        fontSize: 11,
                                        fontWeight: FontWeight.bold,
                                      ),
                                    ),
                                  ),
                                  Text(
                                    Formatters.formatCurrency(req.estimatedBudget),
                                    style: const TextStyle(
                                      fontFamily: 'Manrope',
                                      color: AppColors.primary,
                                      fontWeight: FontWeight.w800,
                                      fontSize: 16,
                                    ),
                                  ),
                                ],
                              ),
                              const SizedBox(height: 10),
                              Text(
                                req.title,
                                style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 15),
                              ),
                              const SizedBox(height: 6),
                              Text(
                                req.description,
                                style: const TextStyle(color: AppColors.textMuted, fontSize: 13),
                              ),
                              const SizedBox(height: 12),
                              Row(
                                children: [
                                  const Icon(Icons.location_on_outlined, size: 14, color: AppColors.textMuted),
                                  const SizedBox(width: 4),
                                  Expanded(
                                    child: Text(
                                      req.clientAddress,
                                      style: const TextStyle(fontSize: 12, color: AppColors.textMuted),
                                    ),
                                  ),
                                  Text(
                                    req.urgency.label,
                                    style: TextStyle(
                                      fontSize: 11,
                                      fontWeight: FontWeight.bold,
                                      color: req.urgency == UrgencyLevel.emergency
                                          ? AppColors.error
                                          : AppColors.warning,
                                    ),
                                  ),
                                ],
                              ),
                              const SizedBox(height: 16),
                              Row(
                                children: [
                                  Expanded(
                                    child: OutlinedButton(
                                      onPressed: () => _showOfferDialog(context, req, isCounter: true),
                                      style: OutlinedButton.styleFrom(
                                        side: const BorderSide(color: AppColors.primary),
                                        foregroundColor: AppColors.primary,
                                        shape: RoundedRectangleBorder(
                                          borderRadius: BorderRadius.circular(10),
                                        ),
                                      ),
                                      child: const Text('Contraoferta'),
                                    ),
                                  ),
                                  const SizedBox(width: 10),
                                  Expanded(
                                    child: ElevatedButton(
                                      onPressed: () => _showOfferDialog(context, req, isCounter: false),
                                      style: ElevatedButton.styleFrom(
                                        backgroundColor: AppColors.primary,
                                        foregroundColor: const Color(0xFF001A00),
                                        shape: RoundedRectangleBorder(
                                          borderRadius: BorderRadius.circular(10),
                                        ),
                                      ),
                                      child: const Text('Aceptar Precio'),
                                    ),
                                  ),
                                ],
                              ),
                            ],
                          ),
                        );
                      },
                    ),
            ),
          ],
        ),
      ),
    );
  }

  void _showOfferDialog(BuildContext context, ServiceRequest req, {required bool isCounter}) {
    final priceCtrl = TextEditingController(
      text: isCounter
          ? (req.estimatedBudget + 15).toStringAsFixed(2)
          : req.estimatedBudget.toStringAsFixed(2),
    );
    final msgCtrl = TextEditingController(
      text: isCounter
          ? 'Incluye diagnóstico minucioso en sitio y garantía escrita por 90 días.'
          : 'Acepto el precio propuesto. Cuento con herramientas y repuestos listos para salida.',
    );

    showDialog(
      context: context,
      builder: (ctx) {
        return AlertDialog(
          backgroundColor: AppColors.bgCardElevated,
          title: Text(isCounter ? 'Enviar Contraoferta' : 'Lanzar Propuesta al Cliente'),
          content: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Text(
                'Propuesta para: ${req.title} (${req.clientName})',
                style: const TextStyle(fontSize: 12, color: AppColors.textMuted),
              ),
              const SizedBox(height: 14),
              JypTextField(
                label: 'Monto a proponer (S/.)',
                controller: priceCtrl,
                keyboardType: TextInputType.number,
                readOnly: !isCounter,
              ),
              const SizedBox(height: 10),
              JypTextField(
                label: 'Explicación del servicio para el cliente',
                controller: msgCtrl,
                maxLines: 2,
              ),
            ],
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(ctx),
              child: const Text('Cancelar'),
            ),
            ElevatedButton(
              style: ElevatedButton.styleFrom(
                backgroundColor: AppColors.primary,
                foregroundColor: const Color(0xFF001A00),
              ),
              onPressed: () {
                final user = ref.read(authProvider).user;
                if (user == null) return;
                final offer = TechnicianOffer(
                  id: 'off_${DateTime.now().millisecondsSinceEpoch}',
                  serviceRequestId: req.id,
                  technicianId: user.id,
                  technicianName: user.fullName,
                  technicianRating: 0,
                  technicianAvatar: user.avatarUrl,
                  proposedPrice: double.tryParse(priceCtrl.text) ?? req.estimatedBudget,
                  estimatedArrival: '25-35 mins',
                  message: msgCtrl.text,
                  isCounterOffer: isCounter,
                  createdAt: DateTime.now(),
                );
                ref.read(serviceRepositoryProvider).submitOffer(offer);
                Navigator.pop(ctx);
                ScaffoldMessenger.of(context).showSnackBar(
                  const SnackBar(
                    content: Text('¡Propuesta enviada al cliente! El cliente decidirá a qué técnico aceptar.'),
                    backgroundColor: AppColors.primary,
                  ),
                );
              },
              child: const Text('Enviar Propuesta'),
            ),
          ],
        );
      },
    );
  }
}
