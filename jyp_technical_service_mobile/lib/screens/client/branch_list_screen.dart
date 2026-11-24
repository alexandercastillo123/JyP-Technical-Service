import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../application/providers.dart';
import '../../core/utils/formatters.dart';
import '../../theme/app_theme.dart';
import '../../widgets/common_widgets.dart';

class BranchListScreen extends ConsumerStatefulWidget {
  const BranchListScreen({super.key});

  @override
  ConsumerState<BranchListScreen> createState() => _BranchListScreenState();
}

class _BranchListScreenState extends ConsumerState<BranchListScreen> {
  final _searchController = TextEditingController();
  String _filter = 'Todos';

  static const _filters = ['Todos', 'Abiertas', 'Mejor valorados', 'Con stock'];

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final storeState = ref.watch(storeProvider);
    final query = _searchController.text.trim().toLowerCase();

    final branches = storeState.branches.where((b) {
      final matchesSearch = query.isEmpty ||
          b.name.toLowerCase().contains(query) ||
          b.district.toLowerCase().contains(query) ||
          b.address.toLowerCase().contains(query);
      if (!matchesSearch) return false;

      switch (_filter) {
        case 'Abiertas':
          return b.isOpen;
        case 'Con stock':
          return storeState.products
              .any((p) => p.branchId == b.id && p.stock > 0);
        default:
          return true;
      }
    }).toList();

    if (_filter == 'Mejor valorados') {
      branches.sort((a, b) => b.rating.compareTo(a.rating));
    }

    return Scaffold(
      appBar: JypAppBar(
        title: 'Sucursales y Tiendas J&P',
        showBackButton: false,
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh_rounded),
            tooltip: 'Actualizar sucursales',
            onPressed: () => ref.read(storeProvider.notifier).init(),
          ),
        ],
      ),
      body: Container(
        decoration: const BoxDecoration(gradient: AppColors.gradientDark),
        child: storeState.isLoading && storeState.branches.isEmpty
            ? const Center(child: CircularProgressIndicator())
            : RefreshIndicator(
                onRefresh: () => ref.read(storeProvider.notifier).init(),
                child: ListView(
                  physics: const AlwaysScrollableScrollPhysics(),
                  padding: const EdgeInsets.all(20),
                  children: [
                    if (storeState.error != null &&
                        storeState.branches.isEmpty)
                      Padding(
                        padding: const EdgeInsets.only(bottom: 16),
                        child: Text(
                          storeState.error!,
                          style: const TextStyle(color: AppColors.error),
                        ),
                      ),
                    _buildSearchField(),
                    const SizedBox(height: 16),
                    SingleChildScrollView(
                      scrollDirection: Axis.horizontal,
                      child: Row(
                        children: [
                          for (final f in _filters)
                            Padding(
                              padding: const EdgeInsets.only(right: 8),
                              child: FilterChip(
                                label: Text(f),
                                selected: _filter == f,
                                onSelected: (_) =>
                                    setState(() => _filter = f),
                              ),
                            ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 20),
                    if (branches.isEmpty)
                      const EmptyState(
                        icon: Icons.storefront_outlined,
                        title: 'No hay sucursales',
                        subtitle:
                            'No encontramos sucursales con estos filtros.',
                      )
                    else
                      ...branches.map((b) => _buildBranchCard(context, b)),
                  ],
                ),
              ),
      ),
    );
  }

  Widget _buildSearchField() {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 4),
      decoration: BoxDecoration(
        color: AppColors.surface1,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: AppColors.border),
      ),
      child: TextField(
        controller: _searchController,
        onChanged: (_) => setState(() {}),
        decoration: const InputDecoration(
          border: InputBorder.none,
          hintText: 'Buscar por nombre o distrito...',
          prefixIcon: Icon(Icons.search_rounded, color: AppColors.textMuted),
        ),
      ),
    );
  }

  Widget _buildBranchCard(BuildContext context, Branch branch) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 16),
      child: JypCard(
        onTap: () => context.push('/client/branches/${branch.id}/catalog'),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            ClipRRect(
              borderRadius: BorderRadius.circular(12),
              child: branch.imageUrl.isEmpty
                  ? _buildImagePlaceholder()
                  : Image.network(
                      branch.imageUrl,
                      height: 120,
                      width: double.infinity,
                      fit: BoxFit.cover,
                      errorBuilder: (_, __, ___) => _buildImagePlaceholder(),
                    ),
            ),
            const SizedBox(height: 12),
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Expanded(
                  child: Text(
                    branch.name,
                    style: Theme.of(context).textTheme.titleLarge,
                  ),
                ),
                StatusBadge(
                  label: branch.isOpen ? 'Abierto' : 'Cerrado',
                  color: branch.isOpen ? AppColors.success : AppColors.error,
                  icon: Icons.circle,
                ),
              ],
            ),
            const SizedBox(height: 4),
            Text(
              '${branch.district} · ${branch.address}',
              style: Theme.of(context).textTheme.bodySmall,
            ),
            const SizedBox(height: 8),
            Row(
              children: [
                RatingStars(rating: branch.rating),
                const SizedBox(width: 8),
                Text(
                  branch.rating.toStringAsFixed(1),
                  style: Theme.of(context).textTheme.bodySmall,
                ),
                const Spacer(),
                Text(
                  'Envío ${Formatters.formatCurrency(branch.deliveryBaseFee)}',
                  style: Theme.of(context).textTheme.bodySmall,
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildImagePlaceholder() {
    return Container(
      height: 120,
      width: double.infinity,
      decoration: BoxDecoration(
        gradient: LinearGradient(colors: [
          AppColors.branchColor.withOpacity(0.2),
          AppColors.primarySurface,
        ]),
        borderRadius: BorderRadius.circular(12),
      ),
      child: const Center(
        child: Icon(Icons.store_rounded, color: AppColors.branchColor, size: 48),
      ),
    );
  }
}
