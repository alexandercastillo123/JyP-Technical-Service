import 'package:flutter_riverpod/flutter_riverpod.dart';

// Domain Interfaces
import '../domain/auth/repositories/auth_repository.dart';
import '../domain/store/models/store_models.dart';
import '../domain/services/models/service_models.dart';
import '../domain/services/repositories/service_repository.dart';
import '../domain/appointments/repositories/appointment_repository.dart';
import '../domain/store/repositories/store_repository.dart';
import '../domain/chat/repositories/chat_repository.dart';
import '../domain/technician/repositories/technician_repository.dart';
import '../domain/ratings/models/rating_models.dart';
import '../domain/ratings/repositories/rating_repository.dart';
import '../domain/incidents/models/incident_models.dart';
import '../domain/incidents/repositories/incident_repository.dart';

// Data Implementations (API)
import '../data/api/api_client.dart';
import '../data/api/api_mappers.dart';
import '../data/api/culqi_token_service.dart';
import '../data/api/socket_service.dart';
import '../data/repositories/auth_repository_impl.dart';
import '../data/repositories/service_repository_impl.dart';
import '../data/repositories/appointment_repository_impl.dart';
import '../data/repositories/store_repository_impl.dart';
import '../data/repositories/chat_repository_impl.dart';
import '../data/repositories/technician_repository_impl.dart';
import '../data/repositories/rating_repository_impl.dart';
import '../data/repositories/incident_repository_impl.dart';

// Application Controllers & States
import 'auth/auth_controller.dart';
import 'services/service_request_controller.dart';
import 'appointments/appointment_controller.dart';
import 'store/cart_controller.dart';
import 'store/store_controller.dart';
import 'chat/chat_controller.dart';
import 'technician/technician_controller.dart';
import 'notifications/notifications_controller.dart';

// Re-export domain models & controllers for presentation layer convenience
export '../domain/auth/models/user_model.dart';
export '../domain/services/models/service_models.dart';
export '../domain/appointments/models/appointment_models.dart';
export '../domain/store/models/store_models.dart';
export '../domain/chat/models/chat_models.dart';
export '../domain/technician/models/technician_models.dart';
export '../domain/ratings/models/rating_models.dart';
export '../domain/incidents/models/incident_models.dart';
export 'auth/auth_controller.dart';
export 'services/service_request_controller.dart';
export 'appointments/appointment_controller.dart';
export 'store/cart_controller.dart';
export 'store/store_controller.dart';
export 'chat/chat_controller.dart';
export 'technician/technician_controller.dart';
export 'notifications/notifications_controller.dart';

// ─── Core Services ────────────────────────────────────────────
final apiClientProvider = Provider<ApiClient>((ref) => ApiClient());

/// Tokenización de tarjeta contra Culqi (llave pública, sin SDK).
final culqiTokenServiceProvider = Provider<CulqiTokenService>((ref) {
  return CulqiTokenService();
});

final socketServiceProvider = Provider<SocketService>((ref) {
  final service = SocketService();
  ref.onDispose(service.dispose);
  return service;
});

/// Estado de conexión del socket (reactivo) para mostrar indicadores en UI.
final socketConnectionStatusProvider =
    StreamProvider<SocketConnectionStatus>((ref) {
  return ref.watch(socketServiceProvider).status;
});

// ─── Repositories ─────────────────────────────────────────────
final authRepositoryProvider = Provider<IAuthRepository>((ref) {
  return AuthRepositoryImpl(api: ref.watch(apiClientProvider));
});

final serviceRepositoryProvider = Provider<IServiceRepository>((ref) {
  return ServiceRepositoryImpl(api: ref.watch(apiClientProvider));
});

final appointmentRepositoryProvider = Provider<IAppointmentRepository>((ref) {
  return AppointmentRepositoryImpl(api: ref.watch(apiClientProvider));
});

final storeRepositoryProvider = Provider<IStoreRepository>((ref) {
  return StoreRepositoryImpl(api: ref.watch(apiClientProvider));
});

/// Configuración pública de Culqi por sucursal (`GET /store/culqi/config`).
/// Con `branchId` vacío no hay métodos disponibles (carrito vacío).
final culqiConfigProvider = FutureProvider.family<CulqiConfig, String>((ref, branchId) {
  if (branchId.isEmpty) {
    return Future.value(const CulqiConfig(
      enabled: false,
      acceptCard: false,
      acceptQr: false,
      acceptCash: false,
    ));
  }
  return ref.watch(storeRepositoryProvider).getCulqiConfig(branchId);
});

/// Costo de envío definido por la sucursal (`Sucursal.costo_envio_base`).
/// Se usa en carrito y checkout para mostrar el mismo monto que cobrará el
/// backend. Sin sucursal (carrito vacío) o si falla la carga, es 0.
final branchDeliveryFeeProvider = FutureProvider.family<double, String>((ref, branchId) {
  if (branchId.isEmpty) return Future.value(0.0);
  return ref
      .watch(storeRepositoryProvider)
      .getBranchById(branchId)
      .then((branch) => branch.deliveryBaseFee)
      .catchError((_) => 0.0);
});

/// Productos de una sucursal (`GET /store/productos?sucursal_id=...`).
/// El catálogo del cliente consulta por sucursal en vez de cargar todo y
/// filtrar localmente con un ID que puede no existir.
final branchProductsProvider =
    FutureProvider.family<List<Product>, String>((ref, branchId) {
  if (branchId.isEmpty) return Future.value(const <Product>[]);
  return ref.watch(storeRepositoryProvider).getProducts(branchId: branchId);
});

final chatRepositoryProvider = Provider<IChatRepository>((ref) {
  return ChatRepositoryImpl(api: ref.watch(apiClientProvider));
});

final technicianRepositoryProvider = Provider<ITechnicianRepository>((ref) {
  return TechnicianRepositoryImpl(api: ref.watch(apiClientProvider));
});

final ratingRepositoryProvider = Provider<IRatingRepository>((ref) {
  return RatingRepositoryImpl(api: ref.watch(apiClientProvider));
});

final incidentRepositoryProvider = Provider<IIncidentRepository>((ref) {
  return IncidentRepositoryImpl(api: ref.watch(apiClientProvider));
});

/// Catálogo de etiquetas de reseña (GET /ratings/etiquetas).
final ratingTagsProvider = FutureProvider<List<RatingTag>>((ref) {
  return ref.watch(ratingRepositoryProvider).getTags();
});

// ─── State Notifier Providers ──────────────────────────────────
final authProvider = StateNotifierProvider<AuthController, AuthState>((ref) {
  final repo = ref.watch(authRepositoryProvider);
  final controller = AuthController(repo);
  // Conectar Socket.IO cuando hay sesión activa
  controller.addListener((state) {
    final socket = ref.read(socketServiceProvider);
    if (state.isAuthenticated) {
      ref.read(apiClientProvider).getToken().then((token) {
        if (token != null && token.isNotEmpty) socket.connect(token);
      });
    } else {
      socket.disconnect();
    }
  });
  return controller;
});

final serviceRequestProvider = StateNotifierProvider<ServiceRequestController, ServiceRequestState>((ref) {
  final repo = ref.watch(serviceRepositoryProvider);
  return ServiceRequestController(repo);
});

/// Catálogo real de categorías de servicio (GET /services/categorias).
final serviceCategoriesProvider = FutureProvider<List<ServiceCategory>>((ref) {
  return ref.watch(serviceRepositoryProvider).getCategories();
});

/// Catálogo real de especialidades (GET /services/especialidades); alimenta la
/// selección de especialidades del registro de técnico con IDs del backend.
final specialtiesCatalogProvider = FutureProvider<List<ServiceSpecialty>>((ref) {
  return ref.watch(serviceRepositoryProvider).getSpecialties();
});

final appointmentProvider = StateNotifierProvider<AppointmentController, AppointmentState>((ref) {
  final repo = ref.watch(appointmentRepositoryProvider);
  return AppointmentController(repo);
});

final cartProvider = StateNotifierProvider<CartController, CartState>((ref) {
  final repo = ref.watch(storeRepositoryProvider);
  return CartController(repo);
});

final storeProvider = StateNotifierProvider<StoreController, StoreState>((ref) {
  final repo = ref.watch(storeRepositoryProvider);
  return StoreController(repo);
});

final chatProvider = StateNotifierProvider<ChatController, ChatState>((ref) {
  final repo = ref.watch(chatRepositoryProvider);
  return ChatController(repo);
});

final technicianProvider = StateNotifierProvider<TechnicianController, TechState>((ref) {
  final repo = ref.watch(technicianRepositoryProvider);
  return TechnicianController(repo);
});

final notificationsProvider =
    StateNotifierProvider<NotificationsController, NotificationsState>((ref) {
  final api = ref.watch(apiClientProvider);
  return NotificationsController(api);
});

/// Puente de eventos Socket.IO → controllers.
/// Observa el stream global y delega cada evento al controller correspondiente.
final socketEventsBridgeProvider = Provider<void>((ref) {
  ref.watch(socketServiceProvider).events.listen((event) {
    switch (event.name) {
      case 'service:new_offer':
        final solicitudId = event.data['solicitud_id']?.toString() ?? '';
        if (solicitudId.isEmpty) break;
        final offerJson = <String, dynamic>{
          'id': event.data['oferta_id'],
          'solicitud_servicio_id': solicitudId,
          if (event.data['ofertado_por_tipo'] != null)
            'ofertado_por_tipo': event.data['ofertado_por_tipo'],
          if (event.data['tecnico_id'] != null)
            'tecnico_id': event.data['tecnico_id'],
          if (event.data['sucursal_id'] != null)
            'sucursal_id': event.data['sucursal_id'],
          'descripcion_oferta': event.data['descripcion_oferta'],
          'precio_oferta': event.data['precio_oferta'],
          'es_contrapropuesta': event.data['es_contrapropuesta'],
          'tiempo_estimado_llegada': event.data['tiempo_estimado_llegada'],
          'creado_en': event.data['creado_en'],
          if (event.data['tecnico'] != null) 'tecnico': event.data['tecnico'],
          if (event.data['sucursal'] != null) 'sucursal': event.data['sucursal'],
        };
        ref
            .read(serviceRequestProvider.notifier)
            .onNewOffer(solicitudId, offerFromBackend(offerJson));
        // Refrescar la lista de solicitudes del cliente para que la nueva
        // oferta aparezca en tiempo real sin tener que salir y volver a entrar.
        ref.read(serviceRequestProvider.notifier).loadRequests();
        break;
      case 'service:status_update':
        final solicitudId = event.data['solicitud_id']?.toString() ?? '';
        final estado = event.data['nuevo_estado']?.toString() ?? '';
        if (solicitudId.isEmpty || estado.isEmpty) break;
        ref
            .read(serviceRequestProvider.notifier)
            .onStatusUpdate(solicitudId, ServiceStatus.fromBackend(estado));
        break;
      case 'chat:receive_message':
        ref.read(chatProvider.notifier).onIncomingMessage(
              event.data,
              currentUserId: ref.read(authProvider).user?.id,
            );
        break;
      case 'notification:new':
        ref.read(notificationsProvider.notifier).onNewNotification();
        break;
      case 'service:cancelled':
        // Cliente: la solicitud se marca cancelada en vivo. Técnico/sucursal:
        // se recarga el marketplace para que desaparezca de su radar.
        final cancelId = event.data['solicitud_id']?.toString() ?? '';
        if (cancelId.isNotEmpty) {
          ref
              .read(serviceRequestProvider.notifier)
              .onStatusUpdate(cancelId, ServiceStatus.cancelled);
        }
        ref.read(serviceRequestProvider.notifier).loadMarketplaceRequests();
        break;
      case 'service:new_request':
      case 'service:marketplace_update':
        // Técnico: nueva solicitud disponible en el radar (tiempo real).
        ref.read(serviceRequestProvider.notifier).loadMarketplaceRequests();
        break;
      case 'service:offer_accepted':
        // Técnico ganador: se recarga el radar (la solicitud ya no está abierta).
        ref.read(serviceRequestProvider.notifier).loadMarketplaceRequests();
        break;
      case 'service:offer_not_selected':
        // Informativo: el cliente eligió a otro postulante. Solo refresca la campana.
        ref.read(notificationsProvider.notifier).onNewNotification();
        break;
    }
  });
});
