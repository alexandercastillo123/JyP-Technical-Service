import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../domain/store/models/store_models.dart';
import '../../domain/store/repositories/store_repository.dart';

class StoreState {
  final List<Branch> branches;
  final List<Product> products;
  final List<Order> clientOrders;
  final String selectedCategory;
  final String searchQuery;
  final bool isLoading;
  final String? error;

  const StoreState({
    this.branches = const [],
    this.products = const [],
    this.clientOrders = const [],
    this.selectedCategory = 'Todos',
    this.searchQuery = '',
    this.isLoading = false,
    this.error,
  });

  StoreState copyWith({
    List<Branch>? branches,
    List<Product>? products,
    List<Order>? clientOrders,
    String? selectedCategory,
    String? searchQuery,
    bool? isLoading,
    String? error,
  }) {
    return StoreState(
      branches: branches ?? this.branches,
      products: products ?? this.products,
      clientOrders: clientOrders ?? this.clientOrders,
      selectedCategory: selectedCategory ?? this.selectedCategory,
      searchQuery: searchQuery ?? this.searchQuery,
      isLoading: isLoading ?? this.isLoading,
      error: error,
    );
  }
}

class StoreController extends StateNotifier<StoreState> {
  final IStoreRepository _repository;

  StoreController(this._repository) : super(const StoreState()) {
    init();
  }

  Future<void> init() async {
    state = state.copyWith(isLoading: true, error: null);

    // Cada bloque falla de forma independiente: si no hay sesión,
    // `/orders/my-orders` responde 401 pero el catálogo de sucursales y
    // productos (público) debe seguir disponible.
    List<Branch> branches = state.branches;
    List<Product> products = state.products;
    List<Order> orders = state.clientOrders;
    final errores = <String>[];

    try {
      branches = await _repository.getBranches();
    } catch (e) {
      errores.add('No se pudieron cargar las sucursales: $e');
    }
    try {
      products = await _repository.getProducts();
    } catch (e) {
      errores.add('No se pudieron cargar los productos: $e');
    }
    try {
      orders = await _repository.getOrdersForClient('');
    } catch (_) {
      // Requiere JWT; una visita sin sesión simplemente no tiene pedidos.
    }

    state = state.copyWith(
      branches: branches,
      products: products,
      clientOrders: orders,
      isLoading: false,
      error: errores.isEmpty ? null : errores.join('\n'),
    );
  }

  void filterCategory(String category) {
    state = state.copyWith(selectedCategory: category);
  }

  void setSearchQuery(String query) {
    state = state.copyWith(searchQuery: query);
  }

  List<Product> get filteredProducts {
    return state.products.where((p) {
      final matchCategory = state.selectedCategory == 'Todos' ||
          p.category.toLowerCase() == state.selectedCategory.toLowerCase();
      final matchQuery = state.searchQuery.isEmpty ||
          p.name.toLowerCase().contains(state.searchQuery.toLowerCase());
      return matchCategory && matchQuery;
    }).toList();
  }

  Future<void> addProduct(Product product) async {
    state = state.copyWith(isLoading: true);
    try {
      final created = await _repository.addProduct(product);
      state = state.copyWith(
        products: [created, ...state.products],
        isLoading: false,
      );
    } catch (e) {
      state = state.copyWith(isLoading: false, error: e.toString());
    }
  }
}
