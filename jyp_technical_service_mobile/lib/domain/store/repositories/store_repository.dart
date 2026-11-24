import '../models/store_models.dart';

abstract class IStoreRepository {
  Future<List<Branch>> getBranches();
  Future<Branch> getBranchById(String branchId);
  Future<List<Product>> getProducts({String? branchId, String? category, String? query});
  Future<Product> getProductById(String id);

  /// Configuración pública de Culqi (llave pública y métodos habilitados) para
  /// la sucursal indicada. Endpoint público: no requiere JWT.
  Future<CulqiConfig> getCulqiConfig(String branchId);

  /// [culqiToken] solo se envía para `CULQI_ONLINE`. El backend hace el cargo
  /// server-to-server; la app nunca envía datos de tarjeta al backend.
  Future<Order> createOrder(Order order, {String? culqiToken});
  Future<List<Order>> getOrdersForClient(String clientId);
  Future<List<Order>> getOrdersForBranch(String branchId);
  Future<Order> getOrderById(String orderId);
  Future<Order> updateOrderStatus(String orderId, OrderStatus status);
  Future<Product> addProduct(Product product);
  Future<Product> updateStock(String productId, int newStock);
}
