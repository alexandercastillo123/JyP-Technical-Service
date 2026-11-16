import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:intl/intl.dart';
import '../../application/providers.dart';
import '../../theme/app_theme.dart';

class TechChatScreen extends ConsumerStatefulWidget {
  final String chatId;

  const TechChatScreen({
    super.key,
    required this.chatId,
  });

  @override
  ConsumerState<TechChatScreen> createState() => _TechChatScreenState();
}

class _TechChatScreenState extends ConsumerState<TechChatScreen> {
  final _messageController = TextEditingController();
  final _scrollController = ScrollController();
  StreamSubscription? _socketSub;

  @override
  void initState() {
    super.initState();
    final socket = ref.read(socketServiceProvider);
    if (socket.isConnected) {
      socket.joinChat(widget.chatId);
    }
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
        : null;
    final myId = ref.watch(authProvider).user?.id ?? '';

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
            CircleAvatar(
              radius: 18,
              backgroundImage: conv?.otherUserAvatar != null
                  ? NetworkImage(conv!.otherUserAvatar!)
                  : null,
              child: conv?.otherUserAvatar == null
                  ? const Icon(Icons.person, size: 18)
                  : null,
            ),
            const SizedBox(width: 10),
            Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  conv?.otherUserName ?? 'Chat del servicio',
                  style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14),
                ),
                Text(
                  conv?.otherUserRole ?? 'Conversación',
                  style: const TextStyle(fontSize: 11, color: AppColors.primary),
                ),
              ],
            ),
          ],
        ),
        actions: [
          IconButton(
            icon: const Icon(Icons.location_on_outlined, size: 22),
            tooltip: 'Ver ubicación',
            onPressed: () {
              ScaffoldMessenger.of(context).showSnackBar(
                const SnackBar(content: Text('La ubicación se comparte en el chat.')),
              );
            },
          ),
        ],
      ),
      body: Container(
        decoration: const BoxDecoration(gradient: AppColors.gradientDark),
        child: Column(
          children: [
            Expanded(
              child: ListView.builder(
                controller: _scrollController,
                padding: const EdgeInsets.all(16),
                itemCount: messages.length,
                itemBuilder: (context, i) {
                  final msg = messages[i];
                  final isMe = msg.senderId == myId || msg.isMe;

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
                        crossAxisAlignment: isMe ? CrossAxisAlignment.end : CrossAxisAlignment.start,
                        children: [
                          Text(msg.text, style: const TextStyle(fontSize: 14)),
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
                                const Icon(Icons.done_all_rounded, size: 13, color: AppColors.primary),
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
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
              color: AppColors.surface1,
              child: SafeArea(
                child: Row(
                  children: [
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
                            hintText: 'Mensaje para el cliente...',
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
                        icon: const Icon(Icons.send_rounded, color: Color(0xFF001A00), size: 18),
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
