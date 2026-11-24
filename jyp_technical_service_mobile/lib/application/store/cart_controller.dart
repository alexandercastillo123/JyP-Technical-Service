import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../domain/store/models/store_models.dart';
import '../../domain/store/repositories/store_repository.dart';

class CartState {
  final List<CartItem> items;
  final double deliveryFee;
  final bool isLoading;
  final String? error;

  const CartState({
    this.items = const [],
    this.deliveryFee = 0.0,
    this.isLoading = false,
    this.error,
  });

  double get subtotal => items.fold(0.0, (acc, item) => acc + item.subtotal);
  double get total => items.isEmpty ? 0.0 : subtotal + deliveryFee;
  int get itemCount => items.fold(0, (acc, item) => acc + item.quantity);

  CartState copyWith({
    List<CartItem>? items,
    double? deliveryFee,
    bool? isLoading,
    String? error,
  }) {
    return CartState(
      items: items ?? this.items,
      deliveryFee: deliveryFee ?? this.deliveryFee,
      isLoading: isLoading ?? this.isLoading,
      error: error,
    );
  }
}

class CartController extends StateNotifier<CartState> {
  final IStoreRepository _storeRepository;

  CartController(this._storeRepository) : super(const CartState());

  void addItem(Product product, {int quantity = 1}) {
    final existingIndex = state.items.indexWhere((i) => i.product.id == product.id);
    if (existingIndex != -1) {
      final updatedList = List<CartItem>.from(state.items);
      final current = updatedList[existingIndex];
      updatedList[existingIndex] = current.copyWith(quantity: current.quantity + quantity);
      state = state.copyWith(items: updatedList);
    } else {
      state = state.copyWith(
        items: [...state.items, CartItem(product: product, quantity: quantity)],
      );
    }
  }

  void updateQuantity(String productId, int newQuantity) {
    if (newQuantity <= 0) {
      removeItem(productId);
      return;
    }
    final updatedList = state.items.map((item) {
      if (item.product.id == productId) {
        return item.copyWith(quantity: newQuantity);
      }
      return item;
    }).toList();
    state = state.copyWith(items: updatedList);
  }

  void removeItem(String productId) {
    state = state.copyWith(
      items: state.items.where((i) => i.product.id != productId).toList(),
    );
  }

  void clearCart() {
    state = state.copyWith(items: []);
  }

  Future<Order?> checkout({
    required String clientId,
    required String clientName,
    required String clientPhone,
    required PaymentMethod paymentMethod,
    required bool isDelivery,
    String? deliveryAddress,
    String? culqiToken,
    double? deliveryFee,
  }) async {
    if (state.items.isEmpty) return null;
    state = state.copyWith(isLoading: true, error: null);

    try {
      final order = Order(
        id: 'ord_${DateTime.now().millisecondsSinceEpoch.toString().substring(7)}',
        clientId: clientId,
        clientName: clientName,
        clientPhone: clientPhone,
        branchId: state.items.first.product.branchId,
        branchName: state.items.first.product.branchName,
        items: List.from(state.items),
        subtotal: state.subtotal,
        deliveryFee: isDelivery ? (deliveryFee ?? state.deliveryFee) : 0.0,
        total: state.subtotal +
            (isDelivery ? (deliveryFee ?? state.deliveryFee) : 0.0),
        paymentMethod: paymentMethod,
        isDelivery: isDelivery,
        deliveryAddress: deliveryAddress,
        createdAt: DateTime.now(),
      );

      final created = await _storeRepository.createOrder(
        order,
        culqiToken: culqiToken,
      );
      clearCart();
      state = state.copyWith(isLoading: false);
      return created;
    } catch (e) {
      state = state.copyWith(isLoading: false, error: e.toString());
      return null;
    }
  }
}
