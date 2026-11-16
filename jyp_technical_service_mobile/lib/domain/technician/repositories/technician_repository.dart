import '../models/technician_models.dart';

abstract class ITechnicianRepository {
  Future<TechWallet> getWallet(String technicianId);
  Future<TechWallet> rechargeBalance({
    required String technicianId,
    required double amount,
    required String paymentMethod,
  });
  Future<TechStats> getStats(String technicianId);
  Future<void> toggleAvailability(String technicianId, bool isAvailable);
}
