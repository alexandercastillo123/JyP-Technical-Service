class Branch {
  final String id;
  final String name;
  final String address;
  final String district;
  final String phone;
  final String schedule;
  final double rating;
  final int reviewsCount;
  final String imageUrl;
  final bool isOpen;
  final double latitude;
  final double longitude;

  /// `Sucursal.costo_envio_base` del backend: la tienda define el costo de
  /// envío (regla F-10). La app nunca lo inventa ni lo cobra distinto.
  final double deliveryBaseFee;

  const Branch({
    required this.id,
    required this.name,
    required this.address,
    required this.district,
    required this.phone,
    required this.schedule,
    required this.rating,
    required this.reviewsCount,
    required this.imageUrl,
    this.isOpen = true,
    required this.latitude,
    required this.longitude,
    this.deliveryBaseFee = 0.0,
  });
}

class Product {
  final String id;
  final String branchId;
  final String branchName;
  final String name;
  final String description;
  final double price;
  final double? originalPrice;
  final int stock;
  final String category; // 'RAM', 'Almacenamiento', 'Fuentes', 'Placas', 'Coolers', 'Accesorios'
  final String imageUrl;
  final double rating;
  final bool isFeatured;
  final Map<String, String> specs;

  const Product({
    required this.id,
    required this.branchId,
    required this.branchName,
    required this.name,
    required this.description,
    required this.price,
    this.originalPrice,
    required this.stock,
    required this.category,
    required this.imageUrl,
    this.rating = 4.8,
    this.isFeatured = false,
    this.specs = const {},
  });

  bool get inStock => stock > 0;
}

class CartItem {
  final Product product;
  final int quantity;

  const CartItem({
    required this.product,
    required this.quantity,
  });

  double get subtotal => product.price * quantity;

  CartItem copyWith({int? quantity}) {
    return CartItem(
      product: product,
      quantity: quantity ?? this.quantity,
    );
  }
}

/// Configuración pública de Culqi devuelta por `GET /store/culqi/config`.
/// Nunca contiene la llave secreta: solo la llave pública de la sucursal (o
/// el fallback global del backend) y los métodos habilitados.
class CulqiConfig {
  final String? publicKey;
  final bool enabled;
  final bool acceptCard;
  final bool acceptQr;
  final bool acceptCash;
  final String? qrUrl;
  final bool simulated;

  const CulqiConfig({
    this.publicKey,
    this.enabled = true,
    this.acceptCard = true,
    this.acceptQr = true,
    this.acceptCash = true,
    this.qrUrl,
    this.simulated = false,
  });

  /// En modo prueba el backend no cobra en Culqi y acepta tarjetas de prueba.
  bool get isTestMode => simulated || (publicKey ?? '').startsWith('pk_test_');
}

enum OrderStatus {
  pending,
  confirmed,
  preparing,
  readyForPickup,
  outForDelivery,
  delivered,
  cancelled;

  String get label {
    switch (this) {
      case OrderStatus.pending:
        return 'Pendiente';
      case OrderStatus.confirmed:
        return 'Confirmado';
      case OrderStatus.preparing:
        return 'En Preparación';
      case OrderStatus.readyForPickup:
        return 'Listo para Retiro';
      case OrderStatus.outForDelivery:
        return 'En Camino';
      case OrderStatus.delivered:
        return 'Entregado';
      case OrderStatus.cancelled:
        return 'Cancelado';
    }
  }
}

enum PaymentMethod {
  cash,
  card,
  yapePlin,
  storePickup;

  String get label {
    switch (this) {
      case PaymentMethod.cash:
        return 'Efectivo contra entrega';
      case PaymentMethod.card:
        return 'Tarjeta Débito / Crédito (Culqi)';
      case PaymentMethod.yapePlin:
        return 'Yape / Plin (Culqi)';
      case PaymentMethod.storePickup:
        return 'Pago en Tienda (Recojo)';
    }
  }
}

class Order {
  final String id;
  final String clientId;
  final String clientName;
  final String clientPhone;
  final String branchId;
  final String branchName;
  final List<CartItem> items;
  final double subtotal;
  final double deliveryFee;
  final double total;
  final PaymentMethod paymentMethod;
  final bool isDelivery;
  final String? deliveryAddress;
  final OrderStatus status;
  final DateTime createdAt;

  /// Metadatos devueltos por el checkout de Culqi.
  final String? orderNumber;
  final String? culqiChargeId;
  final String? culqiStatus;
  /// QR de Culqi Orders (URL, data URI o payload en modo simulado).
  final String? qrData;

  const Order({
    required this.id,
    required this.clientId,
    required this.clientName,
    required this.clientPhone,
    required this.branchId,
    required this.branchName,
    required this.items,
    required this.subtotal,
    required this.deliveryFee,
    required this.total,
    required this.paymentMethod,
    required this.isDelivery,
    this.deliveryAddress,
    this.status = OrderStatus.confirmed,
    required this.createdAt,
    this.orderNumber,
    this.culqiChargeId,
    this.culqiStatus,
    this.qrData,
  });

  /// El pago por QR sigue pendiente hasta que Culqi envía el webhook.
  bool get isAwaitingQrPayment =>
      paymentMethod == PaymentMethod.yapePlin && status == OrderStatus.pending;

  Order copyWith({
    OrderStatus? status,
    String? culqiStatus,
    String? qrData,
  }) {
    return Order(
      id: id,
      clientId: clientId,
      clientName: clientName,
      clientPhone: clientPhone,
      branchId: branchId,
      branchName: branchName,
      items: items,
      subtotal: subtotal,
      deliveryFee: deliveryFee,
      total: total,
      paymentMethod: paymentMethod,
      isDelivery: isDelivery,
      deliveryAddress: deliveryAddress,
      status: status ?? this.status,
      createdAt: createdAt,
      orderNumber: orderNumber,
      culqiChargeId: culqiChargeId,
      culqiStatus: culqiStatus ?? this.culqiStatus,
      qrData: qrData ?? this.qrData,
    );
  }
}
