import { RowDataPacket, ResultSetHeader } from 'mysql2';
import { pool } from '@shared/infrastructure/database';
import { IRatingRepository } from '../../domain/interfaces/rating-repository.interface';
import { Resena, CrearResenaParams, ResenaEtiqueta } from '../../domain/entities/rating.entity';

async function cargarEtiquetas(resenaId: number): Promise<Array<{ id: number; nombre: string }>> {
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT e.id, e.nombre
     FROM ResenaEtiquetaDetalle d
     JOIN ResenaEtiqueta e ON d.ResenaEtiqueta_id = e.id
     WHERE d.Resena_id = ?`,
    [resenaId]
  );
  return rows.map(r => ({ id: r.id, nombre: r.nombre }));
}

export class RatingRepository implements IRatingRepository {
  /** Catálogo de etiquetas disponibles para las reseñas. */
  async getEtiquetas(): Promise<ResenaEtiqueta[]> {
    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT id, nombre FROM ResenaEtiqueta ORDER BY id ASC'
    );
    return rows.map(r => ({ id: r.id, nombre: r.nombre }));
  }

  /**
   * Reseña mutua con etiquetas. Recalcula el promedio según el destino:
   * - SERVICIO  → Usuario (cliente↔técnico) con la vista de reseñas
   * - SUCURSAL  → promedio de Sucursal
   * - PRODUCTO  → promedio de Producto
   */
  async crearResena(data: CrearResenaParams): Promise<Resena> {
    const connection = await pool.getConnection();
    let resenaId: number;
    try {
      await connection.beginTransaction();

      const [result] = await connection.query<ResultSetHeader>(
        `INSERT INTO Resena (tipo_resena, SolicitudServicio_id, Sucursal_id, Producto_id, de_usuario_id, para_usuario_id, puntuacion, comentario)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          data.tipo_resena,
          data.solicitud_id ?? null,
          data.sucursal_id ?? null,
          data.producto_id ?? null,
          data.de_usuario_id,
          data.para_usuario_id ?? null,
          data.puntuacion,
          data.comentario || null,
        ]
      );
      resenaId = result.insertId;

      if (data.etiqueta_ids && data.etiqueta_ids.length > 0) {
        for (const etiquetaId of data.etiqueta_ids) {
          await connection.query(
            'INSERT IGNORE INTO ResenaEtiquetaDetalle (Resena_id, ResenaEtiqueta_id) VALUES (?, ?)',
            [resenaId, etiquetaId]
          );
        }
      }

      // Recálculo de promedios por destino
      if (data.tipo_resena === 'SERVICIO' && data.para_usuario_id) {
        await connection.query(
          `UPDATE Usuario u
           SET u.calificacion_promedio = COALESCE((
                 SELECT ROUND(AVG(r.puntuacion), 2) FROM Resena r
                 WHERE r.para_usuario_id = u.id), 5.00),
               u.total_calificaciones = (
                 SELECT COUNT(*) FROM Resena r WHERE r.para_usuario_id = u.id)
           WHERE u.id = ?`,
          [data.para_usuario_id]
        );
      }

      if (data.tipo_resena === 'SUCURSAL' && data.sucursal_id) {
        await connection.query(
          `UPDATE Sucursal s
           SET s.calificacion = COALESCE((
                 SELECT ROUND(AVG(r.puntuacion), 2) FROM Resena r
                 WHERE r.Sucursal_id = s.id), 5.00),
               s.total_resenas = (SELECT COUNT(*) FROM Resena r WHERE r.Sucursal_id = s.id)
           WHERE s.id = ?`,
          [data.sucursal_id]
        );
      }

      if (data.tipo_resena === 'PRODUCTO' && data.producto_id) {
        await connection.query(
          `UPDATE Producto p
           SET p.calificacion_promedio = COALESCE((
                 SELECT ROUND(AVG(r.puntuacion), 2) FROM Resena r
                 WHERE r.Producto_id = p.id), 0.00),
               p.total_valoraciones = (SELECT COUNT(*) FROM Resena r WHERE r.Producto_id = p.id)
           WHERE p.id = ?`,
          [data.producto_id]
        );
      }

      await connection.commit();
    } catch (error) {
      await connection.rollback();
      if ((error as any)?.code === 'ER_DUP_ENTRY') {
        throw { statusCode: 409, message: 'Ya calificaste este elemento anteriormente.' };
      }
      throw error;
    } finally {
      connection.release();
    }

    const [deRows] = await pool.query<RowDataPacket[]>(
      'SELECT nombre_completo, avatar_url FROM Usuario WHERE id = ?',
      [data.de_usuario_id]
    );

    return {
      id: resenaId,
      tipo_resena: data.tipo_resena,
      solicitud_id: data.solicitud_id,
      sucursal_id: data.sucursal_id,
      producto_id: data.producto_id,
      de_usuario_id: data.de_usuario_id,
      para_usuario_id: data.para_usuario_id,
      calificacion: data.puntuacion,
      comentario: data.comentario,
      etiquetas: await cargarEtiquetas(resenaId),
      created_at: new Date(),
      cliente_nombre: deRows[0]?.nombre_completo,
      cliente_avatar: deRows[0]?.avatar_url,
    };
  }

  async getResenasParaUsuario(usuario_id: number): Promise<Resena[]> {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT r.*, u.nombre_completo, u.avatar_url
       FROM Resena r
       JOIN Usuario u ON r.de_usuario_id = u.id
       WHERE r.para_usuario_id = ? AND r.tipo_resena = 'SERVICIO'
       ORDER BY r.creado_en DESC`,
      [usuario_id]
    );
    return Promise.all(rows.map(async r => ({
      id: r.id,
      tipo_resena: r.tipo_resena,
      solicitud_id: r.SolicitudServicio_id ?? undefined,
      sucursal_id: r.Sucursal_id ?? undefined,
      producto_id: r.Producto_id ?? undefined,
      de_usuario_id: r.de_usuario_id,
      para_usuario_id: r.para_usuario_id ?? undefined,
      calificacion: r.puntuacion,
      comentario: r.comentario,
      etiquetas: await cargarEtiquetas(r.id),
      created_at: r.creado_en,
      cliente_nombre: r.nombre_completo,
      cliente_avatar: r.avatar_url,
    })));
  }

  async getResenasDeSucursal(sucursal_id: number): Promise<Resena[]> {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT r.*, u.nombre_completo, u.avatar_url
       FROM Resena r JOIN Usuario u ON r.de_usuario_id = u.id
       WHERE r.Sucursal_id = ?
       ORDER BY r.creado_en DESC`,
      [sucursal_id]
    );
    return Promise.all(rows.map(async r => ({
      id: r.id,
      tipo_resena: r.tipo_resena,
      solicitud_id: r.SolicitudServicio_id ?? undefined,
      sucursal_id: r.Sucursal_id ?? undefined,
      producto_id: r.Producto_id ?? undefined,
      de_usuario_id: r.de_usuario_id,
      para_usuario_id: r.para_usuario_id ?? undefined,
      calificacion: r.puntuacion,
      comentario: r.comentario,
      etiquetas: await cargarEtiquetas(r.id),
      created_at: r.creado_en,
      cliente_nombre: r.nombre_completo,
      cliente_avatar: r.avatar_url,
    })));
  }

  async getResenasDeProducto(producto_id: number): Promise<Resena[]> {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT r.*, u.nombre_completo, u.avatar_url
       FROM Resena r JOIN Usuario u ON r.de_usuario_id = u.id
       WHERE r.Producto_id = ?
       ORDER BY r.creado_en DESC`,
      [producto_id]
    );
    return Promise.all(rows.map(async r => ({
      id: r.id,
      tipo_resena: r.tipo_resena,
      solicitud_id: r.SolicitudServicio_id ?? undefined,
      sucursal_id: r.Sucursal_id ?? undefined,
      producto_id: r.Producto_id ?? undefined,
      de_usuario_id: r.de_usuario_id,
      para_usuario_id: r.para_usuario_id ?? undefined,
      calificacion: r.puntuacion,
      comentario: r.comentario,
      etiquetas: await cargarEtiquetas(r.id),
      created_at: r.creado_en,
      cliente_nombre: r.nombre_completo,
      cliente_avatar: r.avatar_url,
    })));
  }
}
