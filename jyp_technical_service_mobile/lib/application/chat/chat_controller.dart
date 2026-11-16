import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../domain/chat/models/chat_models.dart';
import '../../domain/chat/repositories/chat_repository.dart';

class ChatState {
  final List<ChatConversation> conversations;
  final Map<String, List<ChatMessage>> messagesByChat;
  final bool isLoading;
  final String? error;

  const ChatState({
    this.conversations = const [],
    this.messagesByChat = const {},
    this.isLoading = false,
    this.error,
  });

  ChatState copyWith({
    List<ChatConversation>? conversations,
    Map<String, List<ChatMessage>>? messagesByChat,
    bool? isLoading,
    String? error,
  }) {
    return ChatState(
      conversations: conversations ?? this.conversations,
      messagesByChat: messagesByChat ?? this.messagesByChat,
      isLoading: isLoading ?? this.isLoading,
      error: error,
    );
  }
}

class ChatController extends StateNotifier<ChatState> {
  final IChatRepository _repository;

  ChatController(this._repository) : super(const ChatState()) {
    loadConversations();
  }

  Future<void> loadConversations({String? userId}) async {
    try {
      final list = await _repository.getConversations(userId ?? '');
      state = state.copyWith(conversations: list);
    } catch (e) {
      state = state.copyWith(error: e.toString());
    }
  }

  Future<void> loadMessages(String chatId, {String? currentUserId}) async {
    try {
      final msgs = await _repository.getMessages(chatId, currentUserId ?? '');
      final map = Map<String, List<ChatMessage>>.from(state.messagesByChat);
      map[chatId] = msgs;
      state = state.copyWith(messagesByChat: map);
    } catch (e) {
      state = state.copyWith(error: e.toString());
    }
  }

  Future<void> sendMessage({
    required String chatId,
    required String senderId,
    required String senderName,
    required String text,
  }) async {
    if (text.trim().isEmpty) return;
    try {
      final msg = await _repository.sendMessage(
        conversationId: chatId,
        senderId: senderId,
        senderName: senderName,
        text: text.trim(),
      );

      final map = Map<String, List<ChatMessage>>.from(state.messagesByChat);
      final currentList = List<ChatMessage>.from(map[chatId] ?? [])..add(msg);
      map[chatId] = currentList;
      state = state.copyWith(messagesByChat: map);
      loadConversations(userId: senderId);
    } catch (e) {
      state = state.copyWith(error: e.toString());
    }
  }

  /// Mensaje recibido en tiempo real por Socket.IO.
  /// El remitente se compara con el perfil para marcar isMe.
  void onIncomingMessage(Map<String, dynamic> data, {String? currentUserId}) {
    final chatId = data['solicitud_id']?.toString() ?? '';
    if (chatId.isEmpty) return;
    final map = Map<String, List<ChatMessage>>.from(state.messagesByChat);
    final exists = (map[chatId] ?? []).any((m) => m.id == data['id']?.toString());
    if (exists) return;
    final senderId = data['remitente_id']?.toString() ?? '';
    final me = currentUserId ?? senderId;
    final msg = ChatMessage(
      id: data['id']?.toString() ?? DateTime.now().toIso8601String(),
      conversationId: chatId,
      senderId: senderId,
      senderName: data['remitente_nombre']?.toString() ?? 'Usuario',
      isMe: senderId.isNotEmpty && senderId == me,
      text: data['contenido']?.toString() ?? '',
      timestamp: DateTime.tryParse(data['created_at']?.toString() ?? '') ?? DateTime.now(),
      isRead: false,
    );
    final currentList = List<ChatMessage>.from(map[chatId] ?? [])..add(msg);
    map[chatId] = currentList;
    state = state.copyWith(messagesByChat: map);
  }
}
