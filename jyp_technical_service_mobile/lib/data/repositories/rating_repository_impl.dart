import '../api/api_client.dart';
import '../../domain/ratings/models/rating_models.dart';
import '../../domain/ratings/repositories/rating_repository.dart';

class RatingRepositoryImpl implements IRatingRepository {
  final ApiClient _api;

  RatingRepositoryImpl({ApiClient? api}) : _api = api ?? ApiClient();

  @override
  Future<List<RatingTag>> getTags() async {
    final res = await _api.get<Map<String, dynamic>>('/ratings/etiquetas');
    final list = res.data?['etiquetas'] as List<dynamic>? ?? const [];
    return list
        .map((e) => RatingTag(
              id: (e['id'] as num?)?.toInt() ?? 0,
              nombre: (e['nombre'] ?? '').toString(),
            ))
        .where((t) => t.id > 0)
        .toList();
  }

  @override
  Future<void> rateService({
    required int solicitudId,
    required int stars,
    String? comment,
    List<int> tagIds = const [],
  }) async {
    await _api.post<Map<String, dynamic>>(
      '/ratings',
      data: {
        'tipo_resena': 'SERVICIO',
        'solicitud_id': solicitudId,
        'calificacion': stars,
        if (comment != null && comment.trim().isNotEmpty)
          'comentario': comment.trim(),
        if (tagIds.isNotEmpty) 'etiqueta_ids': tagIds,
      },
    );
  }
}
