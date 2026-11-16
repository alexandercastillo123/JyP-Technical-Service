import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../application/providers.dart';
import '../../core/utils/formatters.dart';
import '../../theme/app_theme.dart';
import '../../widgets/common_widgets.dart';

class BranchCatalogMgmtScreen extends ConsumerStatefulWidget {
  const BranchCatalogMgmtScreen({super.key});

  @override
  ConsumerState<BranchCatalogMgmtScreen> createState() => _BranchCatalogMgmtScreenState();
}

class _BranchCatalogMgmtScreenState extends ConsumerState<BranchCatalogMgmtScreen> {
  final _searchController = TextEditingController();
  String _selectedCategory = 'Todos';

  final List<String> _categories = [
    'Todos',
    'RAM',
    'Almacenamiento',
    'Fuentes',
    'Coolers',
    'Accesorios',
  ];

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final storeState = ref.watch(storeProvider);
    final products = storeState.products.where((p) {
      final matchCat = _selectedCategory == 'Todos' ||
          p.category.toLowerCase() == _selectedCategory.toLowerCase();
      final matchQuery = _searchController.text.isEmpty ||
          p.name.toLowerCase().contains(_searchController.text.toLowerCase());
      return matchCat && matchQuery;
    }).toList();

    final lowStockCount = storeState.products.where((p) => p.stock <= 3).length;

    return Scaffold(
      appBar: JypAppBar(
        title: 'Inventario & Stock Sucursal',
        showBack: true,
        actions: [
          IconButton(
            icon: const Icon(Icons.add_box_rounded, color: AppColors.primary),
            onPressed: () => context.push('/branch/catalog/add'),
          ),
        ],
      ),
      body: Container(
        decoration: const BoxDecoration(gradient: AppColors.gradientDark),
        child: Column(
          children: [
            // Inventory Summary Bar
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 12),
              color: AppColors.surface1,
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceAround,
                children: [
                  _buildStat('Total Ítems', '${storeState.products.length}', AppColors.primary),
                  _buildStat('Stock Crítico', '$lowStockCount', AppColors.warning),
                  _buildStat('En Catálogo', 'Activo', AppColors.success),
                ],
              ),
            ),

            // Search Bar
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 12, 16, 6),
              child: TextField(
                controller: _searchController,
                onChanged: (_) => setState(() {}),
                decoration: InputDecoration(
                  hintText: 'Buscar en inventario por nombre o categoría...',
                  prefixIcon: const Icon(Icons.search_rounded, color: AppColors.textMuted),
                  filled: true,
                  fillColor: AppColors.surface1,
                  contentPadding: const EdgeInsets.symmetric(vertical: 0, horizontal: 16),
                  border: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(14),
                    borderSide: BorderSide(color: AppColors.border),
                  ),
                  enabledBorder: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(14),
                    borderSide: BorderSide(color: AppColors.border),
                  ),
                ),
              ),
            ),

            // Category Chips
            SizedBox(
              height: 48,
              child: ListView.builder(
                scrollDirection: Axis.horizontal,
                padding: const EdgeInsets.symmetric(horizontal: 16),
                itemCount: _categories.length,
                itemBuilder: (context, i) {
                  final cat = _categories[i];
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
                      backgroundColor: AppColors.surface2,
                      labelStyle: TextStyle(
                        color: isSelected ? const Color(0xFF001A00) : AppColors.textPrimary,
                        fontWeight: isSelected ? FontWeight.bold : FontWeight.w500,
                        fontSize: 12,
                      ),
                    ),
                  );
                },
              ),
            ),
            const SizedBox(height: 8),

            // Inventory List
            Expanded(
              child: ListView.separated(
                padding: const EdgeInsets.all(16),
                itemCount: products.length,
                separatorBuilder: (_, __) => const SizedBox(height: 12),
                itemBuilder: (context, i) {
                  final p = products[i];
                  final isLow = p.stock <= 3;

                  return JypCard(
                    padding: const EdgeInsets.all(14),
                    child: Row(
                      crossAxisAlignment: CrossAxisAlignment.center,
                      children: [
                        ClipRRect(
                          borderRadius: BorderRadius.circular(10),
                          child: Image.network(
                            p.imageUrl,
                            width: 60,
                            height: 60,
                            fit: BoxFit.cover,
                            errorBuilder: (_, __, ___) => Container(
                              width: 60,
                              height: 60,
                              color: AppColors.surface2,
                              child: const Icon(Icons.memory, color: AppColors.primary),
                            ),
                          ),
                        ),
                        const SizedBox(width: 14),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                p.name,
                                maxLines: 2,
                                overflow: TextOverflow.ellipsis,
                                style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13),
                              ),
                              const SizedBox(height: 4),
                              Row(
                                children: [
                                  Text(
                                    Formatters.formatCurrency(p.price),
                                    style: const TextStyle(
                                      color: AppColors.primary,
                                      fontWeight: FontWeight.w700,
                                      fontSize: 14,
                                    ),
                                  ),
                                  const SizedBox(width: 8),
                                  Container(
                                    padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                                    decoration: BoxDecoration(
                                      color: isLow
                                          ? AppColors.warning.withOpacity(0.2)
                                          : AppColors.success.withOpacity(0.2),
                                      borderRadius: BorderRadius.circular(6),
                                    ),
                                    child: Text(
                                      'Stock: ${p.stock}',
                                      style: TextStyle(
                                        fontSize: 11,
                                        fontWeight: FontWeight.bold,
                                        color: isLow ? AppColors.warning : AppColors.success,
                                      ),
                                    ),
                                  ),
                                ],
                              ),
                            ],
                          ),
                        ),
                        // Quick Stock Counter Controls
                        Column(
                          children: [
                            IconButton(
                              icon: const Icon(Icons.add_circle_outline, color: AppColors.primary, size: 20),
                              tooltip: 'Aumentar stock',
                              onPressed: () {
                                ref.read(storeRepositoryProvider).updateStock(p.id, p.stock + 1);
                                ref.read(storeProvider.notifier).init();
                              },
                            ),
                            IconButton(
                              icon: const Icon(Icons.remove_circle_outline, size: 20),
                              tooltip: 'Disminuir stock',
                              onPressed: p.stock > 0
                                  ? () {
                                      ref.read(storeRepositoryProvider).updateStock(p.id, p.stock - 1);
                                      ref.read(storeProvider.notifier).init();
                                    }
                                  : null,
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
      floatingActionButton: FloatingActionButton.extended(
        backgroundColor: AppColors.primary,
        foregroundColor: const Color(0xFF001A00),
        icon: const Icon(Icons.add_rounded),
        label: const Text('Nuevo Producto', style: TextStyle(fontWeight: FontWeight.bold)),
        onPressed: () => context.push('/branch/catalog/add'),
      ),
    );
  }

  Widget _buildStat(String title, String value, Color color) {
    return Column(
      children: [
        Text(value, style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold, color: color)),
        const SizedBox(height: 2),
        Text(title, style: const TextStyle(fontSize: 11, color: AppColors.textMuted)),
      ],
    );
  }
}
