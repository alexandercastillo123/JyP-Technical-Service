import 'dart:async';

import 'package:socket_io_client/socket_io_client.dart' as io;

import '../../core/constants/app_constants.dart';

/// Eventos de negocio retransmitidos por Socket.IO del backend.
class SocketEvent {
  final String name;
  final Map<String, dynamic> data;

  SocketEvent(this.name, this.data);
}

/// Estado de conexión del socket.
enum SocketConnectionStatus { connecting, connected, disconnected, error }

/// Cliente Socket.IO autenticado con JWT.
/// Se conecta tras el login y expone streams para que los controllers
/// reaccionen en tiempo real (ofertas, estados, chat y notificaciones).
class SocketService {
  io.Socket? _socket;
  final _eventsController = StreamController<SocketEvent>.broadcast();
  final _statusController = StreamController<SocketConnectionStatus>.broadcast();

  /// Salas de chat a las que el usuario se ha unido. Se vuelven a unir tras
  /// una reconexión automática para no perder los mensajes en tiempo real.
  final Set<String> _joinedChats = {};

  Stream<SocketEvent> get events => _eventsController.stream;
  Stream<SocketConnectionStatus> get status => _statusController.stream;

  SocketConnectionStatus _currentStatus = SocketConnectionStatus.disconnected;

  SocketConnectionStatus get connectionStatus => _currentStatus;
  bool get isConnected => _socket?.connected ?? false;

  void _setStatus(SocketConnectionStatus status) {
    if (_currentStatus == status) return;
    _currentStatus = status;
    _statusController.add(status);
  }

  Future<void> connect(String token) async {
    await disconnect(clearChats: false);
    _setStatus(SocketConnectionStatus.connecting);

    _socket = io.io(
      AppConstants.apiOrigin,
      io.OptionBuilder()
          .setTransports(['websocket', 'polling'])
          .enableReconnection()
          .setReconnectionAttempts(10)
          .setReconnectionDelay(2000)
          .setAuth({'token': token})
          .build(),
    );

    _socket!
      ..onConnect((_) {
        _setStatus(SocketConnectionStatus.connected);
        _eventsController
            .add(SocketEvent('connection', {'connected': true}));
        // Reunirse a todas las salas de chat tras conectar (login o reconexión).
        for (final solicitudId in _joinedChats) {
          _socket?.emit('chat:join', {'solicitud_id': solicitudId});
        }
      })
      ..onDisconnect((_) {
        _setStatus(SocketConnectionStatus.disconnected);
        _eventsController
            .add(SocketEvent('connection', {'connected': false}));
      })
      ..onConnectError((error) {
        _setStatus(SocketConnectionStatus.error);
        _eventsController.add(SocketEvent(
            'connection', {'connected': false, 'error': error.toString()}));
      })
      ..onError((error) {
        _setStatus(SocketConnectionStatus.error);
        _eventsController.add(SocketEvent('socket_error',
            {'message': error.toString()}));
      });

    // Eventos de negocio del backend
    const businessEvents = [
      'service:new_request',
      'service:new_offer',
      'service:offer_accepted',
      'service:offer_not_selected',
      'service:status_update',
      'service:cancelled',
      'service:direct_request',
      'chat:receive_message',
      'chat:typing',
      'chat:error',
      'chat:read',
      'order:new',
      'order:status_update',
      'notification:new',
      'notification:unread_count',
      'technician:location_update',
    ];

    for (final event in businessEvents) {
      _socket!.on(event, (data) {
        _eventsController.add(SocketEvent(
          event,
          data is Map<String, dynamic> ? data : <String, dynamic>{},
        ));
      });
    }
  }

  void joinChat(String solicitudId) {
    _joinedChats.add(solicitudId);
    if (_socket?.connected == true) {
      _socket?.emit('chat:join', {'solicitud_id': solicitudId});
    }
  }

  void leaveChat(String solicitudId) {
    _joinedChats.remove(solicitudId);
    _socket?.emit('chat:leave', {'solicitud_id': solicitudId});
  }

  void sendTyping(String solicitudId, String nombre) {
    _socket?.emit('chat:typing', {'solicitud_id': solicitudId, 'nombre': nombre});
  }

  void updateLocation(double lat, double lng) {
    _socket?.emit('technician:location_update',
        {'latitud': lat, 'longitud': lng});
  }

  Future<void> disconnect({bool clearChats = true}) async {
    if (clearChats) _joinedChats.clear();
    _socket?.dispose();
    _socket = null;
    _setStatus(SocketConnectionStatus.disconnected);
  }

  void dispose() {
    disconnect(clearChats: true);
    _eventsController.close();
    _statusController.close();
  }
}
