import '../models/store_models.dart';

abstract class IStoreRepository {
  Future<List<Branch>> getBranches();
  Future<Branch> getBranchById(String branchId);
  Future<List<Product>> getProducts({String? branchId, String? category, String? query});
  Future<Product> getProductById(String id);
  Future<Order> createOrder(Order order);
  Future<List<Order>> getOrdersForClient(String clientId);
  Future<List<Order>> getOrdersForBranch(String branchId);
  Future<Order> getOrderById(String orderId);
  Future<Order> updateOrderStatus(String orderId, OrderStatus status);
  Future<Product> addProduct(Product product);
  Future<Product> updateStock(String productId, int newStock);
}
