import { RowDataPacket, ResultSetHeader } from 'mysql2';
import { pool } from '@shared/infrastructure/database';
import { IIncidentRepository } from '../../domain/interfaces/incident-repository.interface';
import { ReporteIncidencia, EstadoIncidencia } from '../../domain/entities/incident.entity';

function mapRow(r: any): ReporteIncidencia {
  return {
    id: r.id,
    denunciante_id: r.denunciante_id,
    denunciado_id: r.denunciado_id,
    denunciante_nombre: r.denunciante_nombre,
    denunciado_nombre: r.denunciado_nombre,
    solicitud_id: r.SolicitudServicio_id ?? undefined,
    tipo_incidencia: r.tipo_incidencia,
    descripcion: r.descripcion,
    evidencia_url: r.evidencia_url ?? undefined,
    estado_resolucion: r.estado_resolucion,
    resolucion_admin: r.resolucion_admin ?? undefined,
    creado_en: r.creado_en,
  };
}

const SELECT_BASE = `
  SELECT ri.*,
         ud.nombre_completo AS denunciante_nombre,
         ud2.nombre_completo AS denunciado_nombre
  FROM ReporteIncidencia ri
  JOIN Usuario ud ON ri.denunciante_id = ud.id
  JOIN Usuario ud2 ON ri.denunciado_id = ud2.id
`;

export class IncidentRepository implements IIncidentRepository {
  async crear(data: {
    denunciante_id: number;
    denunciado_id: number;
    solicitud_id?: number;
    tipo_incidencia: string;
    descripcion: string;
    evidencia_url?: string;
  }): Promise<ReporteIncidencia> {
    if (data.denunciante_id === data.denunciado_id) {
      throw { statusCode: 400, message: 'No puedes reportarte a ti mismo.' };
    }

    const [denunciado] = await pool.query<RowDataPacket[]>(
      'SELECT id FROM Usuario WHERE id = ? AND estado = 1',
      [data.denunciado_id]
    );
    if (denunciado.length === 0) {
      throw { statusCode: 404, message: 'El usuario denunciado no existe.' };
    }

    const [result] = await pool.query<ResultSetHeader>(
      `INSERT INTO ReporteIncidencia (denunciante_id, denunciado_id, SolicitudServicio_id, tipo_incidencia, descripcion, evidencia_url)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        data.denunciante_id,
        data.denunciado_id,
        data.solicitud_id ?? null,
        data.tipo_incidencia,
        data.descripcion,
        data.evidencia_url ?? null,
      ]
    );

    const [rows] = await pool.query<RowDataPacket[]>(`${SELECT_BASE} WHERE ri.id = ?`, [result.insertId]);
    return mapRow(rows[0]);
  }

  async getMisIncidencias(usuario_id: number): Promise<ReporteIncidencia[]> {
    const [rows] = await pool.query<RowDataPacket[]>(
      `${SELECT_BASE} WHERE ri.denunciante_id = ? ORDER BY ri.creado_en DESC`,
      [usuario_id]
    );
    return rows.map(mapRow);
  }

  async getBandejaAdmin(estado?: EstadoIncidencia): Promise<ReporteIncidencia[]> {
    let query = SELECT_BASE;
    const params: any[] = [];
    if (estado) {
      query += ' WHERE ri.estado_resolucion = ?';
      params.push(estado);
    }
    query += ' ORDER BY FIELD(ri.estado_resolucion, "PENDIENTE", "EN_REVISION", "RESUELTO", "SANCIONADO", "DESESTIMADO"), ri.creado_en DESC';
    const [rows] = await pool.query<RowDataPacket[]>(query, params);
    return rows.map(mapRow);
  }

  async resolver(
    id: number,
    admin_id: number,
    estado: 'RESUELTO' | 'SANCIONADO' | 'DESESTIMADO',
    resolucion: string,
    sancionPuntos?: number
  ): Promise<ReporteIncidencia> {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      const [rows] = await connection.query<RowDataPacket[]>(
        'SELECT denunciado_id, estado_resolucion FROM ReporteIncidencia WHERE id = ? FOR UPDATE',
        [id]
      );
      if (rows.length === 0) {
        throw { statusCode: 404, message: 'Incidencia no encontrada.' };
      }
      if (rows[0].estado_resolucion === 'RESUELTO' || rows[0].estado_resolucion === 'SANCIONADO') {
        throw { statusCode: 400, message: 'Esta incidencia ya fue resuelta.' };
      }

      await connection.query(
        `UPDATE ReporteIncidencia
         SET estado_resolucion = ?, resolucion_admin = ?, revisado_por_admin_id = ?
         WHERE id = ?`,
        [estado, resolucion, admin_id, id]
      );

      if (estado === 'SANCIONADO' && sancionPuntos) {
        // La sanción resta puntos de reputación (calificacion_efectiva)
        await connection.query(
          'UPDATE Usuario SET puntos_penalizacion = puntos_penalizacion + ? WHERE id = ?',
          [sancionPuntos, rows[0].denunciado_id]
        );
        await connection.query(
          `INSERT INTO PenalizacionCancelacion (Usuario_id, SolicitudServicio_id, motivo, penalizacion_puntos)
           SELECT ?, ri.SolicitudServicio_id, CONCAT('Sanción admin: ', ri.tipo_incidencia), ?
           FROM ReporteIncidencia ri WHERE ri.id = ?`,
          [rows[0].denunciado_id, sancionPuntos, id]
        );
      }

      await connection.commit();

      const [updated] = await pool.query<RowDataPacket[]>(`${SELECT_BASE} WHERE ri.id = ?`, [id]);
      return mapRow(updated[0]);
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }
}
