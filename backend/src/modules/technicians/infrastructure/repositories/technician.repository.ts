import { RowDataPacket, ResultSetHeader } from 'mysql2';
import { pool } from '@shared/infrastructure/database';
import {
  ITechnicianRepository,
  SendOfferData,
  AcceptOfferResult,
  AssignOfferResult,
} from '../../domain/interfaces/technician-repository.interface';
import {
  OfertaTecnico,
  TecnicoConDetalle,
  TarifaTecnico,
  TecnicoStats,
  TechnicianProfessionalProfile,
} from '../../domain/entities/technician.entity';

export class TechnicianRepository implements ITechnicianRepository {
  async getTechnicianIdByUserId(usuario_id: number): Promise<number> {
    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT id FROM Tecnico WHERE Usuario_id = ?',
      [usuario_id]
    );
    if (rows.length === 0) {
      throw { statusCode: 403, message: 'El usuario no tiene perfil de técnico registrado.' };
    }
    return rows[0].id;
  }

  async getSucursalIdByUserId(usuario_id: number): Promise<number> {
    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT id FROM Sucursal WHERE Usuario_id = ?',
      [usuario_id]
    );
    if (rows.length === 0) {
      throw { statusCode: 403, message: 'El usuario no tiene una sucursal asignada.' };
    }
    return rows[0].id;
  }

  async getTecnicoVinculo(usuario_id: number): Promise<{ tecnico_id: number; tipo_vinculo: string; Sucursal_id?: number }> {
    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT id, tipo_vinculo, Sucursal_id FROM Tecnico WHERE Usuario_id = ?',
      [usuario_id]
    );
    if (rows.length === 0) {
      throw { statusCode: 403, message: 'El usuario no tiene perfil de técnico registrado.' };
    }
    return { tecnico_id: rows[0].id, tipo_vinculo: rows[0].tipo_vinculo, Sucursal_id: rows[0].Sucursal_id ?? undefined };
  }

  async getNearbyTechnicians(latitud: number, longitud: number, _categoria_id?: number): Promise<TecnicoConDetalle[]> {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT t.id, t.Usuario_id, t.disponible, t.radio_cobertura_km, t.tipo_vinculo,
              u.nombre_completo, u.correo, u.telefono, u.calificacion_promedio, u.avatar_url,
              ROUND((6371 * acos(LEAST(1,
                cos(radians(?)) * cos(radians(u.latitud)) *
                cos(radians(u.longitud) - radians(?)) +
                sin(radians(?)) * sin(radians(u.latitud))
              ))) * 1000) AS distancia_metros
       FROM Tecnico t
       JOIN Usuario u ON t.Usuario_id = u.id
       WHERE u.es_verificado = 1 AND u.estado = 1 AND u.estado_revision_admin = 'APROBADO'
         AND t.disponible = 1 AND t.tipo_vinculo = 'INDEPENDIENTE'
         AND u.latitud IS NOT NULL AND u.longitud IS NOT NULL
       ORDER BY distancia_metros ASC
       LIMIT 30`,
      [latitud, longitud, latitud]
    );

    return Promise.all(rows.map(async r => {
      const [espRows] = await pool.query<RowDataPacket[]>(
        `SELECT e.id, e.nombre, e.Categoria_id
         FROM TarifaTecnicoServicio tts JOIN Especialidad e ON tts.Especialidad_id = e.id
         WHERE tts.Tecnico_id = ? AND tts.activo = 1`,
        [r.id]
      );
      return {
        id: r.id,
        usuario_id: r.Usuario_id,
        tipo_vinculo: r.tipo_vinculo,
        disponible: Boolean(r.disponible),
        radio_cobertura_km: r.radio_cobertura_km,
        usuario: {
          id: r.Usuario_id,
          nombre_completo: r.nombre_completo,
          correo: r.correo,
          telefono: r.telefono,
          calificacion_promedio: Number(r.calificacion_promedio || 5),
          avatar_url: r.avatar_url,
          distancia_metros: r.distancia_metros ? Number(r.distancia_metros) : 0,
          especialidades: espRows.map(e => ({ id: e.id, nombre: e.nombre, categoria_id: e.Categoria_id })),
        },
      };
    }));
  }

  /**
   * Oferta inDrive: técnico independiente o sucursal. Valida margen, marca
   * contrapropuesta automática cuando el precio difiere del presupuesto del cliente.
   */
  async sendOffer(data: SendOfferData): Promise<OfertaTecnico> {
    const [reqRows] = await pool.query<RowDataPacket[]>(
      `SELECT ss.id, ss.precio_minimo_permitido, ss.precio_maximo_permitido,
              ss.presupuesto_inicial_cliente, ss.estado, ss.tipo_solicitud, ss.Sucursal_id, ss.titulo
       FROM SolicitudServicio ss WHERE ss.id = ?`,
      [data.solicitud_servicio_id]
    );

    if (reqRows.length === 0) {
      throw { statusCode: 404, message: 'La solicitud de servicio no existe.' };
    }
    const sol = reqRows[0];

    if (sol.estado !== 'PENDIENTE' && sol.estado !== 'OFERTADO') {
      throw { statusCode: 400, message: 'No se pueden enviar ofertas a una solicitud que ya está en curso o cerrada.' };
    }

    // Regla: en solicitudes directas solo oferta la sucursal receptora
    if (sol.tipo_solicitud === 'DIRECTA_SUCURSAL' && sol.Sucursal_id !== data.sucursal_id) {
      throw { statusCode: 403, message: 'Esta solicitud es exclusiva de la sucursal receptora.' };
    }

    // Regla inDrive: una sola oferta activa por técnico/sucursal por solicitud.
    // La propuesta queda "en espera" y no se puede duplicar mientras esté pendiente.
    const [ofertaExistente] = await pool.query<RowDataPacket[]>(
      `SELECT id FROM OfertasTecnico
       WHERE SolicitudServicio_id = ? AND estado = 'PENDIENTE'
         AND ((Tecnico_id IS NOT NULL AND Tecnico_id = ?) OR (Sucursal_id IS NOT NULL AND Sucursal_id = ?))
       LIMIT 1`,
      [data.solicitud_servicio_id, data.tecnico_id ?? -1, data.sucursal_id ?? -1]
    );
    if (ofertaExistente.length > 0) {
      throw {
        statusCode: 409,
        message: 'Ya enviaste una propuesta para esta solicitud. Quedó registrada y está en espera de respuesta del cliente.',
      };
    }

    const minAllowed = Number(sol.precio_minimo_permitido);
    const maxAllowed = Number(sol.precio_maximo_permitido);
    if (data.precio_oferta < minAllowed || data.precio_oferta > maxAllowed) {
      throw {
        statusCode: 400,
        message: `El precio ofertado (S/ ${data.precio_oferta}) está fuera del margen permitido (S/ ${minAllowed} - S/ ${maxAllowed}).`,
      };
    }

    // Contrapropuesta automática: precio distinto al presupuesto inicial del cliente
    const esContrapropuesta =
      data.es_contrapropuesta || Number(data.precio_oferta) !== Number(sol.presupuesto_inicial_cliente);

    const [result] = await pool.query<ResultSetHeader>(
      `INSERT INTO OfertasTecnico (
        SolicitudServicio_id, ofertado_por_tipo, Tecnico_id, Sucursal_id,
        descripcion_oferta, precio_oferta, es_contrapropuesta, tiempo_estimado_llegada, estado
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'PENDIENTE')`,
      [
        data.solicitud_servicio_id,
        data.ofertado_por_tipo,
        data.tecnico_id ?? null,
        data.sucursal_id ?? null,
        data.descripcion_oferta,
        data.precio_oferta,
        esContrapropuesta ? 1 : 0,
        data.tiempo_estimado_llegada || null,
      ]
    );

    await pool.query(
      "UPDATE SolicitudServicio SET estado = 'OFERTADO' WHERE id = ? AND estado = 'PENDIENTE'",
      [data.solicitud_servicio_id]
    );

    if (data.tecnico_id) {
      await pool.query('UPDATE Tecnico SET total_ofertas_enviadas = total_ofertas_enviadas + 1 WHERE id = ?', [data.tecnico_id]);
    }

    const oferta = await this.getOfferById(result.insertId);
    return oferta!;
  }

  private async getOfferById(id: number): Promise<OfertaTecnico | null> {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT o.*,
              u.id AS usuario_id, u.nombre_completo, u.telefono, u.correo, u.calificacion_promedio, u.avatar_url,
              s.nombre AS sucursal_nombre, s.direccion AS sucursal_direccion, s.calificacion AS sucursal_calificacion, s.imagen_url AS sucursal_imagen
       FROM OfertasTecnico o
       LEFT JOIN Tecnico t ON o.Tecnico_id = t.id
       LEFT JOIN Usuario u ON t.Usuario_id = u.id
       LEFT JOIN Sucursal s ON o.Sucursal_id = s.id
       WHERE o.id = ?`,
      [id]
    );
    if (rows.length === 0) return null;
    return this.mapOffer(rows[0]);
  }

  private mapOffer(r: any): OfertaTecnico {
    return {
      id: r.id,
      ofertado_por_tipo: r.ofertado_por_tipo,
      tecnico_id: r.Tecnico_id ?? undefined,
      sucursal_id: r.Sucursal_id ?? undefined,
      solicitud_servicio_id: r.SolicitudServicio_id,
      descripcion_oferta: r.descripcion_oferta,
      precio_oferta: Number(r.precio_oferta),
      es_contrapropuesta: Boolean(r.es_contrapropuesta),
      tiempo_estimado_llegada: r.tiempo_estimado_llegada,
      estado: r.estado,
      creado_en: r.creado_en,
      tecnico: r.usuario_id
        ? {
            id: r.usuario_id,
            nombre_completo: r.nombre_completo,
            telefono: r.telefono,
            correo: r.correo,
            calificacion_promedio: Number(r.calificacion_promedio || 5),
            avatar_url: r.avatar_url,
          }
        : undefined,
      sucursal: r.Sucursal_id
        ? {
            id: r.Sucursal_id,
            nombre: r.sucursal_nombre,
            direccion: r.sucursal_direccion,
            calificacion: Number(r.sucursal_calificacion || 5),
            imagen_url: r.sucursal_imagen,
          }
        : undefined,
    };
  }

  async getOffers(solicitud_servicio_id: number): Promise<OfertaTecnico[]> {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT o.*,
              u.id AS usuario_id, u.nombre_completo, u.telefono, u.correo, u.calificacion_promedio, u.avatar_url,
              s.nombre AS sucursal_nombre, s.direccion AS sucursal_direccion, s.calificacion AS sucursal_calificacion, s.imagen_url AS sucursal_imagen
       FROM OfertasTecnico o
       LEFT JOIN Tecnico t ON o.Tecnico_id = t.id
       LEFT JOIN Usuario u ON t.Usuario_id = u.id
       LEFT JOIN Sucursal s ON o.Sucursal_id = s.id
       WHERE o.SolicitudServicio_id = ?
       ORDER BY o.es_contrapropuesta ASC, o.precio_oferta ASC, o.creado_en ASC`,
      [solicitud_servicio_id]
    );
    return rows.map(r => this.mapOffer(r));
  }

  /**
   * Aceptación ACID: oferta ACEPTADA, demás RECHAZADAS, solicitud ASIGNADO
   * con chat desbloqueado, sala de chat y mensaje del sistema en una transacción.
   */
  async acceptOffer(oferta_id: number): Promise<AcceptOfferResult> {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      const [rows] = await connection.query<RowDataPacket[]>(
        `SELECT o.*, ss.Cliente_id, ss.titulo, ss.estado AS solicitud_estado,
                ss.fecha_programada, ss.franja_horaria,
                t.Usuario_id AS tecnico_usuario_id, c.Usuario_id AS cliente_usuario_id
         FROM OfertasTecnico o
         JOIN SolicitudServicio ss ON o.SolicitudServicio_id = ss.id
         LEFT JOIN Tecnico t ON o.Tecnico_id = t.id
         JOIN Cliente c ON ss.Cliente_id = c.id
         WHERE o.id = ?
         FOR UPDATE`,
        [oferta_id]
      );

      if (rows.length === 0) {
        throw { statusCode: 404, message: 'Oferta no encontrada.' };
      }

      const row = rows[0];
      if (row.estado !== 'PENDIENTE') {
        throw { statusCode: 400, message: `Esta oferta ya fue ${row.estado.toLowerCase()}.` };
      }
      if (!['PENDIENTE', 'OFERTADO'].includes(row.solicitud_estado)) {
        throw { statusCode: 400, message: `La solicitud ya no admite aceptación de ofertas (estado: ${row.solicitud_estado}).` };
      }

      const solicitudId = row.SolicitudServicio_id;
      const precioFinal = Number(row.precio_oferta);

      await connection.query(
        `UPDATE SolicitudServicio
         SET Tecnico_id = ?, Sucursal_id = COALESCE(Sucursal_id, ?),
             precio_final_acordado = ?, estado = 'ASIGNADO', chat_habilitado = 1
         WHERE id = ?`,
        [row.Tecnico_id, row.Sucursal_id, precioFinal, solicitudId]
      );

      await connection.query("UPDATE OfertasTecnico SET estado = 'ACEPTADA' WHERE id = ?", [oferta_id]);
      const [ofertasRechazadas] = await connection.query<RowDataPacket[]>(
        `SELECT o.id, o.Sucursal_id, t.Usuario_id AS tecnico_usuario_id
         FROM OfertasTecnico o
         LEFT JOIN Tecnico t ON o.Tecnico_id = t.id
         WHERE o.SolicitudServicio_id = ? AND o.id != ? AND o.estado = 'PENDIENTE'`,
        [solicitudId, oferta_id]
      );
      await connection.query(
        "UPDATE OfertasTecnico SET estado = 'RECHAZADA' WHERE SolicitudServicio_id = ? AND id != ? AND estado = 'PENDIENTE'",
        [solicitudId, oferta_id]
      );

      if (row.Tecnico_id) {
        await connection.query(
          'UPDATE Tecnico SET total_ofertas_aceptadas = total_ofertas_aceptadas + 1 WHERE id = ?',
          [row.Tecnico_id]
        );
      }

      let chatSalaId: number;
      const [salaRows] = await connection.query<RowDataPacket[]>(
        'SELECT id FROM ChatSala WHERE SolicitudServicio_id = ?',
        [solicitudId]
      );
      if (salaRows.length > 0) {
        chatSalaId = salaRows[0].id;
        await connection.query('UPDATE ChatSala SET esta_activa = 1 WHERE id = ?', [chatSalaId]);
      } else {
        const [insertSala] = await connection.query<ResultSetHeader>(
          'INSERT INTO ChatSala (SolicitudServicio_id, Cliente_id, Tecnico_id, Sucursal_id, esta_activa) VALUES (?, ?, ?, ?, 1)',
          [solicitudId, row.Cliente_id, row.Tecnico_id, row.Sucursal_id]
        );
        chatSalaId = insertSala.insertId;
      }

      await connection.query(
        `INSERT INTO MensajeChat (ChatSala_id, remitente_id, contenido, tipo)
         VALUES (?, ?, 'Sistema: ¡Propuesta aceptada! El chat se ha desbloqueado para coordinar los detalles del servicio.', 'SISTEMA')`,
        [chatSalaId, row.cliente_usuario_id]
      );

      await connection.commit();

      return {
        solicitud_servicio_id: solicitudId,
        tecnico_usuario_id: row.tecnico_usuario_id ?? undefined,
        cliente_usuario_id: row.cliente_usuario_id,
        sucursal_id: row.Sucursal_id ?? undefined,
        tecnico_id: row.Tecnico_id ?? undefined,
        precio_final: precioFinal,
        chat_sala_id: chatSalaId,
        titulo: row.titulo || 'Servicio Técnico Asignado',
        fecha_programada: row.fecha_programada ?? undefined,
        franja_horaria: row.franja_horaria ?? undefined,
        ofertas_rechazadas: ofertasRechazadas.map((r) => ({
          tecnico_usuario_id: r.tecnico_usuario_id ?? undefined,
          sucursal_id: r.Sucursal_id ?? undefined,
        })),
      };
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  async updateLocation(usuario_id: number, latitud: number, longitud: number): Promise<void> {
    await pool.query('UPDATE Usuario SET latitud = ?, longitud = ? WHERE id = ?', [latitud, longitud, usuario_id]);
  }

  async toggleAvailability(usuario_id: number, disponible: boolean): Promise<boolean> {
    await pool.query('UPDATE Tecnico SET disponible = ? WHERE Usuario_id = ?', [disponible ? 1 : 0, usuario_id]);
    return disponible;
  }

  async getMarketplaceLeads(usuario_id: number): Promise<any[]> {
    const vinculo = await this.getTecnicoVinculo(usuario_id).catch(() => null);

    // TES-16: el técnico empleado de tienda NO ve el marketplace libre
    if (vinculo && vinculo.tipo_vinculo === 'EMPLEADO_SUCURSAL') {
      return [];
    }

    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT ss.id, ss.titulo, ss.descripcion, ss.dispositivo_tipo, ss.prioridad,
              ss.precio_estimado_sistema, ss.precio_minimo_permitido, ss.precio_maximo_permitido,
              ss.presupuesto_inicial_cliente, ss.latitud, ss.longitud, ss.direccion_texto,
              ss.distrito, ss.franja_horaria, ss.creado_en,
              c.nombre AS categoria_nombre, e.nombre AS especialidad_nombre,
              u.nombre_completo AS cliente_nombre, u.calificacion_promedio AS cliente_calificacion, u.avatar_url AS cliente_avatar
       FROM SolicitudServicio ss
       JOIN Categoria c ON ss.Categoria_id = c.id
       LEFT JOIN Especialidad e ON ss.Especialidad_id = e.id
       JOIN Cliente cl ON ss.Cliente_id = cl.id
       JOIN Usuario u ON cl.Usuario_id = u.id
       WHERE ss.estado IN ('PENDIENTE', 'OFERTADO') AND ss.tipo_solicitud = 'MARKETPLACE_ABIERTO'
       ORDER BY ss.creado_en DESC
       LIMIT 25`
    );

    return rows.map(r => ({
      id: r.id,
      titulo: r.titulo,
      descripcion: r.descripcion,
      dispositivo_tipo: r.dispositivo_tipo,
      prioridad: r.prioridad,
      precio_estimado: Number(r.precio_estimado_sistema),
      precio_minimo_permitido: Number(r.precio_minimo_permitido),
      precio_maximo_permitido: Number(r.precio_maximo_permitido),
      presupuesto_inicial_cliente: Number(r.presupuesto_inicial_cliente),
      latitud: r.latitud ? Number(r.latitud) : null,
      longitud: r.longitud ? Number(r.longitud) : null,
      direccion_texto: r.direccion_texto,
      distrito: r.distrito,
      franja_horaria: r.franja_horaria,
      categoria_nombre: r.categoria_nombre,
      especialidad_nombre: r.especialidad_nombre,
      cliente: {
        nombre: r.cliente_nombre,
        calificacion: Number(r.cliente_calificacion || 5),
        avatar_url: r.cliente_avatar,
      },
      creado_en: r.creado_en,
    }));
  }

  async getTarifas(usuario_id: number): Promise<TarifaTecnico[]> {
    const tecnicoId = await this.getTechnicianIdByUserId(usuario_id);
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT tts.*, e.nombre AS especialidad_nombre, e.Categoria_id
       FROM TarifaTecnicoServicio tts
       JOIN Especialidad e ON tts.Especialidad_id = e.id
       WHERE tts.Tecnico_id = ?
       ORDER BY e.nombre ASC`,
      [tecnicoId]
    );
    return rows.map(r => ({
      id: r.id,
      tecnico_id: r.Tecnico_id,
      especialidad_id: r.Especialidad_id,
      precio_base_tecnico: Number(r.precio_base_tecnico),
      tiempo_estimado_minutos: r.tiempo_estimado_minutos,
      anios_experiencia: r.anios_experiencia,
      activo: Boolean(r.activo),
      especialidad_nombre: r.especialidad_nombre,
      categoria_id: r.Categoria_id,
    }));
  }

  async upsertTarifa(
    usuario_id: number,
    data: { especialidad_id: number; precio_base_tecnico: number; tiempo_estimado_minutos: number; anios_experiencia: number }
  ): Promise<TarifaTecnico> {
    const tecnicoId = await this.getTechnicianIdByUserId(usuario_id);

    const [espRows] = await pool.query<RowDataPacket[]>(
      'SELECT id FROM Especialidad WHERE id = ? AND estado = 1',
      [data.especialidad_id]
    );
    if (espRows.length === 0) {
      throw { statusCode: 404, message: `La especialidad ${data.especialidad_id} no existe.` };
    }

    await pool.query(
      `INSERT INTO TarifaTecnicoServicio (Tecnico_id, Especialidad_id, precio_base_tecnico, tiempo_estimado_minutos, anios_experiencia, activo)
       VALUES (?, ?, ?, ?, ?, 1)
       ON DUPLICATE KEY UPDATE
         precio_base_tecnico = VALUES(precio_base_tecnico),
         tiempo_estimado_minutos = VALUES(tiempo_estimado_minutos),
         anios_experiencia = VALUES(anios_experiencia),
         activo = 1`,
      [tecnicoId, data.especialidad_id, data.precio_base_tecnico, data.tiempo_estimado_minutos, data.anios_experiencia]
    );

    const tarifas = await this.getTarifas(usuario_id);
    return tarifas.find(t => t.especialidad_id === data.especialidad_id)!;
  }

  async addCertificate(
    usuario_id: number,
    data: { titulo: string; institucion: string; nivel_prestigio: string; documento_url: string; fecha_emision?: string }
  ): Promise<{ id: number }> {
    const tecnicoId = await this.getTechnicianIdByUserId(usuario_id);
    const [result] = await pool.query<ResultSetHeader>(
      `INSERT INTO CertificadoTecnico (Tecnico_id, titulo, institucion, nivel_prestigio, documento_url, fecha_emision, estado_revision)
       VALUES (?, ?, ?, ?, ?, ?, 'PENDIENTE')`,
      [tecnicoId, data.titulo, data.institucion, data.nivel_prestigio, data.documento_url, data.fecha_emision ? new Date(data.fecha_emision) : null]
    );
    return { id: result.insertId };
  }

  async getStats(usuario_id: number): Promise<TecnicoStats> {
    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT * FROM vw_tecnico_stats WHERE usuario_id = ?',
      [usuario_id]
    );
    if (rows.length === 0) {
      throw { statusCode: 403, message: 'El usuario no tiene perfil de técnico registrado.' };
    }
    const r = rows[0];
    const [saldoRows] = await pool.query<RowDataPacket[]>(
      'SELECT saldo_billetera, ganancias_totales FROM Tecnico WHERE Usuario_id = ?',
      [usuario_id]
    );
    return {
      tecnico_id: r.tecnico_id,
      servicios_completados: Number(r.servicios_completados || 0),
      calificacion_promedio: Number(r.calificacion_promedio || 5),
      total_resenas: Number(r.total_resenas || 0),
      ofertas_enviadas: Number(r.ofertas_enviadas || 0),
      ofertas_aceptadas: Number(r.ofertas_aceptadas || 0),
      tasa_aceptacion: Number(r.tasa_aceptacion || 0),
      saldo_billetera: Number(saldoRows[0]?.saldo_billetera || 0),
      ganancias_totales: Number(saldoRows[0]?.ganancias_totales || 0),
    };
  }

  /**
   * SPEC-QA-WEB-002 / RF-01: perfil profesional del técnico autenticado.
   * Agrega en una sola lectura los datos profesionales que antes estaban
   * hardcodeados en la web. No expone la clave del usuario.
   */
  async getProfessionalProfile(usuario_id: number): Promise<TechnicianProfessionalProfile> {
    const tecnicoId = await this.getTechnicianIdByUserId(usuario_id);
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT t.id AS tecnico_id, t.Usuario_id AS usuario_id,
              u.nombre_completo, u.avatar_url, u.documento_entidad, u.correo,
              u.telefono, u.distrito,
              u.estado_revision_admin AS verification_status,
              u.calificacion_promedio AS rating, u.total_calificaciones,
              t.tipo_vinculo, t.Sucursal_id AS sucursal_id, s.nombre AS sucursal_nombre,
              t.nivel_prestigio_academico AS academic_prestige,
              t.explicacion_experiencia AS experiencia_descripcion,
              t.disponible, t.radio_cobertura_km, t.total_servicios_completados,
              t.total_entregas_a_tiempo
       FROM Tecnico t
       JOIN Usuario u ON u.id = t.Usuario_id
       LEFT JOIN Sucursal s ON s.id = t.Sucursal_id
       WHERE t.id = ? AND t.Usuario_id = ?`,
      [tecnicoId, usuario_id]
    );
    if (rows.length === 0) {
      throw { statusCode: 403, message: 'El usuario no tiene perfil de técnico registrado.' };
    }
    const r = rows[0];

    // La vista de estadísticas es complementaria: si no existe, el perfil sigue respondiendo.
    let tasaAceptacion: number | null = null;
    try {
      const [statsRows] = await pool.query<RowDataPacket[]>(
        'SELECT tasa_aceptacion FROM vw_tecnico_stats WHERE usuario_id = ?',
        [usuario_id]
      );
      if (statsRows.length > 0 && statsRows[0].tasa_aceptacion != null) {
        tasaAceptacion = Number(statsRows[0].tasa_aceptacion);
      }
    } catch {
      /* vw_tecnico_stats es opcional */
    }

    const totalCompletados = Number(r.total_servicios_completados || 0);
    const onTimeRate = totalCompletados > 0
      ? Number(((Number(r.total_entregas_a_tiempo || 0) / totalCompletados) * 100).toFixed(1))
      : null;
    const totalCalificaciones = Number(r.total_calificaciones || 0);

    const tarifas = await this.getTarifas(usuario_id);
    const [certRows] = await pool.query<RowDataPacket[]>(
      `SELECT id, titulo, institucion, nivel_prestigio, documento_url, fecha_emision, estado_revision
       FROM CertificadoTecnico
       WHERE Tecnico_id = ?
       ORDER BY id DESC`,
      [tecnicoId]
    );

    return {
      tecnico_id: Number(r.tecnico_id),
      usuario_id: Number(r.usuario_id),
      nombre_completo: String(r.nombre_completo ?? ''),
      avatar_url: r.avatar_url ?? null,
      documento_entidad: r.documento_entidad ?? null,
      correo: r.correo ?? null,
      telefono: r.telefono ?? null,
      distrito: r.distrito ?? null,
      verification_status: r.verification_status as TechnicianProfessionalProfile['verification_status'],
      tipo_vinculo: (r.tipo_vinculo as TechnicianProfessionalProfile['tipo_vinculo']) ?? null,
      sucursal_id: r.sucursal_id ?? null,
      sucursal_nombre: r.sucursal_nombre ?? null,
      academic_prestige: r.academic_prestige ?? null,
      experiencia_descripcion: r.experiencia_descripcion ?? null,
      disponible: Boolean(r.disponible),
      radio_cobertura_km: Number(r.radio_cobertura_km || 0),
      // Sin reseñas el promedio por defecto de BD (5.00) no es un dato real.
      rating: totalCalificaciones > 0 && r.rating != null ? Number(r.rating) : null,
      total_calificaciones: totalCalificaciones,
      total_servicios_completados: totalCompletados,
      on_time_rate: onTimeRate,
      tasa_aceptacion: tasaAceptacion,
      especialidades: tarifas
        .filter((t) => t.activo)
        .map((t) => ({
          especialidad_id: t.especialidad_id,
          nombre: t.especialidad_nombre ?? '',
          categoria_id: t.categoria_id,
          precio_base_tecnico: Number(t.precio_base_tecnico),
          tiempo_estimado_minutos: Number(t.tiempo_estimado_minutos),
          anios_experiencia: Number(t.anios_experiencia),
        })),
      certificados: certRows.map((c) => ({
        id: Number(c.id),
        titulo: String(c.titulo ?? ''),
        institucion: String(c.institucion ?? ''),
        nivel_prestigio: c.nivel_prestigio ?? undefined,
        documento_url: c.documento_url ?? undefined,
        fecha_emision: c.fecha_emision
          ? new Date(c.fecha_emision).toISOString().slice(0, 10)
          : null,
        estado_revision: c.estado_revision as TechnicianProfessionalProfile['certificados'][number]['estado_revision'],
      })),
    };
  }

  /**
   * TES-16: la sucursal crea sus técnicos internos (EMPLEADO_SUCURSAL).
   * Solo reciben trabajos asignados por la tienda y están bloqueados del marketplace.
   */
  async createInternalTechnician(
    sucursalUsuarioId: number,
    data: {
      nombre_completo: string; correo: string; clave: string; telefono: string;
      documento_entidad: string; nivel_prestigio_academico: string; explicacion_experiencia?: string;
    }
  ): Promise<{ usuario_id: number; tecnico_id: number }> {
    const sucursalId = await this.getSucursalIdByUserId(sucursalUsuarioId);

    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      const [existing] = await connection.query<RowDataPacket[]>(
        'SELECT id FROM Usuario WHERE correo = ?',
        [data.correo]
      );
      if (existing.length > 0) {
        throw { statusCode: 409, message: 'El correo ya está registrado.' };
      }

      const [userResult] = await connection.query<ResultSetHeader>(
        `INSERT INTO Usuario (
          correo, clave, rol, nombre_completo, f_nacimiento, telefono,
          tipo_di, documento_entidad, es_verificado, estado, estado_revision_admin
        ) VALUES (?, ?, 'tecnico', ?, CURDATE(), ?, 'DNI', ?, 1, 1, 'APROBADO')`,
        [data.correo, data.clave, data.nombre_completo, data.telefono, data.documento_entidad]
      );

      const [tecResult] = await connection.query<ResultSetHeader>(
        `INSERT INTO Tecnico (Usuario_id, Sucursal_id, tipo_vinculo, nivel_prestigio_academico, explicacion_experiencia, disponible)
         VALUES (?, ?, 'EMPLEADO_SUCURSAL', ?, ?, 1)`,
        [userResult.insertId, sucursalId, data.nivel_prestigio_academico, data.explicacion_experiencia ?? null]
      );

      await connection.commit();
      return { usuario_id: userResult.insertId, tecnico_id: tecResult.insertId };
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  /** Técnicos internos (EMPLEADO_SUCURSAL) de la sucursal gestionada por el usuario. */
  async getBranchTeam(sucursalUsuarioId: number): Promise<any[]> {
    const sucursalId = await this.getSucursalIdByUserId(sucursalUsuarioId);
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT t.id AS tecnico_id, u.id AS usuario_id, u.nombre_completo, u.correo,
              u.telefono, u.avatar_url, u.calificacion_promedio,
              t.disponible, t.tipo_vinculo, t.nivel_prestigio_academico,
              t.total_servicios_completados, t.total_ofertas_aceptadas
       FROM Tecnico t
       JOIN Usuario u ON t.Usuario_id = u.id
       WHERE t.Sucursal_id = ? AND u.estado = 1
       ORDER BY u.nombre_completo ASC`,
      [sucursalId]
    );
    return rows.map((r) => ({
      ...r,
      calificacion_promedio: Number(r.calificacion_promedio || 5),
      disponible: Boolean(r.disponible),
    }));
  }

  /** La sucursal edita los datos de uno de sus técnicos internos. */
  async updateInternalTechnician(
    sucursalUsuarioId: number,
    tecnicoUsuarioId: number,
    data: {
      nombre_completo?: string; telefono?: string; documento_entidad?: string;
      nivel_prestigio_academico?: string; explicacion_experiencia?: string; disponible?: boolean;
    }
  ): Promise<void> {
    const sucursalId = await this.getSucursalIdByUserId(sucursalUsuarioId);

    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT t.id FROM Tecnico t
       JOIN Usuario u ON t.Usuario_id = u.id
       WHERE t.Usuario_id = ? AND t.Sucursal_id = ? AND u.estado = 1`,
      [tecnicoUsuarioId, sucursalId]
    );
    if (rows.length === 0) {
      throw { statusCode: 404, message: 'Técnico no encontrado en tu sucursal.' };
    }

    const camposUsuario: string[] = [];
    const valoresUsuario: (string | number)[] = [];
    if (data.nombre_completo !== undefined) { camposUsuario.push('nombre_completo = ?'); valoresUsuario.push(data.nombre_completo); }
    if (data.telefono !== undefined) { camposUsuario.push('telefono = ?'); valoresUsuario.push(data.telefono); }
    if (data.documento_entidad !== undefined) { camposUsuario.push('documento_entidad = ?'); valoresUsuario.push(data.documento_entidad); }
    if (camposUsuario.length > 0) {
      await pool.query(`UPDATE Usuario SET ${camposUsuario.join(', ')} WHERE id = ?`, [...valoresUsuario, tecnicoUsuarioId]);
    }

    const camposTecnico: string[] = [];
    const valoresTecnico: (string | number)[] = [];
    if (data.nivel_prestigio_academico !== undefined) { camposTecnico.push('nivel_prestigio_academico = ?'); valoresTecnico.push(data.nivel_prestigio_academico); }
    if (data.explicacion_experiencia !== undefined) { camposTecnico.push('explicacion_experiencia = ?'); valoresTecnico.push(data.explicacion_experiencia); }
    if (data.disponible !== undefined) { camposTecnico.push('disponible = ?'); valoresTecnico.push(data.disponible ? 1 : 0); }
    if (camposTecnico.length > 0) {
      await pool.query(`UPDATE Tecnico SET ${camposTecnico.join(', ')} WHERE Usuario_id = ?`, [...valoresTecnico, tecnicoUsuarioId]);
    }
  }

  /** Soft-delete: la sucursal da de baja a un técnico interno sin servicios activos. */
  async deleteInternalTechnician(sucursalUsuarioId: number, tecnicoUsuarioId: number): Promise<void> {
    const sucursalId = await this.getSucursalIdByUserId(sucursalUsuarioId);

    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT t.id FROM Tecnico t
       JOIN Usuario u ON t.Usuario_id = u.id
       WHERE t.Usuario_id = ? AND t.Sucursal_id = ? AND u.estado = 1`,
      [tecnicoUsuarioId, sucursalId]
    );
    if (rows.length === 0) {
      throw { statusCode: 404, message: 'Técnico no encontrado en tu sucursal.' };
    }

    const [activos] = await pool.query<RowDataPacket[]>(
      `SELECT id FROM SolicitudServicio
       WHERE Tecnico_id = ? AND estado IN ('ASIGNADO', 'EN_CAMINO', 'EN_PUNTO', 'EN_DIAGNOSTICO', 'EN_PROGRESO')
       LIMIT 1`,
      [rows[0].id]
    );
    if (activos.length > 0) {
      throw {
        statusCode: 409,
        message: 'El técnico tiene servicios en curso. Debes reasignarlos o completarlos antes de darlo de baja.',
      };
    }

    await pool.query('UPDATE Usuario SET estado = 0 WHERE id = ?', [tecnicoUsuarioId]);
  }

  /**
   * Asignación directa: la sucursal asigna un técnico interno a una solicitud
   * dirigida a su tienda (DIRECTA_SUCURSAL). Transacción ACID con oferta
   * ACEPTADA implícita, rechazo de pendientes, sala de chat y mensaje de sistema.
   */
  async assignInternalTechnician(
    sucursalUsuarioId: number,
    solicitudServicioId: number,
    tecnicoUsuarioId: number
  ): Promise<AssignOfferResult> {
    const sucursalId = await this.getSucursalIdByUserId(sucursalUsuarioId);

    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      const [reqRows] = await connection.query<RowDataPacket[]>(
        `SELECT ss.id, ss.Cliente_id, ss.Sucursal_id, ss.estado, ss.titulo,
                ss.presupuesto_inicial_cliente, ss.fecha_programada, ss.franja_horaria,
                c.Usuario_id AS cliente_usuario_id
         FROM SolicitudServicio ss
         JOIN Cliente c ON ss.Cliente_id = c.id
         WHERE ss.id = ?
         FOR UPDATE`,
        [solicitudServicioId]
      );
      if (reqRows.length === 0) {
        throw { statusCode: 404, message: 'Solicitud no encontrada.' };
      }
      const solicitud = reqRows[0];
      if (solicitud.Sucursal_id !== sucursalId) {
        throw { statusCode: 403, message: 'Esta solicitud no está dirigida a tu sucursal.' };
      }
      if (!['PENDIENTE', 'OFERTADO'].includes(solicitud.estado)) {
        throw { statusCode: 400, message: `La solicitud ya no admite asignación (estado: ${solicitud.estado}).` };
      }

      const [tecRows] = await connection.query<RowDataPacket[]>(
        `SELECT t.id, t.disponible FROM Tecnico t
         JOIN Usuario u ON t.Usuario_id = u.id
         WHERE t.Usuario_id = ? AND u.estado = 1
         FOR UPDATE`,
        [tecnicoUsuarioId]
      );
      if (tecRows.length === 0) {
        throw { statusCode: 404, message: 'Técnico no encontrado.' };
      }
      const tecnico = tecRows[0];
      const [ownerRows] = await connection.query<RowDataPacket[]>(
        'SELECT Sucursal_id FROM Tecnico WHERE id = ?',
        [tecnico.id]
      );
      if (!ownerRows[0]?.Sucursal_id || ownerRows[0].Sucursal_id !== sucursalId) {
        throw { statusCode: 403, message: 'El técnico no pertenece a tu sucursal.' };
      }
      if (!tecnico.disponible) {
        throw { statusCode: 400, message: 'El técnico no está disponible actualmente.' };
      }

      const precioFinal = Number(solicitud.presupuesto_inicial_cliente);

      await connection.query<ResultSetHeader>(
        `INSERT INTO OfertasTecnico (
           SolicitudServicio_id, ofertado_por_tipo, Tecnico_id,
           descripcion_oferta, precio_oferta, es_contrapropuesta, estado
         ) VALUES (?, 'TECNICO_INDEPENDIENTE', ?, 'Asignación interna de sucursal', ?, 0, 'ACEPTADA')`,
        [solicitudServicioId, tecnico.id, precioFinal]
      );

      await connection.query(
        `UPDATE SolicitudServicio
         SET Tecnico_id = ?, precio_final_acordado = ?, estado = 'ASIGNADO', chat_habilitado = 1
         WHERE id = ?`,
        [tecnico.id, precioFinal, solicitudServicioId]
      );

      await connection.query(
        `UPDATE OfertasTecnico SET estado = 'RECHAZADA'
         WHERE SolicitudServicio_id = ? AND estado = 'PENDIENTE'`,
        [solicitudServicioId]
      );

      await connection.query(
        'UPDATE Tecnico SET total_ofertas_aceptadas = total_ofertas_aceptadas + 1 WHERE id = ?',
        [tecnico.id]
      );

      let chatSalaId: number;
      const [salaRows] = await connection.query<RowDataPacket[]>(
        'SELECT id FROM ChatSala WHERE SolicitudServicio_id = ?',
        [solicitudServicioId]
      );
      if (salaRows.length > 0) {
        chatSalaId = salaRows[0].id;
        await connection.query('UPDATE ChatSala SET esta_activa = 1 WHERE id = ?', [chatSalaId]);
      } else {
        const [insertSala] = await connection.query<ResultSetHeader>(
          'INSERT INTO ChatSala (SolicitudServicio_id, Cliente_id, Tecnico_id, Sucursal_id, esta_activa) VALUES (?, ?, ?, ?, 1)',
          [solicitudServicioId, solicitud.Cliente_id, tecnico.id, sucursalId]
        );
        chatSalaId = insertSala.insertId;
      }

      await connection.query(
        `INSERT INTO MensajeChat (ChatSala_id, remitente_id, contenido, tipo)
         VALUES (?, ?, 'Sistema: Tu sucursal asignó un técnico interno. El chat se ha desbloqueado para coordinar la visita.', 'SISTEMA')`,
        [chatSalaId, solicitud.cliente_usuario_id]
      );

      await connection.commit();

      return {
        solicitud_servicio_id: solicitudServicioId,
        tecnico_usuario_id: tecnicoUsuarioId,
        cliente_usuario_id: solicitud.cliente_usuario_id,
        sucursal_id: sucursalId,
        tecnico_id: tecnico.id,
        precio_final: precioFinal,
        chat_sala_id: chatSalaId,
        titulo: solicitud.titulo,
        fecha_programada: solicitud.fecha_programada ?? undefined,
        franja_horaria: solicitud.franja_horaria ?? undefined,
      };
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }
}
