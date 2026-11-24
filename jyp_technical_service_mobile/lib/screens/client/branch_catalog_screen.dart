import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../application/providers.dart';
import '../../core/utils/formatters.dart';
import '../../theme/app_theme.dart';
import '../../widgets/common_widgets.dart';

class BranchCatalogScreen extends ConsumerStatefulWidget {
  final String branchId;

  const BranchCatalogScreen({
    super.key,
    required this.branchId,
  });

  @override
  ConsumerState<BranchCatalogScreen> createState() => _BranchCatalogScreenState();
}

class _BranchCatalogScreenState extends ConsumerState<BranchCatalogScreen> {
  final _searchController = TextEditingController();
  String _selectedCategory = 'Todos';

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final storeState = ref.watch(storeProvider);
    final cartState = ref.watch(cartProvider);
    final productsAsync = ref.watch(branchProductsProvider(widget.branchId));

    Branch? branch;
    for (final b in storeState.branches) {
      if (b.id == widget.branchId) {
        branch = b;
        break;
      }
    }

    if (branch == null) {
      return Scaffold(
        appBar: const JypAppBar(title: 'Catálogo de sucursal'),
        body: storeState.isLoading
            ? const Center(child: CircularProgressIndicator())
            : EmptyState(
                icon: Icons.storefront_outlined,
                title: 'Sucursal no disponible',
                subtitle: 'No se encontró la información de esta sucursal.',
                buttonLabel: 'Ver sucursales',
                onButton: () => context.go('/client/branches'),
              ),
      );
    }

    // Las categorías salen de los productos reales de la sucursal; antes
    // eran una lista fija que no coincidía con las del backend.
    final products = productsAsync.value ?? [];
    final categories = <String>{'Todos', ...products.map((p) => p.category)}
        .toList()
      ..sort();
    final selectedCategory =
        categories.contains(_selectedCategory) ? _selectedCategory : 'Todos';

    final filteredProducts = products.where((p) {
      final matchesCat = selectedCategory == 'Todos' ||
          p.category.toLowerCase() == selectedCategory.toLowerCase();
      final matchesSearch = _searchController.text.isEmpty ||
          p.name.toLowerCase().contains(_searchController.text.toLowerCase());
      return matchesCat && matchesSearch;
    }).toList();

    return Scaffold(
      appBar: JypAppBar(
        title: branch.name,
        showBack: true,
        actions: [
          Stack(
            alignment: Alignment.center,
            children: [
              IconButton(
                icon: const Icon(Icons.shopping_bag_outlined),
                onPressed: () => context.push('/client/cart'),
              ),
              if (cartState.itemCount > 0)
                Positioned(
                  top: 8,
                  right: 8,
                  child: Container(
                    padding: const EdgeInsets.all(4),
                    decoration: const BoxDecoration(
                      color: AppColors.primary,
                      shape: BoxShape.circle,
                    ),
                    child: Text(
                      '${cartState.itemCount}',
                      style: const TextStyle(
                        color: Color(0xFF001A00),
                        fontSize: 10,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                  ),
                ),
            ],
          ),
        ],
      ),
      body: Container(
        decoration: const BoxDecoration(gradient: AppColors.gradientDark),
        child: Column(
          children: [
            // Store Info Header Banner
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 12),
              color: AppColors.surface1,
              child: Row(
                children: [
                  ClipRRect(
                    borderRadius: BorderRadius.circular(10),
                    child: Image.network(
                      branch.imageUrl,
                      width: 52,
                      height: 52,
                      fit: BoxFit.cover,
                      errorBuilder: (_, __, ___) => Container(
                        width: 52,
                        height: 52,
                        color: AppColors.surface2,
                        child: const Icon(Icons.store, color: AppColors.primary),
                      ),
                    ),
                  ),
                  const SizedBox(width: 14),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            const Icon(Icons.star_rounded, color: AppColors.warning, size: 16),
                            const SizedBox(width: 4),
                            Text(
                              '${branch.rating} (${branch.reviewsCount} opiniones)',
                              style: const TextStyle(fontSize: 12, fontWeight: FontWeight.bold),
                            ),
                            const SizedBox(width: 8),
                            StatusBadge(
                              label: branch.isOpen ? 'Abierto' : 'Cerrado',
                              color: branch.isOpen ? AppColors.success : AppColors.error,
                            ),
                          ],
                        ),
                        const SizedBox(height: 3),
                        Text(
                          branch.address,
                          style: const TextStyle(fontSize: 12, color: AppColors.textMuted),
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                        ),
                      ],
                    ),
                  ),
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
                  hintText: 'Buscar componentes, discos, RAM...',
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

            // Categories horizontal selector
            SizedBox(
              height: 48,
              child: ListView.builder(
                scrollDirection: Axis.horizontal,
                padding: const EdgeInsets.symmetric(horizontal: 16),
                itemCount: categories.length,
                itemBuilder: (context, i) {
                  final cat = categories[i];
                  final isSelected = selectedCategory == cat;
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

            // Product Grid
            Expanded(
              child: productsAsync.isLoading
                  ? const Center(child: CircularProgressIndicator())
                  : productsAsync.hasError
                      ? Center(
                          child: EmptyState(
                            icon: Icons.error_outline,
                            title: 'No se pudo cargar el catálogo',
                            subtitle: '${productsAsync.error}',
                            buttonLabel: 'Reintentar',
                            onButton: () => ref.invalidate(
                                branchProductsProvider(widget.branchId)),
                          ),
                        )
                      : filteredProducts.isEmpty
                      ? const Center(
                          child: EmptyState(
                            title: 'No se encontraron productos',
                            subtitle: 'Esta sucursal aún no tiene productos o no coinciden con los filtros.',
                            icon: Icons.inventory_2_outlined,
                          ),
                        )
                      : GridView.builder(
                      padding: const EdgeInsets.all(16),
                      gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                        crossAxisCount: 2,
                        childAspectRatio: 0.68,
                        crossAxisSpacing: 12,
                        mainAxisSpacing: 12,
                      ),
                      itemCount: filteredProducts.length,
                      itemBuilder: (context, index) {
                        final product = filteredProducts[index];
                        return _buildProductCard(context, product);
                      },
                    ),
            ),

            // Cart Bottom Bar (if items in cart)
            if (cartState.itemCount > 0)
              Container(
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(
                  color: AppColors.bgCardElevated,
                  border: Border(top: BorderSide(color: AppColors.border)),
                  boxShadow: [
                    BoxShadow(
                      color: Colors.black.withOpacity(0.4),
                      blurRadius: 10,
                      offset: const Offset(0, -4),
                    ),
                  ],
                ),
                child: SafeArea(
                  top: false,
                  child: Row(
                    children: [
                      Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Text(
                            '${cartState.itemCount} ${cartState.itemCount == 1 ? 'producto' : 'productos'}',
                            style: const TextStyle(fontSize: 12, color: AppColors.textMuted),
                          ),
                          Text(
                            Formatters.formatCurrency(cartState.subtotal),
                            style: const TextStyle(
                              fontSize: 18,
                              fontWeight: FontWeight.bold,
                              color: AppColors.primary,
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(width: 16),
                      Expanded(
                        child: JypButton(
                          label: 'Ver Carrito',
                          icon: Icons.shopping_cart_checkout_rounded,
                          height: 48,
                          onPressed: () => context.push('/client/cart'),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
          ],
        ),
      ),
    );
  }

  Widget _buildProductCard(BuildContext context, Product product) {
    return Container(
      decoration: BoxDecoration(
        color: AppColors.surface1,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: AppColors.border),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Image with badge
          Expanded(
            child: Stack(
              children: [
                ClipRRect(
                  borderRadius: const BorderRadius.vertical(top: Radius.circular(15)),
                  child: Image.network(
                    product.imageUrl,
                    width: double.infinity,
                    height: double.infinity,
                    fit: BoxFit.cover,
                    errorBuilder: (_, __, ___) => Container(
                      color: AppColors.surface2,
                      child: const Center(
                        child: Icon(Icons.memory, color: AppColors.primary, size: 40),
                      ),
                    ),
                  ),
                ),
                Positioned(
                  top: 8,
                  left: 8,
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                    decoration: BoxDecoration(
                      color: product.stock > 0
                          ? AppColors.primary.withOpacity(0.9)
                          : AppColors.error.withOpacity(0.9),
                      borderRadius: BorderRadius.circular(6),
                    ),
                    child: Text(
                      product.stock > 0 ? 'Stock: ${product.stock}' : 'Agotado',
                      style: const TextStyle(
                        fontSize: 10,
                        fontWeight: FontWeight.bold,
                        color: Color(0xFF001A00),
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),
          Padding(
            padding: const EdgeInsets.all(12),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  product.category.toUpperCase(),
                  style: const TextStyle(
                    fontSize: 10,
                    fontWeight: FontWeight.bold,
                    color: AppColors.primary,
                  ),
                ),
                const SizedBox(height: 4),
                Text(
                  product.name,
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(
                    fontWeight: FontWeight.bold,
                    fontSize: 13,
                    height: 1.2,
                  ),
                ),
                const SizedBox(height: 8),
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        if (product.originalPrice != null)
                          Text(
                            Formatters.formatCurrency(product.originalPrice!),
                            style: const TextStyle(
                              fontSize: 11,
                              decoration: TextDecoration.lineThrough,
                              color: AppColors.textMuted,
                            ),
                          ),
                        Text(
                          Formatters.formatCurrency(product.price),
                          style: const TextStyle(
                            fontSize: 15,
                            fontWeight: FontWeight.w800,
                            color: AppColors.primaryLight,
                          ),
                        ),
                      ],
                    ),
                    IconButton(
                      onPressed: () {
                        ref.read(cartProvider.notifier).addItem(product);
                        ScaffoldMessenger.of(context).showSnackBar(
                          SnackBar(
                            content: Text('${product.name} añadido al carrito'),
                            duration: const Duration(seconds: 1),
                          ),
                        );
                      },
                      icon: Container(
                        padding: const EdgeInsets.all(6),
                        decoration: BoxDecoration(
                          color: AppColors.primary,
                          borderRadius: BorderRadius.circular(8),
                        ),
                        child: const Icon(Icons.add_shopping_cart_rounded,
                            size: 16, color: Color(0xFF001A00)),
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
