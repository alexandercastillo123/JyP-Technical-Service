import '../models/service_models.dart';

abstract class IServiceRepository {
  Future<List<ServiceRequest>> getClientRequests(String clientId);
  Future<List<ServiceRequest>> getOpenMarketplaceRequests();
  Future<ServiceRequest> getRequestById(String id);
  Future<ServiceRequest> createRequest(ServiceRequest request);
  Future<void> submitOffer(TechnicianOffer offer);
  Future<ServiceRequest> acceptOffer(String requestId, String offerId);
  Future<void> cancelRequest(String requestId, String reason);
  Future<List<ServiceCategory>> getCategories();
  Future<List<ServiceSpecialty>> getSpecialties();
}
