import { RowDataPacket, ResultSetHeader } from 'mysql2';
import { pool } from '@shared/infrastructure/database';
import { getIO } from '@config/socket';

export interface Notificacion {
  id: number;
  usuario_id: number;
  titulo: string;
  mensaje: string;
  tipo: string;
  referencia_tipo?: string;
  referencia_id?: number;
  url_accion?: string;
  leido: boolean;
  leido_en?: Date;
  creado_en: Date;
}

export class NotificationRepository {
  async getMisNotificaciones(usuario_id: number, soloNoLeidas?: boolean): Promise<Notificacion[]> {
    let query = 'SELECT * FROM Notificacion WHERE Usuario_id = ?';
    const params: any[] = [usuario_id];
    if (soloNoLeidas) query += ' AND leido = 0';
    query += ' ORDER BY creado_en DESC LIMIT 100';
    const [rows] = await pool.query<RowDataPacket[]>(query, params);
    return rows.map(r => ({
      id: r.id,
      usuario_id: r.Usuario_id,
      titulo: r.titulo,
      mensaje: r.mensaje,
      tipo: r.tipo,
      referencia_tipo: r.referencia_tipo ?? undefined,
      referencia_id: r.referencia_id ?? undefined,
      url_accion: r.url_accion ?? undefined,
      leido: Boolean(r.leido),
      leido_en: r.leido_en ?? undefined,
      creado_en: r.creado_en,
    }));
  }

  async contarNoLeidas(usuario_id: number): Promise<number> {
    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT COUNT(*) AS total FROM Notificacion WHERE Usuario_id = ? AND leido = 0',
      [usuario_id]
    );
    return Number(rows[0]?.total || 0);
  }

  async marcarLeida(id: number, usuario_id: number): Promise<boolean> {
    const [result] = await pool.query<ResultSetHeader>(
      'UPDATE Notificacion SET leido = 1, leido_en = NOW() WHERE id = ? AND Usuario_id = ?',
      [id, usuario_id]
    );
    return result.affectedRows > 0;
  }

  async marcarTodasLeidas(usuario_id: number): Promise<number> {
    const [result] = await pool.query<ResultSetHeader>(
      'UPDATE Notificacion SET leido = 1, leido_en = NOW() WHERE Usuario_id = ? AND leido = 0',
      [usuario_id]
    );
    return result.affectedRows;
  }

  /** Emite el conteo actualizado por socket para actualizar la campana en vivo. */
  async emitirConteo(usuario_id: number): Promise<void> {
    try {
      const total = await this.contarNoLeidas(usuario_id);
      getIO().to(`user_${usuario_id}`).emit('notification:unread_count', { total });
    } catch { /* socket no inicializado */ }
  }
}
