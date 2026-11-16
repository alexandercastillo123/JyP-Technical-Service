import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../data/api/api_client.dart';

class AppNotification {
  final String id;
  final String title;
  final String message;
  final String type;
  final String? urlAccion;
  final bool isRead;
  final DateTime createdAt;

  const AppNotification({
    required this.id,
    required this.title,
    required this.message,
    required this.type,
    this.urlAccion,
    required this.isRead,
    required this.createdAt,
  });
}

class NotificationsState {
  final List<AppNotification> notifications;
  final int unreadCount;
  final bool isLoading;

  const NotificationsState({
    this.notifications = const [],
    this.unreadCount = 0,
    this.isLoading = false,
  });

  NotificationsState copyWith({
    List<AppNotification>? notifications,
    int? unreadCount,
    bool? isLoading,
  }) {
    return NotificationsState(
      notifications: notifications ?? this.notifications,
      unreadCount: unreadCount ?? this.unreadCount,
      isLoading: isLoading ?? this.isLoading,
    );
  }
}

/// Bandeja de notificaciones del backend (/api/notifications).
class NotificationsController extends StateNotifier<NotificationsState> {
  final ApiClient _api;

  NotificationsController(this._api) : super(const NotificationsState()) {
    load();
  }

  Future<void> load() async {
    state = state.copyWith(isLoading: true);
    try {
      final res = await _api.get<Map<String, dynamic>>('/notifications');
      final list = (res.data!['notificaciones'] as List<dynamic>)
          .map((n) => _map(n as Map<String, dynamic>))
          .toList();
      final unread = await _unread();
      state = state.copyWith(notifications: list, unreadCount: unread, isLoading: false);
    } catch (_) {
      state = state.copyWith(isLoading: false);
    }
  }

  Future<int> _unread() async {
    try {
      final res = await _api.get<Map<String, dynamic>>('/notifications/unread-count');
      return (res.data!['total'] as num?)?.toInt() ?? 0;
    } catch (_) {
      return 0;
    }
  }

  Future<void> markAllRead() async {
    await _api.post<Map<String, dynamic>>('/notifications/read-all');
    state = state.copyWith(
      unreadCount: 0,
      notifications: state.notifications
          .map((n) => AppNotification(
                id: n.id,
                title: n.title,
                message: n.message,
                type: n.type,
                urlAccion: n.urlAccion,
                isRead: true,
                createdAt: n.createdAt,
              ))
          .toList(),
    );
  }

  Future<void> markRead(String id) async {
    await _api.post<Map<String, dynamic>>('/notifications/$id/read');
    state = state.copyWith(
      unreadCount: state.unreadCount > 0 ? state.unreadCount - 1 : 0,
      notifications: state.notifications
          .map((n) => n.id == id
              ? AppNotification(
                  id: n.id,
                  title: n.title,
                  message: n.message,
                  type: n.type,
                  urlAccion: n.urlAccion,
                  isRead: true,
                  createdAt: n.createdAt,
                )
              : n)
          .toList(),
    );
  }

  /// Llamado por el socket cuando llega una notificación nueva.
  void onNewNotification() {
    load();
  }

  AppNotification _map(Map<String, dynamic> j) {
    DateTime parsed;
    try {
      parsed = DateTime.parse(j['creado_en'].toString());
    } catch (_) {
      parsed = DateTime.now();
    }
    return AppNotification(
      id: j['id'].toString(),
      title: j['titulo']?.toString() ?? 'Notificación',
      message: j['mensaje']?.toString() ?? '',
      type: j['tipo']?.toString() ?? 'SISTEMA',
      urlAccion: j['url_accion'] as String?,
      isRead: j['leido'] == 1 || j['leido'] == true,
      createdAt: parsed,
    );
  }
}
