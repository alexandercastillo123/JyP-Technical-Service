import '../models/chat_models.dart';

abstract class IChatRepository {
  Future<List<ChatConversation>> getConversations(String userId);
  Future<List<ChatMessage>> getMessages(String conversationId, String currentUserId);
  Future<ChatMessage> sendMessage({
    required String conversationId,
    required String senderId,
    required String senderName,
    required String text,
  });
}
