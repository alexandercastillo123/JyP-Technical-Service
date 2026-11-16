import '../api/api_client.dart';
import '../api/api_mappers.dart';
import '../../domain/technician/models/technician_models.dart';
import '../../domain/technician/repositories/technician_repository.dart';

class TechnicianRepositoryImpl implements ITechnicianRepository {
  final ApiClient _api;

  TechnicianRepositoryImpl({ApiClient? api}) : _api = api ?? ApiClient();

  @override
  Future<TechWallet> getWallet(String technicianId) async {
    final resumen = await _api.get<Map<String, dynamic>>('/wallet');
    final movimientos = await _api.get<Map<String, dynamic>>('/wallet/movements');
    return TechWallet(
      currentBalance: parseDouble(resumen.data!['saldo_disponible']),
      blockedBalance: parseDouble(resumen.data!['comision_pendiente']),
      totalEarnings: parseDouble(resumen.data!['ganancias_totales']),
      transactions: (movimientos.data!['movimientos'] as List<dynamic>)
          .map((m) => walletTransactionFromBackend(m as Map<String, dynamic>))
          .toList(),
    );
  }

  @override
  Future<TechWallet> rechargeBalance({
    required String technicianId,
    required double amount,
    required String paymentMethod,
  }) async {
    // La recarga la gestiona el admin (AJUSTE_ADMIN); devolvemos el estado actual.
    return getWallet(technicianId);
  }

  @override
  Future<TechStats> getStats(String technicianId) async {
    final res = await _api.get<Map<String, dynamic>>('/technicians/stats');
    final j = res.data!;
    return TechStats(
      completedJobs: parseInt(j['servicios_completados']),
      rating: parseDouble(j['calificacion_promedio'], 5),
      reviewsCount: parseInt(j['total_resenas']),
      acceptanceRate: parseDouble(j['tasa_aceptacion']),
      onTimeDeliveries: 100,
    );
  }

  @override
  Future<void> toggleAvailability(String technicianId, bool isAvailable) async {
    await _api.put<Map<String, dynamic>>(
      '/technicians/availability',
      data: {'disponible': isAvailable},
    );
  }
}
