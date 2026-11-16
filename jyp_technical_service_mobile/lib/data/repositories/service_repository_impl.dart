import '../api/api_client.dart';
import '../api/api_mappers.dart';
import '../../domain/services/models/service_models.dart';
import '../../domain/services/repositories/service_repository.dart';

class ServiceRepositoryImpl implements IServiceRepository {
  final ApiClient _api;

  ServiceRepositoryImpl({ApiClient? api}) : _api = api ?? ApiClient();

  @override
  Future<List<ServiceRequest>> getClientRequests(String clientId) async {
    final res = await _api.get<Map<String, dynamic>>('/services/mis-solicitudes');
    return (res.data!['solicitudes'] as List<dynamic>)
        .map((s) => serviceRequestFromBackend(s as Map<String, dynamic>))
        .toList();
  }

  @override
  Future<List<ServiceRequest>> getOpenMarketplaceRequests() async {
    final res = await _api.get<Map<String, dynamic>>('/technicians/marketplace');
    return (res.data!['leads'] as List<dynamic>)
        .map((s) => serviceRequestFromBackend(s as Map<String, dynamic>))
        .toList();
  }

  @override
  Future<ServiceRequest> getRequestById(String id) async {
    final res = await _api.get<Map<String, dynamic>>('/services/$id');
    final j = res.data!;
    final offersRes = await _api.get<Map<String, dynamic>>('/technicians/offers/$id');
    return serviceRequestFromBackend(
      j,
      offers: (offersRes.data!['ofertas'] as List<dynamic>)
          .map((o) => offerFromBackend(o as Map<String, dynamic>))
          .toList(),
    );
  }

  @override
  Future<List<ServiceCategory>> getCategories() async {
    final res = await _api.get<Map<String, dynamic>>('/services/categorias');
    return (res.data!['categorias'] as List<dynamic>)
        .map((c) => categoryFromBackend(c as Map<String, dynamic>))
        .toList();
  }

  @override
  Future<List<ServiceSpecialty>> getSpecialties() async {
    final res = await _api.get<Map<String, dynamic>>('/services/especialidades');
    final list = res.data?['especialidades'] as List<dynamic>? ?? const [];
    return list
        .map((e) => ServiceSpecialty(
              id: (e['id'] as num?)?.toInt() ?? 0,
              nombre: (e['nombre'] ?? '').toString(),
              precioReferencial:
                  (e['precio_referencial_mercado'] as num?)?.toDouble() ?? 0,
            ))
        .where((e) => e.id > 0)
        .toList();
  }

  @override
  Future<ServiceRequest> createRequest(ServiceRequest request) async {
    final scheduled = request.scheduledDate ?? DateTime.now();
    final fechaIso =
        '${scheduled.year.toString().padLeft(4, '0')}-${scheduled.month.toString().padLeft(2, '0')}-${scheduled.day.toString().padLeft(2, '0')}';

    final res = await _api.post<Map<String, dynamic>>(
      '/services',
      data: {
        'titulo': request.title,
        'descripcion': request.description,
        'categoria_id': int.tryParse(request.categoryId ?? '') ?? 1,
        'prioridad': urgencyToBackend(request.urgency),
        'presupuesto_cliente': request.estimatedBudget,
        'fecha_solicitud': fechaIso,
        'fecha_programada': fechaIso,
        if (request.timeSlot != null) 'franja_horaria': request.timeSlot,
        'turno_hora_solicitud': _turnoDesdeFranja(request.timeSlot),
        if (request.clientAddress.isNotEmpty) 'direccion_texto': request.clientAddress,
        if (request.branchId != null) 'sucursal_id': int.tryParse(request.branchId!),
        if (request.photos.isNotEmpty) 'imagenes': request.photos,
      },
    );
    return serviceRequestFromBackend(res.data!);
  }

  @override
  Future<void> submitOffer(TechnicianOffer offer) async {
    await _api.post<Map<String, dynamic>>(
      '/technicians/offer',
      data: {
        'solicitud_servicio_id': int.parse(offer.serviceRequestId),
        'descripcion_oferta': offer.message,
        'precio_oferta': offer.proposedPrice,
        if (offer.estimatedArrival.isNotEmpty)
          'tiempo_estimado_llegada': offer.estimatedArrival,
      },
    );
  }

  @override
  Future<ServiceRequest> acceptOffer(String requestId, String offerId) async {
    await _api.post<Map<String, dynamic>>('/technicians/accept-offer/$offerId');
    return getRequestById(requestId);
  }

  @override
  Future<void> cancelRequest(String requestId, String reason) async {
    await _api.post<Map<String, dynamic>>(
      '/services/$requestId/cancel',
      data: {'motivo': reason, 'confirmacion_penalizacion': true},
    );
  }

  /// Deriva el turno clásico a partir de la franja elegida (fallback del backend).
  String _turnoDesdeFranja(String? franja) {
    final inicio = franja?.split('-').first.trim() ?? '';
    final match = RegExp(r'(\d{1,2}):(\d{2})\s*(AM|PM)', caseSensitive: false).firstMatch(inicio);
    if (match == null) return 'TEMPRANO';
    var horas = int.tryParse(match.group(1)!) ?? 9;
    final ampm = (match.group(3) ?? '').toUpperCase();
    if (ampm == 'PM' && horas != 12) horas += 12;
    if (horas < 12) return 'TEMPRANO';
    if (horas < 18) return 'TARDE';
    return 'NOCHE';
  }
}
