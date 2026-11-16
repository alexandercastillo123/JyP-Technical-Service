import '../api/api_client.dart';
import '../api/api_mappers.dart';
import '../../domain/store/models/store_models.dart';
import '../../domain/store/repositories/store_repository.dart';

class StoreRepositoryImpl implements IStoreRepository {
  final ApiClient _api;

  StoreRepositoryImpl({ApiClient? api}) : _api = api ?? ApiClient();

  @override
  Future<List<Branch>> getBranches() async {
    final res = await _api.get<Map<String, dynamic>>('/store/sucursales');
    return (res.data!['sucursales'] as List<dynamic>)
        .map((s) => branchFromBackend(s as Map<String, dynamic>))
        .toList();
  }

  @override
  Future<Branch> getBranchById(String branchId) async {
    final list = await getBranches();
    return list.firstWhere(
      (b) => b.id == branchId,
      orElse: () => throw Exception('Sucursal no encontrada'),
    );
  }

  @override
  Future<List<Product>> getProducts({String? branchId, String? category, String? query}) async {
    final res = await _api.get<Map<String, dynamic>>(
      '/store/productos',
      query: {
        if (branchId != null) 'sucursal_id': branchId,
        if (category != null && category.isNotEmpty) 'categoria': category,
      },
    );
    var productos = (res.data!['productos'] as List<dynamic>)
        .map((p) => productFromBackend(p as Map<String, dynamic>))
        .toList();
    if (query != null && query.isNotEmpty) {
      final q = query.toLowerCase();
      productos = productos
          .where((p) => p.name.toLowerCase().contains(q))
          .toList();
    }
    return productos;
  }

  @override
  Future<Product> getProductById(String id) async {
    final res = await _api.get<Map<String, dynamic>>('/store/productos/$id');
    return productFromBackend(res.data!);
  }

  @override
  Future<Order> createOrder(Order order) async {
    final res = await _api.post<Map<String, dynamic>>(
      '/store/checkout',
      data: {
        'sucursal_id': int.parse(order.branchId),
        'tipo_entrega': order.isDelivery ? 'DELIVERY_EXPRESS' : 'RECOJO_TIENDA',
        'metodo_pago': order.paymentMethod == PaymentMethod.card
            ? 'CULQI_ONLINE'
            : order.paymentMethod == PaymentMethod.yapePlin
                ? 'CULQI_QR'
                : 'CONTRAENTREGA_EFECTIVO',
        if (order.deliveryAddress != null && order.deliveryAddress!.isNotEmpty)
          'direccion_entrega': order.deliveryAddress,
        'items': order.items
            .map((i) => {
                  'producto_id': int.parse(i.product.id),
                  'cantidad': i.quantity,
                })
            .toList(),
      },
    );
    return orderFromBackend(res.data!);
  }

  @override
  Future<List<Order>> getOrdersForClient(String clientId) async {
    final res = await _api.get<Map<String, dynamic>>('/store/orders/my-orders');
    return (res.data!['pedidos'] as List<dynamic>)
        .map((p) => orderFromBackend(p as Map<String, dynamic>))
        .toList();
  }

  @override
  Future<List<Order>> getOrdersForBranch(String branchId) async {
    final res = await _api.get<Map<String, dynamic>>('/store/orders/branch/$branchId');
    return (res.data!['pedidos'] as List<dynamic>)
        .map((p) => orderFromBackend(p as Map<String, dynamic>))
        .toList();
  }

  @override
  Future<Order> getOrderById(String orderId) async {
    final res = await _api.get<Map<String, dynamic>>('/store/orders/$orderId');
    return orderFromBackend(res.data!);
  }

  @override
  Future<Order> updateOrderStatus(String orderId, OrderStatus status) async {
    final res = await _api.put<Map<String, dynamic>>(
      '/store/orders/$orderId/status',
      data: {'estado': orderStatusToBackend(status)},
    );
    return orderFromBackend(res.data!);
  }

  @override
  Future<Product> addProduct(Product product) async {
    final res = await _api.post<Map<String, dynamic>>(
      '/store/products',
      data: {
        'nombre': product.name,
        'categoria': product.category,
        'precio': product.price,
        'stock': product.stock,
        'sku': 'SKU-${DateTime.now().millisecondsSinceEpoch}',
        if (product.description.isNotEmpty) 'descripcion': product.description,
        if (product.imageUrl.isNotEmpty) 'imagen_url': product.imageUrl,
      },
    );
    return productFromBackend((res.data!['producto']) as Map<String, dynamic>);
  }

  @override
  Future<Product> updateStock(String productId, int newStock) async {
    final res = await _api.put<Map<String, dynamic>>(
      '/store/products/$productId',
      data: {'stock': newStock},
    );
    return productFromBackend((res.data!['producto']) as Map<String, dynamic>);
  }
}
