import '../models/rating_models.dart';

abstract class IRatingRepository {
  /// Catálogo de etiquetas disponibles para las reseñas.
  Future<List<RatingTag>> getTags();

  /// Reseña de servicio completado (mutua cliente↔técnico en el backend).
  Future<void> rateService({
    required int solicitudId,
    required int stars,
    String? comment,
    List<int> tagIds = const [],
  });
}
