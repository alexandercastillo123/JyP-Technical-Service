import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../domain/services/models/service_models.dart';
import '../../domain/services/repositories/service_repository.dart';

class ServiceRequestState {
  final List<ServiceRequest> requests;

  /// Solicitudes abiertas del marketplace (para técnicos)
  final List<ServiceRequest> marketplaceRequests;

  final bool isLoading;
  final String? error;
  final ServiceRequest? currentDraft;

  const ServiceRequestState({
    this.requests = const [],
    this.marketplaceRequests = const [],
    this.isLoading = false,
    this.error,
    this.currentDraft,
  });

  ServiceRequestState copyWith({
    List<ServiceRequest>? requests,
    List<ServiceRequest>? marketplaceRequests,
    bool? isLoading,
    String? error,
    ServiceRequest? currentDraft,
    bool clearDraft = false,
  }) {
    return ServiceRequestState(
      requests: requests ?? this.requests,
      marketplaceRequests: marketplaceRequests ?? this.marketplaceRequests,
      isLoading: isLoading ?? this.isLoading,
      error: error,
      currentDraft: clearDraft ? null : (currentDraft ?? this.currentDraft),
    );
  }
}

class ServiceRequestController extends StateNotifier<ServiceRequestState> {
  final IServiceRepository _repository;

  ServiceRequestController(this._repository)
      : super(const ServiceRequestState()) {
    loadRequests();
  }

  // ─── Cliente ──────────────────────────────────────────────────

  Future<void> loadRequests({String? clientId}) async {
    state = state.copyWith(isLoading: true, error: null);
    try {
      final list = await _repository.getClientRequests(clientId ?? '');
      state = state.copyWith(requests: list, isLoading: false);
    } catch (e) {
      state = state.copyWith(isLoading: false, error: e.toString());
    }
  }

  void setDraft(ServiceRequest draft) {
    state = state.copyWith(currentDraft: draft);
  }

  Future<ServiceRequest?> submitDraft() async {
    if (state.currentDraft == null) return null;
    state = state.copyWith(isLoading: true, error: null);
    try {
      final created = await _repository.createRequest(state.currentDraft!);
      final updatedList = List<ServiceRequest>.from(state.requests)
        ..insert(0, created);
      state = state.copyWith(
        requests: updatedList,
        isLoading: false,
        clearDraft: true,
      );
      return created;
    } catch (e) {
      state = state.copyWith(isLoading: false, error: e.toString());
      return null;
    }
  }

  /// Acepta la oferta de un técnico. Activa [chatEnabled] localmente.
  Future<void> acceptOffer(String requestId, String offerId) async {
    state = state.copyWith(isLoading: true, error: null);
    try {
      final updated = await _repository.acceptOffer(requestId, offerId);
      final list = state.requests
          .map((r) => r.id == requestId ? updated : r)
          .toList();
      state = state.copyWith(requests: list, isLoading: false);
    } catch (e) {
      state = state.copyWith(isLoading: false, error: e.toString());
    }
  }

  /// Cancela con motivo obligatorio (≥10 chars) y penalización de -0.20★.
  Future<bool> cancelRequest({
    required String requestId,
    required String reason,
  }) async {
    if (reason.trim().length < 10) return false;
    state = state.copyWith(isLoading: true, error: null);
    try {
      await _repository.cancelRequest(requestId, reason.trim());
      final list = state.requests.map((r) {
        if (r.id != requestId) return r;
        return r.copyWith(
          status: ServiceStatus.cancelled,
          cancelReason: reason.trim(),
        );
      }).toList();
      state = state.copyWith(requests: list, isLoading: false);
      return true;
    } catch (e) {
      state = state.copyWith(isLoading: false, error: e.toString());
      return false;
    }
  }

  /// Agrega una oferta entrante en tiempo real (llamado por Socket.IO handler).
  void onNewOffer(String requestId, TechnicianOffer offer) {
    final list = state.requests.map((r) {
      if (r.id != requestId) return r;
      final updatedOffers = List<TechnicianOffer>.from(r.offers)..add(offer);
      return r.copyWith(
        status: ServiceStatus.offersReceived,
        offers: updatedOffers,
      );
    }).toList();
    state = state.copyWith(requests: list);
  }

  /// Carga el detalle de una solicitud incluyendo sus ofertas (GET /services/:id).
  /// Útil para mostrar las propuestas recibidas al entrar al detalle desde el listado.
  Future<ServiceRequest?> loadRequestById(String id) async {
    state = state.copyWith(isLoading: true, error: null);
    try {
      final req = await _repository.getRequestById(id);
      final list = state.requests.map((r) => r.id == id ? req : r).toList();
      if (!list.any((r) => r.id == id)) list.add(req);
      state = state.copyWith(requests: list, isLoading: false);
      return req;
    } catch (e) {
      state = state.copyWith(isLoading: false, error: e.toString());
      return null;
    }
  }

  /// Actualiza el estado de un servicio en tiempo real (Socket.IO).
  void onStatusUpdate(String requestId, ServiceStatus newStatus) {
    final list = state.requests.map((r) {
      if (r.id != requestId) return r;
      return r.copyWith(
        status: newStatus,
        chatEnabled: newStatus == ServiceStatus.assigned ||
            newStatus == ServiceStatus.onTheWay ||
            newStatus == ServiceStatus.inDiagnosis ||
            newStatus == ServiceStatus.inProgress ||
            newStatus == ServiceStatus.confirmed,
      );
    }).toList();
    state = state.copyWith(requests: list);
  }

  // ─── Técnico ─────────────────────────────────────────────────

  /// Carga solicitudes abiertas del marketplace para técnicos.
  Future<void> loadMarketplaceRequests() async {
    state = state.copyWith(isLoading: true, error: null);
    try {
      final list = await _repository.getOpenMarketplaceRequests();
      state = state.copyWith(marketplaceRequests: list, isLoading: false);
    } catch (e) {
      state = state.copyWith(isLoading: false, error: e.toString());
    }
  }

  /// Técnico envía una oferta/contraoferta a una solicitud.
  Future<void> submitOffer(TechnicianOffer offer) async {
    state = state.copyWith(isLoading: true, error: null);
    try {
      await _repository.submitOffer(offer);
      state = state.copyWith(isLoading: false);
    } catch (e) {
      state = state.copyWith(isLoading: false, error: e.toString());
    }
  }

  /// Agrega solicitud nueva en tiempo real al marketplace (Socket.IO).
  void onNewMarketplaceRequest(ServiceRequest req) {
    final updated = List<ServiceRequest>.from(state.marketplaceRequests)
      ..insert(0, req);
    state = state.copyWith(marketplaceRequests: updated);
  }
}
