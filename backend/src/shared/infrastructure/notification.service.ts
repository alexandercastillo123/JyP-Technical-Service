import { RowDataPacket, OkPacket } from 'mysql2';
import { pool } from '@shared/infrastructure/database';
import { getIO } from '@config/socket';

export type TipoNotificacion =
  | 'SERVICIO_NUEVA_OFERTA'
  | 'SERVICIO_OFERTA_ACEPTADA'
  | 'SERVICIO_OFERTA_NO_SELECCIONADA'
  | 'SERVICIO_EN_CAMINO'
  | 'SERVICIO_EN_PUNTO'
  | 'SERVICIO_EN_PROGRESO'
  | 'SERVICIO_FINALIZADO'
  | 'PEDIDO_NUEVO'
  | 'PEDIDO_ESTADO'
  | 'CHAT_NUEVO_MENSAJE'
  | 'SISTEMA';

export interface CrearNotificacionParams {
  usuario_id: number;
  titulo: string;
  mensaje: string;
  tipo: TipoNotificacion;
  referencia_tipo?: 'SOLICITUD' | 'PEDIDO' | 'CHAT' | 'USUARIO';
  referencia_id?: number;
  url_accion?: string;
}

/**
 * Inserta una Notificacion en BD y la emite por Socket.IO a la sala
 * privada del usuario (`user_{id}`). Se llama desde los eventos de negocio.
 */
export async function crearNotificacion(params: CrearNotificacionParams): Promise<number> {
  const [result] = await pool.query<OkPacket>(
    `INSERT INTO Notificacion (Usuario_id, titulo, mensaje, tipo, referencia_tipo, referencia_id, url_accion)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      params.usuario_id,
      params.titulo,
      params.mensaje,
      params.tipo,
      params.referencia_tipo ?? null,
      params.referencia_id ?? null,
      params.url_accion ?? null,
    ]
  );

  try {
    getIO().to(`user_${params.usuario_id}`).emit('notification:new', {
      id: result.insertId,
      ...params,
      leido: 0,
      creado_en: new Date().toISOString(),
    });
  } catch {
    // Socket no inicializado (p. ej. durante tests) — la notificación quedó en BD.
  }

  return result.insertId;
}

export async function contarNoLeidas(usuario_id: number): Promise<number> {
  const [rows] = await pool.query<RowDataPacket[]>(
    'SELECT COUNT(*) AS total FROM Notificacion WHERE Usuario_id = ? AND leido = 0',
    [usuario_id]
  );
  return Number(rows[0]?.total || 0);
}
