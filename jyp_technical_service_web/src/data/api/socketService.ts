// ============================================================================
// J&P TECHNICAL SERVICE - SOCKET.IO (WEB)
// Conexión en tiempo real autenticada con JWT. Reenvía todos los eventos del
// servidor a los suscriptores (el AppStore decide qué caché refrescar).
// ============================================================================

import { io, Socket } from 'socket.io-client';
import { getToken } from './apiClient';

const API_ORIGIN =
  (import.meta as any).env?.VITE_API_URL?.replace(/\/$/, '') ?? 'http://localhost:3000';

export type SocketEvent = { name: string; data: any };

type Handler = (event: SocketEvent) => void;

class SocketService {
  private socket: Socket | null = null;
  private handlers: Set<Handler> = new Set();

  connect(): void {
    const token = getToken();
    if (!token || this.socket?.connected) return;
    this.disconnect();

    // API_ORIGIN vacío (VITE_API_URL="/") significa "mismo origen"; pasar
    // undefined deja que Socket.IO use window.location correctamente.
    this.socket = io(API_ORIGIN || undefined, {
      auth: { token },
      transports: ['websocket', 'polling'],
    });

    this.socket.onAny((name: string, data: any) => {
      const event: SocketEvent = { name, data };
      this.handlers.forEach((h) => h(event));
    });
  }

  disconnect(): void {
    this.socket?.disconnect();
    this.socket = null;
  }

  isConnected(): boolean {
    return Boolean(this.socket?.connected);
  }

  /** Emite un evento arbitrario al servidor Socket.IO. */
  emit(event: string, data: any): void {
    this.socket?.emit(event, data);
  }

  /** Se une a la sala de chat de una solicitud de servicio. */
  joinChat(solicitudId: string | number): void {
    this.emit('chat:join', { solicitud_id: Number(solicitudId) });
  }

  /** Sale de la sala de chat de una solicitud de servicio. */
  leaveChat(solicitudId: string | number): void {
    this.emit('chat:leave', { solicitud_id: Number(solicitudId) });
  }

  /** Se suscribe a todos los eventos entrantes. Devuelve la función de baja. */
  subscribe(handler: Handler): () => void {
    this.handlers.add(handler);
    return () => this.handlers.delete(handler);
  }
}

export const socketService = new SocketService();
