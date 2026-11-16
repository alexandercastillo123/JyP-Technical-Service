import '../api/api_client.dart';
import '../api/api_mappers.dart';
import '../../domain/chat/models/chat_models.dart';
import '../../domain/chat/repositories/chat_repository.dart';

class ChatRepositoryImpl implements IChatRepository {
  final ApiClient _api;

  ChatRepositoryImpl({ApiClient? api}) : _api = api ?? ApiClient();

  String _cachedUserId = '';

  Future<String> _currentUserId() async {
    if (_cachedUserId.isNotEmpty) return _cachedUserId;
    try {
      final res = await _api.get<Map<String, dynamic>>('/auth/profile');
      _cachedUserId = parseString(res.data!['id']);
    } catch (_) {
      _cachedUserId = '';
    }
    return _cachedUserId;
  }

  @override
  Future<List<ChatConversation>> getConversations(String userId) async {
    final res = await _api.get<Map<String, dynamic>>('/chat/conversations');
    return (res.data!['conversaciones'] as List<dynamic>)
        .map((c) => conversationFromBackend(c as Map<String, dynamic>))
        .toList();
  }

  @override
  Future<List<ChatMessage>> getMessages(String conversationId, String currentUserId) async {
    final me = await _currentUserId();
    final res = await _api.get<Map<String, dynamic>>('/chat/$conversationId');
    final mensajes = (res.data!['mensajes'] as List<dynamic>)
        .map((m) => chatMessageFromBackend(m as Map<String, dynamic>, me))
        .toList();
    // Marcar lectura de forma best-effort
    try {
      await _api.post<Map<String, dynamic>>('/chat/$conversationId/leido');
    } catch (_) {}
    return mensajes;
  }

  @override
  Future<ChatMessage> sendMessage({
    required String conversationId,
    required String senderId,
    required String senderName,
    required String text,
  }) async {
    final me = await _currentUserId();
    final res = await _api.post<Map<String, dynamic>>(
      '/chat/$conversationId',
      data: {'contenido': text, 'tipo': 'TEXTO'},
    );
    return chatMessageFromBackend(res.data!, me);
  }
}
