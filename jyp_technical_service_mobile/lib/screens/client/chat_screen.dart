import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:intl/intl.dart';
import '../../application/providers.dart';
import '../../data/api/socket_service.dart';
import '../../theme/app_theme.dart';

class ChatScreen extends ConsumerStatefulWidget {
  final String chatId;

  const ChatScreen({
    super.key,
    required this.chatId,
  });

  @override
  ConsumerState<ChatScreen> createState() => _ChatScreenState();
}

class _ChatScreenState extends ConsumerState<ChatScreen> {
  final _messageController = TextEditingController();
  final _scrollController = ScrollController();
  StreamSubscription? _socketSub;
  StreamSubscription? _statusSub;

  @override
  void initState() {
    super.initState();
    final socket = ref.read(socketServiceProvider);

    // Unirse inmediatamente si ya está conectado
    if (socket.isConnected) {
      socket.joinChat(widget.chatId);
    }

    // Reunirse al chat cada vez que el socket se conecte (login o reconexión)
    _statusSub = socket.status.listen((status) {
      if (status == SocketConnectionStatus.connected) {
        socket.joinChat(widget.chatId);
      }
    });

    // Escuchar mensajes entrantes en tiempo real (chat:receive_message via bridge)
    _socketSub = socket.events.listen((event) {
      if (event.name == 'connection' && event.data['connected'] == true) {
        socket.joinChat(widget.chatId);
      }
    });

    Future.microtask(() {
      if (!mounted) return;
      ref.read(chatProvider.notifier).loadMessages(widget.chatId);
    });
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (ref.read(socketServiceProvider).isConnected) {
      ref.read(socketServiceProvider).joinChat(widget.chatId);
    }
  }

  @override
  void dispose() {
    _socketSub?.cancel();
    _statusSub?.cancel();
    try {
      ref.read(socketServiceProvider).leaveChat(widget.chatId);
    } catch (_) {}
    _messageController.dispose();
    _scrollController.dispose();
    super.dispose();
  }

  void _sendMessage() {
    final text = _messageController.text.trim();
    if (text.isEmpty) return;

    final user = ref.read(authProvider).user;
    ref.read(chatProvider.notifier).sendMessage(
          chatId: widget.chatId,
          senderId: user?.id ?? '',
          senderName: user?.fullName ?? 'Yo',
          text: text,
        );

    _messageController.clear();
    _scrollToBottom();
  }

  void _scrollToBottom() {
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (_scrollController.hasClients) {
        _scrollController.animateTo(
          _scrollController.position.maxScrollExtent,
          duration: const Duration(milliseconds: 300),
          curve: Curves.easeOut,
        );
      }
    });
  }

  @override
  Widget build(BuildContext context) {
    final chatState = ref.watch(chatProvider);
    final messages = chatState.messagesByChat[widget.chatId] ?? [];
    final conv = chatState.conversations.any((c) => c.id == widget.chatId)
        ? chatState.conversations.firstWhere((c) => c.id == widget.chatId)
        : ChatConversation(
            id: widget.chatId,
            otherUserId: '',
            otherUserName: 'Chat del servicio',
            otherUserRole: 'Conversación',
            lastMessage: '',
            lastMessageTime: DateTime.now(),
          );

    return Scaffold(
      appBar: AppBar(
        backgroundColor: AppColors.bgDark,
        elevation: 1,
        titleSpacing: 0,
        leading: IconButton(
          icon: const Icon(Icons.arrow_back_ios_new_rounded, size: 18),
          onPressed: () => context.pop(),
        ),
        title: Row(
          children: [
            Stack(
              children: [
                CircleAvatar(
                  radius: 19,
                  backgroundImage: conv.otherUserAvatar != null
                      ? NetworkImage(conv.otherUserAvatar!)
                      : null,
                  child: conv.otherUserAvatar == null ? const Icon(Icons.person) : null,
                ),
                if (conv.isOnline)
                  Positioned(
                    right: 0,
                    bottom: 0,
                    child: Container(
                      width: 10,
                      height: 10,
                      decoration: BoxDecoration(
                        color: AppColors.success,
                        shape: BoxShape.circle,
                        border: Border.all(color: AppColors.bgDark, width: 1.5),
                      ),
                    ),
                  ),
              ],
            ),
            const SizedBox(width: 10),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    conv.otherUserName,
                    style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14),
                  ),
                  Text(
                    conv.isOnline ? 'En línea • ${conv.otherUserRole}' : conv.otherUserRole,
                    style: TextStyle(
                      fontSize: 11,
                      color: conv.isOnline ? AppColors.primary : AppColors.textMuted,
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
        actions: [
          Consumer(
            builder: (_, ref, __) {
              final status = ref.watch(socketConnectionStatusProvider);
              return status.when(
                data: (s) => _ConnectionChip(status: s),
                loading: () => const _ConnectionChip(status: SocketConnectionStatus.connecting),
                error: (_, __) => const _ConnectionChip(status: SocketConnectionStatus.error),
              );
            },
          ),
          IconButton(
            icon: const Icon(Icons.phone_outlined, size: 22),
            onPressed: () {
              ScaffoldMessenger.of(context).showSnackBar(
                const SnackBar(content: Text('Iniciando llamada segura a través de centralita J&P...')),
              );
            },
          ),
        ],
      ),
      body: Container(
        decoration: const BoxDecoration(gradient: AppColors.gradientDark),
        child: Column(
          children: [
            // Security badge
            Container(
              margin: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
              decoration: BoxDecoration(
                color: AppColors.surface1.withOpacity(0.8),
                borderRadius: BorderRadius.circular(8),
              ),
              child: const Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Icon(Icons.lock_outline, size: 12, color: AppColors.textMuted),
                  SizedBox(width: 6),
                  Text(
                    'Chat intermediado y cifrado por J&P Technical Service',
                    style: TextStyle(fontSize: 11, color: AppColors.textMuted),
                  ),
                ],
              ),
            ),

            // Messages ListView
            Expanded(
              child: ListView.builder(
                controller: _scrollController,
                padding: const EdgeInsets.all(16),
                itemCount: messages.length,
                itemBuilder: (context, i) {
                  final msg = messages[i];
                  final isMe = msg.isMe;

                  return Align(
                    alignment: isMe ? Alignment.centerRight : Alignment.centerLeft,
                    child: Container(
                      margin: const EdgeInsets.only(bottom: 8),
                      constraints: BoxConstraints(
                        maxWidth: MediaQuery.of(context).size.width * 0.76,
                      ),
                      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
                      decoration: BoxDecoration(
                        color: isMe ? AppColors.primarySurface : AppColors.surface2,
                        borderRadius: BorderRadius.only(
                          topLeft: const Radius.circular(16),
                          topRight: const Radius.circular(16),
                          bottomLeft: Radius.circular(isMe ? 16 : 4),
                          bottomRight: Radius.circular(isMe ? 4 : 16),
                        ),
                        border: Border.all(
                          color: isMe ? AppColors.primary.withOpacity(0.5) : AppColors.border,
                        ),
                      ),
                      child: Column(
                        crossAxisAlignment:
                            isMe ? CrossAxisAlignment.end : CrossAxisAlignment.start,
                        children: [
                          Text(
                            msg.text,
                            style: TextStyle(
                              color: isMe ? AppColors.textPrimary : AppColors.textPrimary,
                              fontSize: 14,
                            ),
                          ),
                          const SizedBox(height: 4),
                          Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Text(
                                DateFormat('hh:mm a').format(msg.timestamp),
                                style: const TextStyle(fontSize: 10, color: AppColors.textMuted),
                              ),
                              if (isMe) ...[
                                const SizedBox(width: 4),
                                const Icon(Icons.done_all_rounded,
                                    size: 13, color: AppColors.primary),
                              ],
                            ],
                          ),
                        ],
                      ),
                    ),
                  );
                },
              ),
            ),

            // Bottom input bar
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
              color: AppColors.surface1,
              child: SafeArea(
                child: Row(
                  children: [
                    IconButton(
                      icon: const Icon(Icons.attach_file_rounded, color: AppColors.textMuted),
                      onPressed: () {
                        ScaffoldMessenger.of(context).showSnackBar(
                          const SnackBar(content: Text('Adjuntar imagen o reporte de diagnóstico')),
                        );
                      },
                    ),
                    Expanded(
                      child: Container(
                        padding: const EdgeInsets.symmetric(horizontal: 14),
                        decoration: BoxDecoration(
                          color: AppColors.bgDark,
                          borderRadius: BorderRadius.circular(24),
                          border: Border.all(color: AppColors.border),
                        ),
                        child: TextField(
                          controller: _messageController,
                          textCapitalization: TextCapitalization.sentences,
                          decoration: const InputDecoration(
                            hintText: 'Escribe un mensaje...',
                            border: InputBorder.none,
                            contentPadding: EdgeInsets.symmetric(vertical: 10),
                          ),
                          onSubmitted: (_) => _sendMessage(),
                        ),
                      ),
                    ),
                    const SizedBox(width: 8),
                    CircleAvatar(
                      backgroundColor: AppColors.primary,
                      radius: 22,
                      child: IconButton(
                        icon: const Icon(Icons.send_rounded,
                            color: Color(0xFF001A00), size: 18),
                        onPressed: _sendMessage,
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// Chip visual que indica si el socket está conectado al backend.
class _ConnectionChip extends StatelessWidget {
  final SocketConnectionStatus status;

  const _ConnectionChip({required this.status});

  @override
  Widget build(BuildContext context) {
    Color color;
    IconData icon;
    String tooltip;

    switch (status) {
      case SocketConnectionStatus.connected:
        color = AppColors.success;
        icon = Icons.wifi;
        tooltip = 'Conectado en tiempo real';
      case SocketConnectionStatus.connecting:
        color = AppColors.warning;
        icon = Icons.wifi_outlined;
        tooltip = 'Conectando...';
      case SocketConnectionStatus.disconnected:
        color = AppColors.error;
        icon = Icons.wifi_off;
        tooltip = 'Desconectado';
      case SocketConnectionStatus.error:
        color = AppColors.error;
        icon = Icons.wifi_off;
        tooltip = 'Error de conexión';
    }

    return Tooltip(
      message: tooltip,
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 8),
        child: Icon(icon, size: 16, color: color),
      ),
    );
  }
}
