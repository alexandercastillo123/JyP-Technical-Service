import { RowDataPacket, ResultSetHeader } from 'mysql2';
import { pool } from '@shared/infrastructure/database';
import { IMessageRepository, SendMessageData } from '../../domain/interfaces/message-repository.interface';
import { Mensaje } from '../../domain/entities/message.entity';
import { emitChatMessage, getIO } from '@config/socket';
import { crearNotificacion } from '@shared/infrastructure/notification.service';

export class MessageRepository implements IMessageRepository {
  /** Solo cliente dueño, técnico asignado o sucursal receptora participan del chat. */
  async esParticipante(solicitud_id: number, usuario_id: number): Promise<boolean> {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT 1
       FROM SolicitudServicio ss
       LEFT JOIN Cliente c ON ss.Cliente_id = c.id
       LEFT JOIN Tecnico t ON ss.Tecnico_id = t.id
       LEFT JOIN Sucursal s ON ss.Sucursal_id = s.id
       WHERE ss.id = ?
         AND (c.Usuario_id = ? OR t.Usuario_id = ? OR s.Usuario_id = ? OR EXISTS (
           SELECT 1 FROM Usuario u WHERE u.id = ? AND u.rol = 'admin'
         ))
       LIMIT 1`,
      [solicitud_id, usuario_id, usuario_id, usuario_id, usuario_id]
    );
    return rows.length > 0;
  }

  async getMessages(solicitud_id: number, usuario_id: number): Promise<Mensaje[]> {
    const [solRows] = await pool.query<RowDataPacket[]>(
      'SELECT chat_habilitado, estado FROM SolicitudServicio WHERE id = ?',
      [solicitud_id]
    );

    if (solRows.length === 0) {
      throw { statusCode: 404, message: 'Solicitud de servicio no encontrada.' };
    }

    // Candado estricto: 403 mientras el chat esté bloqueado
    if (!solRows[0].chat_habilitado) {
      throw {
        statusCode: 403,
        message: 'El chat está bloqueado. Se habilitará cuando el cliente acepte una propuesta.',
      };
    }

    const [salaRows] = await pool.query<RowDataPacket[]>(
      'SELECT id FROM ChatSala WHERE SolicitudServicio_id = ?',
      [solicitud_id]
    );
    if (salaRows.length === 0) return [];

    const salaId = salaRows[0].id;

    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT m.id, m.ChatSala_id AS chat_sala_id, m.remitente_id, m.contenido, m.tipo,
              m.adjunto_url, m.latitud, m.longitud, m.leido, m.creado_en AS created_at,
              u.nombre_completo AS remitente_nombre, u.avatar_url AS remitente_avatar, u.rol AS remitente_rol
       FROM MensajeChat m
       JOIN Usuario u ON m.remitente_id = u.id
       WHERE m.ChatSala_id = ?
       ORDER BY m.creado_en ASC`,
      [salaId]
    );

    return Promise.all(rows.map(async r => {
      const [lecturas] = await pool.query<RowDataPacket[]>(
        `SELECT l.Usuario_id AS usuario_id, u.nombre_completo AS nombre, l.leido_en
         FROM MensajeChatLectura l JOIN Usuario u ON l.Usuario_id = u.id
         WHERE l.MensajeChat_id = ?`,
        [r.id]
      );
      return {
        id: r.id,
        solicitud_id,
        chat_sala_id: r.chat_sala_id,
        remitente_id: r.remitente_id,
        remitente_nombre: r.remitente_nombre,
        remitente_avatar: r.remitente_avatar,
        remitente_rol: r.remitente_rol,
        contenido: r.contenido,
        tipo: r.tipo,
        adjunto_url: r.adjunto_url ?? undefined,
        latitud: r.latitud ? Number(r.latitud) : undefined,
        longitud: r.longitud ? Number(r.longitud) : undefined,
        leido: Boolean(r.leido),
        lecturas: lecturas.map(l => ({ usuario_id: l.usuario_id, nombre: l.nombre, leido_en: l.leido_en })),
        created_at: r.created_at,
      };
    }));
  }

  async sendMessage(data: SendMessageData): Promise<Mensaje> {
    const [solRows] = await pool.query<RowDataPacket[]>(
      'SELECT Cliente_id, Tecnico_id, Sucursal_id, chat_habilitado, estado FROM SolicitudServicio WHERE id = ?',
      [data.solicitud_id]
    );

    if (solRows.length === 0) {
      throw { statusCode: 404, message: 'Solicitud de servicio no encontrada.' };
    }

    const sol = solRows[0];
    if (!sol.chat_habilitado) {
      throw {
        statusCode: 403,
        message: 'El chat no está habilitado. Se permite el envío solo cuando la propuesta fue aceptada.',
      };
    }

    let salaId: number;
    const [salaRows] = await pool.query<RowDataPacket[]>(
      'SELECT id FROM ChatSala WHERE SolicitudServicio_id = ?',
      [data.solicitud_id]
    );
    if (salaRows.length > 0) {
      salaId = salaRows[0].id;
    } else {
      const [insertSala] = await pool.query<ResultSetHeader>(
        'INSERT INTO ChatSala (SolicitudServicio_id, Cliente_id, Tecnico_id, Sucursal_id, esta_activa) VALUES (?, ?, ?, ?, 1)',
        [data.solicitud_id, sol.Cliente_id, sol.Tecnico_id, sol.Sucursal_id]
      );
      salaId = insertSala.insertId;
    }

    const tipo = data.tipo || 'TEXTO';
    const [res] = await pool.query<ResultSetHeader>(
      `INSERT INTO MensajeChat (ChatSala_id, remitente_id, contenido, tipo, adjunto_url, latitud, longitud)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [salaId, data.remitente_id, data.contenido, tipo, data.adjunto_url ?? null, data.latitud ?? null, data.longitud ?? null]
    );

    const [uRows] = await pool.query<RowDataPacket[]>(
      'SELECT nombre_completo, avatar_url, rol FROM Usuario WHERE id = ?',
      [data.remitente_id]
    );
    const remitente = uRows[0] || {};

    const nuevoMensaje: Mensaje = {
      id: res.insertId,
      solicitud_id: data.solicitud_id,
      chat_sala_id: salaId,
      remitente_id: data.remitente_id,
      remitente_nombre: remitente.nombre_completo,
      remitente_avatar: remitente.avatar_url,
      remitente_rol: remitente.rol,
      contenido: data.contenido,
      tipo,
      adjunto_url: data.adjunto_url,
      latitud: data.latitud,
      longitud: data.longitud,
      leido: false,
      created_at: new Date(),
    };

    // Recibo de lectura implícito para mensajes propios no aplica; se emite el mensaje en tiempo real
    emitChatMessage(data.solicitud_id, nuevoMensaje);

    // Notificación push/in-app a la contraparte
    try {
      const [contraRows] = await pool.query<RowDataPacket[]>(
        `SELECT DISTINCT u.id, u.id AS uid FROM SolicitudServicio ss
         LEFT JOIN Cliente c ON ss.Cliente_id = c.id
         LEFT JOIN Tecnico t ON ss.Tecnico_id = t.id
         LEFT JOIN Sucursal s ON ss.Sucursal_id = s.id
         JOIN Usuario u ON u.id IN (c.Usuario_id, t.Usuario_id, s.Usuario_id)
         WHERE ss.id = ? AND u.id != ?`,
        [data.solicitud_id, data.remitente_id]
      );
      for (const row of contraRows) {
        await crearNotificacion({
          usuario_id: row.uid,
          titulo: 'Nuevo mensaje',
          mensaje: `${remitente.nombre_completo || 'Te escribieron'}: ${data.contenido.substring(0, 80)}`,
          tipo: 'CHAT_NUEVO_MENSAJE',
          referencia_tipo: 'CHAT',
          referencia_id: data.solicitud_id,
          url_accion: `/chat/${data.solicitud_id}`,
        });
      }
      // Avisar "typing stop" implícito
      getIO().to(`chat_${data.solicitud_id}`).emit('chat:read_receipt', { solicitud_id: data.solicitud_id });
    } catch {
      // Notificación best-effort
    }

    return nuevoMensaje;
  }

  /** Marca todos los mensajes de la sala como leídos por el usuario (recibo de lectura). */
  async marcarLeidos(solicitud_id: number, usuario_id: number): Promise<number> {
    const [salaRows] = await pool.query<RowDataPacket[]>(
      'SELECT id FROM ChatSala WHERE SolicitudServicio_id = ?',
      [solicitud_id]
    );
    if (salaRows.length === 0) return 0;
    const salaId = salaRows[0].id;

    const [result] = await pool.query<ResultSetHeader>(
      `INSERT INTO MensajeChatLectura (MensajeChat_id, Usuario_id)
       SELECT m.id, ? FROM MensajeChat m
       WHERE m.ChatSala_id = ? AND m.remitente_id != ?
       ON DUPLICATE KEY UPDATE leido_en = NOW()`,
      [usuario_id, salaId, usuario_id]
    );

    // Marca el flag global "leido" cuando la contraparte ya registró su lectura
    await pool.query(
      `UPDATE MensajeChat m
       LEFT JOIN MensajeChatLectura l
         ON l.MensajeChat_id = m.id AND l.Usuario_id != m.remitente_id
       SET m.leido = 1
       WHERE m.ChatSala_id = ? AND l.id IS NOT NULL`,
      [salaId]
    );

    try {
      getIO().to(`chat_${solicitud_id}`).emit('chat:read', {
        solicitud_id,
        leido_por: usuario_id,
        timestamp: new Date().toISOString(),
      });
    } catch { /* socket no inicializado */ }

    return result.affectedRows;
  }

  /**
   * Bandeja de conversaciones del usuario: salas donde participa con el último
   * mensaje y los datos de la contraparte (técnico, sucursal o cliente).
   */
  async getConversations(usuario_id: number): Promise<any[]> {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT
         cs.id AS sala_id,
         cs.SolicitudServicio_id AS solicitud_id,
         ss.titulo AS solicitud_titulo,
         cu.id AS cliente_usuario_id,
         cu.nombre_completo AS cliente_nombre,
         cu.avatar_url AS cliente_avatar,
         tu.id AS tecnico_usuario_id,
         tu.nombre_completo AS tecnico_nombre,
         tu.avatar_url AS tecnico_avatar,
         tu.calificacion_promedio AS tecnico_calificacion,
         sc.id AS sucursal_id,
         sc.nombre AS sucursal_nombre,
         sc.imagen_url AS sucursal_imagen,
         lm.contenido AS last_message,
         lm.tipo AS last_tipo,
         lm.creado_en AS last_message_time,
         (SELECT COUNT(*) FROM MensajeChat m
          WHERE m.ChatSala_id = cs.id AND m.remitente_id != ? AND m.leido = 0) AS unread_count
       FROM ChatSala cs
       JOIN SolicitudServicio ss ON cs.SolicitudServicio_id = ss.id
       JOIN Cliente c ON cs.Cliente_id = c.id
       JOIN Usuario cu ON c.Usuario_id = cu.id
       LEFT JOIN Tecnico t ON cs.Tecnico_id = t.id
       LEFT JOIN Usuario tu ON t.Usuario_id = tu.id
       LEFT JOIN Sucursal sc ON cs.Sucursal_id = sc.id
       LEFT JOIN Usuario su ON sc.Usuario_id = su.id
       LEFT JOIN MensajeChat lm ON lm.id = (
         SELECT m.id FROM MensajeChat m WHERE m.ChatSala_id = cs.id ORDER BY m.creado_en DESC LIMIT 1
       )
       WHERE cu.id = ? OR tu.id = ? OR su.id = ?
       ORDER BY lm.creado_en DESC`,
      [usuario_id, usuario_id, usuario_id, usuario_id]
    );

    return rows.map(r => {
      const soyCliente = r.cliente_usuario_id === usuario_id;
      const other = soyCliente
        ? (r.tecnico_usuario_id != null
            ? {
                id: String(r.tecnico_usuario_id),
                nombre: r.tecnico_nombre,
                avatar: r.tecnico_avatar,
                rol: 'Técnico IT',
                rating: Number(r.tecnico_calificacion || 5),
              }
            : {
                id: r.sucursal_id != null ? `branch_${r.sucursal_id}` : '0',
                nombre: r.sucursal_nombre || 'Sucursal',
                avatar: r.sucursal_imagen,
                rol: 'Sucursal',
                rating: 5.0,
              })
        : {
            id: String(r.cliente_usuario_id),
            nombre: r.cliente_nombre,
            avatar: r.cliente_avatar,
            rol: 'Cliente',
            rating: 5.0,
          };

      return {
        sala_id: r.sala_id,
        solicitud_id: r.solicitud_id,
        solicitud_titulo: r.solicitud_titulo,
        other,
        last_message: r.last_message ?? '',
        last_tipo: r.last_tipo ?? 'TEXTO',
        last_message_time: r.last_message_time,
        unread_count: Number(r.unread_count || 0),
      };
    });
  }
}
