import { Server as HttpServer } from 'http';
import { Server, Socket } from 'socket.io';
import { JwtService } from '@shared/infrastructure/jwt.service';
import { pool } from '@shared/infrastructure/database';
import { env } from '@config/env';

let io: Server | null = null;

export interface SocketUser {
  id: number;
  correo: string;
  rol: string;
}

export function initSocket(server: HttpServer): Server {
  io = new Server(server, {
    cors: {
      origin: env.CORS_ORIGIN === '*' ? '*' : env.CORS_ORIGIN.split(',').map((o) => o.trim()),
      methods: ['GET', 'POST', 'PUT', 'DELETE'],
      credentials: true,
    },
  });

  io.use((socket: Socket, next) => {
    const token =
      socket.handshake.auth?.token ||
      socket.handshake.headers?.authorization?.replace('Bearer ', '');
    const origin = socket.handshake.headers.origin;

    console.log(`[Socket.IO] Handshake attempt from origin: ${origin ?? 'none'}`);

    if (token) {
      const payload = JwtService.verify(token);
      if (payload) {
        (socket as any).user = {
          id: payload.id,
          correo: payload.correo,
          rol: payload.rol,
        } as SocketUser;
        console.log(`[Socket.IO] Auth OK for user: ${payload.correo} (${payload.rol})`);
        next();
        return;
      }
      console.log('[Socket.IO] Auth failed: invalid token');
    } else {
      console.log('[Socket.IO] Auth failed: no token provided');
    }
    // Seguridad: no se aceptan conexiones anónimas (PROP-01).
    next(new Error('No autorizado: se requiere un token JWT válido.'));
  });

  io.on('connection', async (socket: Socket) => {
    const user = (socket as any).user as SocketUser;

    socket.join(`user_${user.id}`);
    socket.join(`role_${user.rol}`);
    console.log(`[Socket.IO] Usuario conectado: ${user.correo} (Rol: ${user.rol}, Socket: ${socket.id})`);

    socket.on('disconnect', () => {
      console.log(`[Socket.IO] Usuario desconectado: ${user.correo} (Socket: ${socket.id})`);
    });
    // Las sucursales escuchan su propia sala para pedidos y solicitudes directas
    if (user.rol === 'sucursal') {
      try {
        const [rows]: any = await pool.query(
          'SELECT id FROM Sucursal WHERE Usuario_id = ?',
          [user.id]
        );
        if (rows.length > 0) {
          socket.join(`branch_${rows[0].id}`);
        }
      } catch {
        // Sin DB el join a sala de sucursal se omite.
      }
    }

    // Unirse a sala de chat de servicio específico.
    // Seguridad (PROP-01): solo participan el cliente dueño, el técnico asignado,
    // el gestor de la sucursal receptora o un admin. Se verifica contra la BD.
    socket.on('chat:join', async (data: { solicitud_id: number }) => {
      if (!data?.solicitud_id) return;
      try {
        const [rows]: any = await pool.query(
          `SELECT c.Usuario_id AS cliente_uid, t.Usuario_id AS tecnico_uid, su.Usuario_id AS sucursal_uid
           FROM SolicitudServicio ss
           JOIN Cliente c ON ss.Cliente_id = c.id
           LEFT JOIN Tecnico t ON ss.Tecnico_id = t.id
           LEFT JOIN Sucursal su ON ss.Sucursal_id = su.id
           WHERE ss.id = ?`,
          [data.solicitud_id]
        );
        if (rows.length === 0) {
          socket.emit('chat:error', { message: 'Solicitud no encontrada.' });
          return;
        }
        const participantes = [rows[0].cliente_uid, rows[0].tecnico_uid, rows[0].sucursal_uid];
        if (user.rol !== 'admin' && !participantes.includes(user.id)) {
          socket.emit('chat:error', { message: 'No participas de este servicio.' });
          return;
        }
        const roomName = `chat_${data.solicitud_id}`;
        socket.join(roomName);
        console.log(`[Socket.IO] ${user.correo} unido a sala ${roomName}`);
      } catch {
        socket.emit('chat:error', { message: 'No se pudo unir a la sala de chat.' });
      }
    });

    // Salir de sala de chat
    socket.on('chat:leave', (data: { solicitud_id: number }) => {
      if (data?.solicitud_id) {
        socket.leave(`chat_${data.solicitud_id}`);
      }
    });

    // Indicador "escribiendo..." — se retransmite solo a la sala del chat
    socket.on('chat:typing', (data: { solicitud_id: number; nombre?: string }) => {
      if (user && data?.solicitud_id) {
        socket.to(`chat_${data.solicitud_id}`).emit('chat:typing', {
          solicitud_id: data.solicitud_id,
          usuario_id: user.id,
          nombre: data.nombre || user.correo,
        });
      }
    });

    // Actualización de ubicación GPS del técnico.
    // Regla de negocio: la ubicación se emite ÚNICAMENTE a la sala del servicio activo
    // (cliente asignado), nunca como broadcast global.
    socket.on('technician:location_update', async (data: { latitud: number; longitud: number; solicitud_id?: number }) => {
      if (!user || user.rol !== 'tecnico') return;

      const payload = {
        tecnico_usuario_id: user.id,
        latitud: data.latitud,
        longitud: data.longitud,
        timestamp: new Date().toISOString(),
      };

      let solicitudId = data.solicitud_id;
      try {
        if (!solicitudId) {
          const [rows]: any = await pool.query(
            `SELECT ss.id FROM SolicitudServicio ss
             JOIN Tecnico t ON ss.Tecnico_id = t.id
             WHERE t.Usuario_id = ? AND ss.estado IN ('ASIGNADO', 'EN_CAMINO', 'EN_PUNTO')
             ORDER BY ss.creado_en DESC LIMIT 1`,
            [user.id]
          );
          solicitudId = rows.length > 0 ? rows[0].id : undefined;
        }
      } catch {
        solicitudId = undefined;
      }

      if (solicitudId) {
        io?.to(`chat_${solicitudId}`).emit('technician:location_update', { ...payload, solicitud_id: solicitudId });
      } else {
        // Sin servicio activo solo confirma al propio técnico
        socket.emit('technician:location_update', payload);
      }
    });

    socket.on('disconnect', () => {
      console.log(`[Socket.IO] Socket desconectado: ${socket.id}`);
    });
  });

  return io;
}

export function getIO(): Server {
  if (!io) {
    throw new Error('Socket.io no ha sido inicializado aún.');
  }
  return io;
}

// Helpers para emitir eventos de negocio en tiempo real

export function notifyNearbyTechnicians(technicianUserIds: number[], serviceRequest: any): void {
  if (!io) return;
  technicianUserIds.forEach(userId => {
    io?.to(`user_${userId}`).emit('service:new_request', serviceRequest);
  });
  io.to('role_tecnico').emit('service:marketplace_update', serviceRequest);
}

export function notifyBranchDirectRequest(sucursalId: number, serviceRequest: any): void {
  if (!io) return;
  io.to(`branch_${sucursalId}`).emit('service:direct_request', serviceRequest);
}

export function notifyClientNewOffer(clientUserId: number, offerData: any): void {
  if (!io) return;
  io.to(`user_${clientUserId}`).emit('service:new_offer', offerData);
}

export function notifyOfferAccepted(technicianUserId: number, payload: any): void {
  if (!io) return;
  io.to(`user_${technicianUserId}`).emit('service:offer_accepted', payload);
}

export function notifyServiceStatusUpdate(solicitudId: number, statusData: any): void {
  if (!io) return;
  io.to(`chat_${solicitudId}`).emit('service:status_update', statusData);
  io.to(`user_${statusData.cliente_usuario_id ?? 0}`).emit('service:status_update', statusData);
}

export function notifyServiceCancelled(solicitudId: number, cancelData: any): void {
  if (!io) return;
  io.to(`chat_${solicitudId}`).emit('service:cancelled', cancelData);
  // Los técnicos y sucursales del marketplace deben quitar la solicitud de su
  // radar aunque no participen del chat (aún bloqueado para ellos).
  io.to('role_tecnico').emit('service:cancelled', cancelData);
  io.to('role_sucursal').emit('service:cancelled', cancelData);
}

/** Avisa (solo informativo) a quienes postularon y no fueron elegidos. */
export function notifyOfferNotSelected(target: { usuarioId?: number; sucursalId?: number }, payload: any): void {
  if (!io) return;
  if (target.usuarioId) {
    io.to(`user_${target.usuarioId}`).emit('service:offer_not_selected', payload);
  }
  if (target.sucursalId) {
    io.to(`branch_${target.sucursalId}`).emit('service:offer_not_selected', payload);
  }
}

export function emitChatMessage(solicitudId: number, message: any): void {
  if (!io) return;
  io.to(`chat_${solicitudId}`).emit('chat:receive_message', message);
}

export function notifyBranchNewOrder(branchId: number, orderData: any): void {
  if (!io) return;
  io.to(`branch_${branchId}`).emit('order:new', orderData);
  io.to('role_sucursal').emit('order:new_general', orderData);
}

export function notifyOrderStatus(compradorUserId: number, orderData: any): void {
  if (!io) return;
  io.to(`user_${compradorUserId}`).emit('order:status_update', orderData);
}
