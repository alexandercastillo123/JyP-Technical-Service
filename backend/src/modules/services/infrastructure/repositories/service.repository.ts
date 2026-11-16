import { RowDataPacket, ResultSetHeader } from 'mysql2';
import { pool } from '@shared/infrastructure/database';
import { NotFoundError } from '@shared/domain/errors/http.error';
import {
  IServiceRepository,
  CreateSolicitudParams,
  EstimatePriceParams,
} from '../../domain/interfaces/service-repository.interface';
import {
  Categoria,
  Especialidad,
  SolicitudServicio,
  SolicitudServicioConDetalle,
  EstadoSolicitud,
  PriceEstimationResult,
  Ubicacion,
} from '../../domain/entities/service-request.entity';

const URGENCIA_FACTORES: Record<string, number> = {
  BAJA: 1.0,
  NORMAL: 1.0,
  ALTA: 1.25,
  URGENTE: 1.5,
};
const RECARGO_KM = 1.5;
const PRECIO_MINIMO_GLOBAL = 35;

function mapRow(row: any): SolicitudServicioConDetalle {
  return {
    id: row.id,
    cliente_id: row.Cliente_id,
    categoria_id: row.Categoria_id,
    especialidad_id: row.Especialidad_id ?? undefined,
    tipo_solicitud: row.tipo_solicitud,
    sucursal_id: row.Sucursal_id ?? undefined,
    tecnico_id: row.Tecnico_id ?? undefined,
    ubicacion_id: row.Ubicacion_id ?? undefined,
    titulo: row.titulo,
    descripcion: row.descripcion,
    dispositivo_tipo: row.dispositivo_tipo ?? undefined,
    dispositivo_marca_modelo: row.dispositivo_marca_modelo ?? undefined,
    prioridad: row.prioridad,
    latitud: row.latitud ? Number(row.latitud) : undefined,
    longitud: row.longitud ? Number(row.longitud) : undefined,
    direccion_texto: row.direccion_texto ?? undefined,
    distrito: row.distrito ?? undefined,
    modalidad: row.modalidad ?? undefined,
    franja_horaria: row.franja_horaria ?? undefined,
    notas_tecnicas: row.notas_tecnicas ?? undefined,
    precio_estimado: Number(row.precio_estimado_sistema),
    precio_minimo_permitido: Number(row.precio_minimo_permitido),
    precio_maximo_permitido: Number(row.precio_maximo_permitido),
    presupuesto_inicial_cliente: Number(row.presupuesto_inicial_cliente),
    precio_final_acordado: row.precio_final_acordado != null ? Number(row.precio_final_acordado) : null,
    estado: row.estado,
    fecha_solicitud: row.fecha_solicitud,
    turno_hora_solicitud: row.turno_hora_solicitud,
    fecha_programada: row.fecha_programada ?? undefined,
    hora_en_camino: row.hora_en_camino ?? undefined,
    hora_llegada_punto: row.hora_llegada_punto ?? undefined,
    tiempo_espera_minutos: row.tiempo_espera_minutos ?? undefined,
    hora_inicio_trabajo: row.hora_inicio_trabajo ?? undefined,
    fecha_completada: row.fecha_completada ?? undefined,
    duracion_real_min: row.duracion_real_min ?? undefined,
    chat_habilitado: Boolean(row.chat_habilitado),
    motivo_cancelacion: row.motivo_cancelacion ?? undefined,
    motivo_cancelacion_codigo: row.motivo_cancelacion_codigo ?? undefined,
    cancelado_por_rol: row.cancelado_por_rol ?? undefined,
    cancelado_por_usuario_id: row.cancelado_por_usuario_id ?? undefined,
    creado_en: row.creado_en,
    categoria: row.categoria_nombre ? { id: row.Categoria_id, nombre: row.categoria_nombre } : undefined,
    especialidad: row.especialidad_nombre ? { id: row.Especialidad_id, nombre: row.especialidad_nombre } : undefined,
  };
}

export class ServiceRepository implements IServiceRepository {
  async getCategorias(): Promise<Categoria[]> {
    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT id, nombre, descripcion, precio_base, icono, estado FROM Categoria WHERE estado = 1 ORDER BY id ASC'
    );
    return rows.map(r => ({
      id: r.id,
      nombre: r.nombre,
      descripcion: r.descripcion,
      precio_base: Number(r.precio_base || 50),
      icono: r.icono,
      estado: Boolean(r.estado),
    }));
  }

  async getEspecialidades(categoria_id?: number): Promise<Especialidad[]> {
    let query = `SELECT id, Categoria_id, nombre, precio_referencial_mercado, tiempo_estimado_minutos
                 FROM Especialidad WHERE estado = 1`;
    const params: any[] = [];
    if (categoria_id) {
      query += ' AND Categoria_id = ?';
      params.push(categoria_id);
    }
    query += ' ORDER BY Categoria_id, id';
    const [rows] = await pool.query<RowDataPacket[]>(query, params);
    return rows.map(r => ({
      id: r.id,
      categoria_id: r.Categoria_id,
      nombre: r.nombre,
      precio_referencial_mercado: Number(r.precio_referencial_mercado),
      tiempo_estimado_minutos: r.tiempo_estimado_minutos,
    }));
  }

  /**
   * Cotizador algorítmico:
   *   base = 0.4 * promedio_tarifas_tecnicos + 0.4 * referencia_mercado + 0.2 * precio_base_categoria
   *   est  = base * factor_urgencia + distancia_km * S/ 1.50
   *   margen = [max(35, est * 0.75), est * 1.40]
   */
  async estimatePrice(params: EstimatePriceParams): Promise<PriceEstimationResult> {
    const [catRows] = await pool.query<RowDataPacket[]>(
      'SELECT id, nombre, precio_base FROM Categoria WHERE id = ?',
      [params.categoria_id]
    );
    if (catRows.length === 0) {
      throw { statusCode: 404, message: `La categoría ${params.categoria_id} no existe.` };
    }
    const categoria = catRows[0];
    const precioBaseCategoria = Number(categoria.precio_base) || 50;

    let especialidadId = params.especialidad_id;
    let promedioTarifas = 0;
    let referenciaMercado = 0;
    let especialidadNombre: string | undefined;

    if (especialidadId) {
      const [espRows] = await pool.query<RowDataPacket[]>(
        'SELECT id, nombre, precio_referencial_mercado FROM Especialidad WHERE id = ? AND estado = 1',
        [especialidadId]
      );
      if (espRows.length === 0) {
        throw { statusCode: 404, message: `La especialidad ${especialidadId} no existe.` };
      }
      especialidadNombre = espRows[0].nombre;
      referenciaMercado = Number(espRows[0].precio_referencial_mercado) || 0;

      const [tarifaRows] = await pool.query<RowDataPacket[]>(
        `SELECT AVG(tts.precio_base_tecnico) AS promedio
         FROM TarifaTecnicoServicio tts
         JOIN Tecnico t ON tts.Tecnico_id = t.id
         JOIN Usuario u ON t.Usuario_id = u.id
         WHERE tts.Especialidad_id = ? AND tts.activo = 1 AND u.estado = 1`,
        [especialidadId]
      );
      promedioTarifas = Number(tarifaRows[0]?.promedio) || 0;

      // Si no hay tarifas declaradas, usar la referencia como proxy del mercado
      if (promedioTarifas === 0) promedioTarifas = referenciaMercado;
    } else {
      // Sin especialidad: promediar tarifas de la categoría completa
      const [tarifaRows] = await pool.query<RowDataPacket[]>(
        `SELECT AVG(tts.precio_base_tecnico) AS promedio
         FROM TarifaTecnicoServicio tts
         JOIN Especialidad e ON tts.Especialidad_id = e.id
         WHERE e.Categoria_id = ? AND tts.activo = 1`,
        [params.categoria_id]
      );
      promedioTarifas = Number(tarifaRows[0]?.promedio) || precioBaseCategoria;
      referenciaMercado = promedioTarifas;
    }

    const [refRows] = await pool.query<RowDataPacket[]>(
      'SELECT precio_promedio_mercado FROM ReferenciaPrecioMercado WHERE Especialidad_id = ? ORDER BY fecha_actualizacion DESC LIMIT 1',
      [especialidadId ?? 0]
    );
    if (refRows.length > 0) referenciaMercado = Number(refRows[0].precio_promedio_mercado);

    // Distancia: del cliente al técnico disponible más cercano con tarifa para la especialidad
    let distanciaKm = 0;
    if (params.latitud !== undefined && params.longitud !== undefined) {
      const techWhere = especialidadId
        ? 'AND EXISTS (SELECT 1 FROM TarifaTecnicoServicio t2 WHERE t2.Tecnico_id = t.id AND t2.Especialidad_id = ? AND t2.activo = 1)'
        : '';
      const techParams = especialidadId
        ? [params.latitud, params.longitud, params.latitud, especialidadId, 30]
        : [params.latitud, params.longitud, params.latitud, 30];
      const [distRows] = await pool.query<RowDataPacket[]>(
        `SELECT (6371 * acos(LEAST(1,
            cos(radians(?)) * cos(radians(u.latitud)) *
            cos(radians(u.longitud) - radians(?)) +
            sin(radians(?)) * sin(radians(u.latitud))
          ))) AS distancia_km
         FROM Tecnico t
         JOIN Usuario u ON t.Usuario_id = u.id
         WHERE u.es_verificado = 1 AND u.estado = 1 AND t.disponible = 1
           AND u.latitud IS NOT NULL AND u.longitud IS NOT NULL
           ${techWhere}
         ORDER BY distancia_km ASC
         LIMIT 1`,
        techParams
      );
      distanciaKm = distRows.length > 0 ? Math.min(Number(distRows[0].distancia_km) || 0, 30) : 0;
    }

    const base =
      0.4 * promedioTarifas +
      0.4 * referenciaMercado +
      0.2 * precioBaseCategoria;

    const factorUrgencia = URGENCIA_FACTORES[params.prioridad] ?? 1.0;
    const recargoDistancia = Math.round(distanciaKm * RECARGO_KM * 100) / 100;
    const estimado = Math.round(base * factorUrgencia + recargoDistancia);
    const minimo = Math.max(PRECIO_MINIMO_GLOBAL, Math.round(estimado * 0.75));
    const maximo = Math.round(estimado * 1.4);

    return {
      categoria_id: params.categoria_id,
      categoria_nombre: categoria.nombre,
      especialidad_id: especialidadId,
      especialidad_nombre: especialidadNombre,
      componentes: {
        promedio_tarifas_tecnicos: Math.round(promedioTarifas * 100) / 100,
        referencia_precio_mercado: Math.round(referenciaMercado * 100) / 100,
        precio_base_categoria: precioBaseCategoria,
      },
      factor_urgencia: factorUrgencia,
      recargo_distancia: recargoDistancia,
      distancia_km: Math.round(distanciaKm * 100) / 100,
      precio_estimado: estimado,
      precio_minimo_permitido: minimo,
      precio_maximo_permitido: maximo,
      explicacion:
        `0.4×tarifas(S/ ${(0.4 * promedioTarifas).toFixed(2)}) + 0.4×mercado(S/ ${(0.4 * referenciaMercado).toFixed(2)}) ` +
        `+ 0.2×base categoría(S/ ${(0.2 * precioBaseCategoria).toFixed(2)}) = S/ ${base.toFixed(2)}; ` +
        `urgencia ×${factorUrgencia}; distancia ${distanciaKm.toFixed(1)} km (+S/ ${recargoDistancia.toFixed(2)}). ` +
        `Rango permitido: S/ ${minimo} - S/ ${maximo}.`,
    };
  }

  async createSolicitud(data: CreateSolicitudParams): Promise<SolicitudServicioConDetalle> {
    const estimacion = await this.estimatePrice({
      categoria_id: data.categoria_id,
      especialidad_id: data.especialidad_id,
      prioridad: data.prioridad,
      latitud: data.latitud,
      longitud: data.longitud,
    });

    // Anti-fraude: el presupuesto del cliente debe estar dentro del margen del algoritmo
    if (
      data.presupuesto_inicial_cliente < estimacion.precio_minimo_permitido ||
      data.presupuesto_inicial_cliente > estimacion.precio_maximo_permitido
    ) {
      throw {
        statusCode: 400,
        message: `El presupuesto (S/ ${data.presupuesto_inicial_cliente}) está fuera del margen justo permitido (S/ ${estimacion.precio_minimo_permitido} - S/ ${estimacion.precio_maximo_permitido}). ${estimacion.explicacion}`,
      };
    }

    let lat = data.latitud ?? null;
    let lng = data.longitud ?? null;
    let direccionTexto = data.direccion_texto ?? null;
    let distrito = data.distrito ?? null;

    if (data.ubicacion_id && (lat === null || direccionTexto === null)) {
      const [uRows] = await pool.query<RowDataPacket[]>(
        'SELECT direccion, distrito, latitud, longitud FROM Ubicaciones WHERE id = ?',
        [data.ubicacion_id]
      );
      if (uRows.length > 0) {
        direccionTexto = direccionTexto || uRows[0].direccion;
        distrito = distrito || uRows[0].distrito;
        lat = lat ?? uRows[0].latitud;
        lng = lng ?? uRows[0].longitud;
      }
    }

    const [result] = await pool.query<ResultSetHeader>(
      `INSERT INTO SolicitudServicio (
        Cliente_id, Categoria_id, Especialidad_id, tipo_solicitud, Sucursal_id, Ubicacion_id,
        titulo, descripcion, dispositivo_tipo, dispositivo_marca_modelo, prioridad,
        latitud, longitud, direccion_texto, distrito, modalidad, franja_horaria, notas_tecnicas,
        precio_estimado_sistema, precio_minimo_permitido, precio_maximo_permitido, presupuesto_inicial_cliente,
        fecha_solicitud, turno_hora_solicitud, fecha_programada, estado, chat_habilitado
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'PENDIENTE', 0)`,
      [
        data.cliente_id, data.categoria_id, data.especialidad_id ?? null,
        data.tipo_solicitud, data.sucursal_id ?? null, data.ubicacion_id ?? null,
        data.titulo || `Soporte Técnico - ${estimacion.categoria_nombre}`,
        data.descripcion, data.dispositivo_tipo ?? null, data.dispositivo_marca_modelo ?? null,
        data.prioridad, lat, lng, direccionTexto, distrito,
        data.modalidad ?? 'DOMICILIO', data.franja_horaria ?? null, data.notas_tecnicas ?? null,
        estimacion.precio_estimado, estimacion.precio_minimo_permitido, estimacion.precio_maximo_permitido,
        data.presupuesto_inicial_cliente,
        data.fecha_solicitud, data.turno_hora_solicitud, data.fecha_programada ?? null,
      ]
    );

    const solicitudId = result.insertId;

    if (data.imagenes && data.imagenes.length > 0) {
      await this.addImagenes(solicitudId, data.imagenes);
    }

    return (await this.getSolicitudById(solicitudId))!;
  }

  async addImagenes(solicitud_id: number, urls: string[]): Promise<void> {
    for (const url of urls) {
      await pool.query(
        'INSERT INTO Imagen_Solicitud (SolicitudServicio_id, url_imagen) VALUES (?, ?)',
        [solicitud_id, url]
      );
    }
  }

  async getMySolicitudes(cliente_id: number): Promise<SolicitudServicioConDetalle[]> {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT ss.*, c.nombre AS categoria_nombre, e.nombre AS especialidad_nombre
       FROM SolicitudServicio ss
       JOIN Categoria c ON ss.Categoria_id = c.id
       LEFT JOIN Especialidad e ON ss.Especialidad_id = e.id
       WHERE ss.Cliente_id = ?
       ORDER BY ss.creado_en DESC`,
      [cliente_id]
    );
    return Promise.all(rows.map(r => this.getSolicitudById(r.id) as Promise<SolicitudServicioConDetalle>));
  }

  async getTecnicoSolicitudes(tecnico_id: number): Promise<SolicitudServicioConDetalle[]> {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT ss.id FROM SolicitudServicio ss
       WHERE ss.Tecnico_id = ?
       ORDER BY ss.creado_en DESC`,
      [tecnico_id]
    );
    return Promise.all(rows.map(r => this.getSolicitudById(r.id) as Promise<SolicitudServicioConDetalle>));
  }

  async getSucursalSolicitudes(sucursal_id: number): Promise<SolicitudServicioConDetalle[]> {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT ss.id FROM SolicitudServicio ss
       WHERE ss.Sucursal_id = ?
       ORDER BY ss.creado_en DESC`,
      [sucursal_id]
    );
    return Promise.all(rows.map(r => this.getSolicitudById(r.id) as Promise<SolicitudServicioConDetalle>));
  }

  async getSolicitudById(id: number): Promise<SolicitudServicioConDetalle | null> {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT ss.*, c.nombre AS categoria_nombre, e.nombre AS especialidad_nombre
       FROM SolicitudServicio ss
       JOIN Categoria c ON ss.Categoria_id = c.id
       LEFT JOIN Especialidad e ON ss.Especialidad_id = e.id
       WHERE ss.id = ?`,
      [id]
    );
    if (rows.length === 0) return null;

    const solicitud = mapRow(rows[0]);

    const [cRows] = await pool.query<RowDataPacket[]>(
      `SELECT u.id, u.nombre_completo, u.telefono, u.correo, u.calificacion_promedio, u.avatar_url
       FROM Cliente c JOIN Usuario u ON c.Usuario_id = u.id WHERE c.id = ?`,
      [rows[0].Cliente_id]
    );
    if (cRows.length > 0) {
      solicitud.cliente = {
        id: cRows[0].id,
        nombre_completo: cRows[0].nombre_completo,
        telefono: cRows[0].telefono,
        correo: cRows[0].correo,
        calificacion_promedio: Number(cRows[0].calificacion_promedio || 5),
        avatar_url: cRows[0].avatar_url,
      };
    }

    if (rows[0].Tecnico_id) {
      const [tRows] = await pool.query<RowDataPacket[]>(
        `SELECT u.id, u.nombre_completo, u.telefono, u.calificacion_promedio, u.avatar_url
         FROM Tecnico t JOIN Usuario u ON t.Usuario_id = u.id WHERE t.id = ?`,
        [rows[0].Tecnico_id]
      );
      if (tRows.length > 0) {
        solicitud.tecnico = {
          id: tRows[0].id,
          nombre_completo: tRows[0].nombre_completo,
          telefono: tRows[0].telefono,
          calificacion_promedio: Number(tRows[0].calificacion_promedio || 5),
          avatar_url: tRows[0].avatar_url,
        };
      }
    }

    if (rows[0].Sucursal_id) {
      const [sRows] = await pool.query<RowDataPacket[]>(
        'SELECT id, nombre, direccion FROM Sucursal WHERE id = ?',
        [rows[0].Sucursal_id]
      );
      if (sRows.length > 0) {
        solicitud.sucursal = {
          id: sRows[0].id,
          nombre: sRows[0].nombre,
          direccion: sRows[0].direccion,
        };
      }
    }

    const [imgRows] = await pool.query<RowDataPacket[]>(
      'SELECT id, url_imagen, SolicitudServicio_id FROM Imagen_Solicitud WHERE SolicitudServicio_id = ?',
      [id]
    );
    solicitud.imagenes = imgRows.map(r => ({
      id: r.id,
      url_imagen: r.url_imagen,
      solicitud_servicio_id: r.SolicitudServicio_id,
    }));

    return solicitud;
  }

  /**
   * Máquina de estados con confirmación doble para EN_PROGRESO.
   * Regla: EN_PROGRESO exige confirmación del cliente Y del técnico.
   */
  async advanceEstado(
    solicitud_id: number,
    nuevo_estado: EstadoSolicitud,
    extras?: { confirmado_por?: 'cliente' | 'tecnico'; motivo_cancelacion_codigo?: string }
  ): Promise<SolicitudServicioConDetalle> {
    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT estado, confirmaciones_inicio FROM SolicitudServicio WHERE id = ?',
      [solicitud_id]
    );
    if (rows.length === 0) {
      throw { statusCode: 404, message: 'Solicitud de servicio no encontrada.' };
    }

    const actual = rows[0].estado as EstadoSolicitud;
    const transiciones: Record<EstadoSolicitud, EstadoSolicitud[]> = {
      PENDIENTE: ['CANCELADO', 'ANULADO'],
      OFERTADO: ['CANCELADO', 'ANULADO'],
      ASIGNADO: ['EN_CAMINO', 'CANCELADO', 'ANULADO'],
      EN_CAMINO: ['EN_PUNTO', 'CANCELADO', 'ANULADO'],
      EN_PUNTO: ['EN_DIAGNOSTICO', 'CANCELADO', 'ANULADO'],
      EN_DIAGNOSTICO: ['EN_PROGRESO', 'CANCELADO'],
      EN_PROGRESO: ['COMPLETADO', 'CANCELADO'],
      CONFIRMADO: [],
      COMPLETADO: [],
      CANCELADO: [],
      ANULADO: [],
    };

    if (!transiciones[actual]?.includes(nuevo_estado)) {
      throw { statusCode: 400, message: `Transición inválida: ${actual} → ${nuevo_estado}.` };
    }

    const setClauses: string[] = ['estado = ?'];
    const values: any[] = [nuevo_estado];

    switch (nuevo_estado) {
      case 'EN_CAMINO':
        setClauses.push('hora_en_camino = NOW()');
        break;
      case 'EN_PUNTO':
        setClauses.push('hora_llegada_punto = NOW()');
        break;
      case 'EN_DIAGNOSTICO':
        setClauses.push("confirmaciones_inicio = JSON_SET(COALESCE(confirmaciones_inicio, JSON_OBJECT()), '$.diagnostico', TRUE)");
        break;
      case 'EN_PROGRESO': {
        const quien = extras?.confirmado_por;
        if (!quien) {
          throw { statusCode: 400, message: 'Debe indicar confirmado_por (cliente o tecnico).' };
        }
        // Confirmación atómica (anti-race, PROP-06): JSON_SET en el UPDATE
        // evita el clásico read-modify-write concurrente sobre el JSON.
        const [confUpd] = await pool.query<ResultSetHeader>(
          "UPDATE SolicitudServicio SET confirmaciones_inicio = JSON_SET(COALESCE(confirmaciones_inicio, JSON_OBJECT()), ?, TRUE) WHERE id = ? AND estado = 'EN_DIAGNOSTICO'",
          [`$.${quien}`, solicitud_id]
        );
        if (confUpd.affectedRows === 0) {
          throw { statusCode: 409, message: 'El estado del servicio cambió recientemente. Recarga e intenta nuevamente.' };
        }
        const [confRows] = await pool.query<RowDataPacket[]>(
          'SELECT confirmaciones_inicio FROM SolicitudServicio WHERE id = ?',
          [solicitud_id]
        );
        const confirmaciones = JSON.parse(confRows[0]?.confirmaciones_inicio || '{}');
        if (!confirmaciones.cliente || !confirmaciones.tecnico) {
          // Falta la otra parte: se queda EN_DIAGNOSTICO hasta la doble confirmación
          const pendiente = await this.getSolicitudById(solicitud_id);
          (pendiente as any).mensaje = `Confirmación de ${quien} registrada. Se habilitará EN_PROGRESO cuando ambas partes confirmen.`;
          return pendiente!;
        }
        setClauses.push('hora_inicio_trabajo = NOW()');
        setClauses.push('confirmaciones_inicio = ?');
        values.push(JSON.stringify(confirmaciones));
        break;
      }
      case 'COMPLETADO':
        setClauses.push('fecha_completada = NOW()');
        setClauses.push(
          'duracion_real_min = TIMESTAMPDIFF(MINUTE, COALESCE(hora_inicio_trabajo, hora_en_camino, creado_en), NOW())'
        );
        break;
      case 'CANCELADO':
        setClauses.push('chat_habilitado = 0');
        if (extras?.motivo_cancelacion_codigo) {
          setClauses.push('motivo_cancelacion_codigo = ?');
          values.push(extras.motivo_cancelacion_codigo);
        }
        break;
      default:
        break;
    }

    // Transición condicional (anti-race, PROP-06): si otra petición cambió el
    // estado entre la lectura y el UPDATE, el WHERE no coincide y se rechaza.
    values.push(solicitud_id, actual);
    const [upd] = await pool.query<ResultSetHeader>(
      `UPDATE SolicitudServicio SET ${setClauses.join(', ')} WHERE id = ? AND estado = ?`,
      values
    );
    if (upd.affectedRows === 0) {
      throw {
        statusCode: 409,
        message: `El servicio ya no está en estado ${actual}. Recarga e intenta nuevamente.`,
      };
    }

    return (await this.getSolicitudById(solicitud_id))!;
  }

  /**
   * Cancelación inDrive ACID: estado + penalización (-0.20) + contador en una transacción.
   */
  async cancelSolicitud(
    id: number,
    usuario_id: number,
    motivo: string,
    codigoMotivo?: string
  ): Promise<{ solicitud: SolicitudServicio; nueva_calificacion: number; mensaje_penalizacion: string }> {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      const PUNTOS = 0.2;
      const rolRows = await connection.query<RowDataPacket[]>(
        'SELECT rol FROM Usuario WHERE id = ?',
        [usuario_id]
      );
      const canceladoPorRol = (rolRows[0] as RowDataPacket[])[0]?.rol || 'cliente';

      await connection.query(
        `UPDATE SolicitudServicio
         SET estado = 'CANCELADO', motivo_cancelacion = ?, motivo_cancelacion_codigo = ?,
             cancelado_por_rol = ?, cancelado_por_usuario_id = ?, chat_habilitado = 0
         WHERE id = ?`,
        [motivo, codigoMotivo ?? null, canceladoPorRol, usuario_id, id]
      );

      await connection.query(
        'INSERT INTO PenalizacionCancelacion (Usuario_id, SolicitudServicio_id, motivo, penalizacion_puntos) VALUES (?, ?, ?, ?)',
        [usuario_id, id, motivo, PUNTOS]
      );

      // La penalización resta puntos sin destruir el promedio de reseñas (calificacion_efectiva)
      await connection.query(
        `UPDATE Usuario
         SET puntos_penalizacion = puntos_penalizacion + ?,
             total_cancelaciones = total_cancelaciones + 1
         WHERE id = ?`,
        [PUNTOS, usuario_id]
      );

      await connection.commit();

      const [uRows] = await pool.query<RowDataPacket[]>(
        'SELECT calificacion_promedio, puntos_penalizacion, calificacion_efectiva FROM Usuario WHERE id = ?',
        [usuario_id]
      );
      const nuevaCal = Number(uRows[0]?.calificacion_efectiva ?? uRows[0]?.calificacion_promedio ?? 5);

      const solicitud = (await this.getSolicitudById(id))!;

      return {
        solicitud,
        nueva_calificacion: nuevaCal,
        mensaje_penalizacion: `Servicio cancelado. Recibiste una penalización de ${PUNTOS} puntos de reputación (efectiva: ${nuevaCal.toFixed(2)} ★).`,
      };
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  /**
   * Finaliza el servicio y acredita la billetera del técnico dentro de la MISMA
   * transacción: ingreso íntegro por el precio acordado. El flujo de la tesis es
   * inDrive (pago directo entre partes): NO hay comisión de plataforma (PROP-02).
   */
  async finalizarSolicitud(id: number): Promise<SolicitudServicioConDetalle> {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT ss.estado, ss.Tecnico_id, ss.precio_final_acordado, ss.Cliente_id
       FROM SolicitudServicio ss WHERE ss.id = ?`,
      [id]
    );
    if (rows.length === 0) {
      throw { statusCode: 404, message: 'Solicitud de servicio no encontrada.' };
    }
    const sol = rows[0];
    if (sol.estado !== 'EN_PROGRESO') {
      throw { statusCode: 400, message: `No se puede finalizar un servicio en estado ${sol.estado}.` };
    }

    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      await connection.query(
        `UPDATE SolicitudServicio
         SET estado = 'COMPLETADO', fecha_completada = NOW(),
             duracion_real_min = TIMESTAMPDIFF(MINUTE, COALESCE(hora_inicio_trabajo, hora_en_camino, creado_en), NOW())
         WHERE id = ?`,
        [id]
      );

      if (sol.Tecnico_id && sol.precio_final_acordado) {
        const monto = Number(sol.precio_final_acordado);

        const [saldoRows] = await connection.query<RowDataPacket[]>(
          'SELECT saldo_billetera FROM Tecnico WHERE id = ? FOR UPDATE',
          [sol.Tecnico_id]
        );
        const saldoActual = Number(saldoRows[0]?.saldo_billetera || 0);
        const saldoFinal = Math.round((saldoActual + monto) * 100) / 100;

        await connection.query(
          `INSERT INTO MovimientoBilletera (Tecnico_id, SolicitudServicio_id, tipo_movimiento, monto, saldo_resultante, metodo_pago, estado, descripcion)
           VALUES (?, ?, 'INGRESO_SERVICIO', ?, ?, NULL, 'CONFIRMADO', ?)`,
          [sol.Tecnico_id, id, monto, saldoFinal, `Pago del servicio #${id}`]
        );
        await connection.query(
          `UPDATE Tecnico
           SET saldo_billetera = ?,
               ganancias_totales = ganancias_totales + ?,
               total_servicios_completados = total_servicios_completados + 1
           WHERE id = ?`,
          [saldoFinal, monto, sol.Tecnico_id]
        );
      }

      await connection.commit();
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }

    return (await this.getSolicitudById(id))!;
  }

  async getNearbyTechnicianUserIds(latitud: number, longitud: number, radiusKm: number = 15): Promise<number[]> {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT u.id AS usuario_id,
        (6371 * acos(LEAST(1,
          cos(radians(?)) * cos(radians(u.latitud)) *
          cos(radians(u.longitud) - radians(?)) +
          sin(radians(?)) * sin(radians(u.latitud))
        ))) AS distancia_km
       FROM Tecnico t
       JOIN Usuario u ON t.Usuario_id = u.id
       WHERE u.es_verificado = 1 AND u.estado = 1 AND u.estado_revision_admin = 'APROBADO'
         AND t.disponible = 1 AND t.tipo_vinculo = 'INDEPENDIENTE'
         AND u.latitud IS NOT NULL AND u.longitud IS NOT NULL
       HAVING distancia_km <= ?
       ORDER BY distancia_km ASC`,
      [latitud, longitud, latitud, radiusKm]
    );
    return rows.map(r => r.usuario_id);
  }

  async getUbicacionesByUsuarioId(usuario_id: number): Promise<Ubicacion[]> {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT ub.id, ub.Cliente_id AS cliente_id, ub.etiqueta, ub.direccion, ub.distrito,
              ub.referencia, ub.latitud, ub.longitud, ub.es_principal
       FROM Ubicaciones ub
       JOIN Cliente c ON ub.Cliente_id = c.id
       WHERE c.Usuario_id = ?
       ORDER BY ub.es_principal DESC, ub.id ASC`,
      [usuario_id]
    );
    return rows.map((r) => ({
      id: r.id,
      cliente_id: r.cliente_id,
      etiqueta: r.etiqueta,
      direccion: r.direccion,
      distrito: r.distrito ?? undefined,
      referencia: r.referencia ?? undefined,
      latitud: r.latitud != null ? Number(r.latitud) : undefined,
      longitud: r.longitud != null ? Number(r.longitud) : undefined,
      es_principal: r.es_principal === 1,
    }));
  }

  async createUbicacion(
    usuario_id: number,
    data: {
      etiqueta: string;
      direccion: string;
      distrito?: string;
      referencia?: string;
      latitud?: number;
      longitud?: number;
      es_principal?: boolean;
    }
  ): Promise<Ubicacion> {
    const [cRows] = await pool.query<RowDataPacket[]>(
      'SELECT id FROM Cliente WHERE Usuario_id = ?',
      [usuario_id]
    );
    if (!cRows.length) {
      throw new NotFoundError('No existe un perfil de cliente vinculado a este usuario.');
    }
    const clienteId = cRows[0].id;
    if (data.es_principal) {
      await pool.query('UPDATE Ubicaciones SET es_principal = 0 WHERE Cliente_id = ?', [clienteId]);
    }
    const [res] = await pool.query<ResultSetHeader>(
      `INSERT INTO Ubicaciones (Cliente_id, etiqueta, direccion, distrito, referencia, latitud, longitud, es_principal)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        clienteId,
        data.etiqueta,
        data.direccion,
        data.distrito ?? null,
        data.referencia ?? null,
        data.latitud ?? null,
        data.longitud ?? null,
        data.es_principal ? 1 : 0,
      ]
    );
    const ubicaciones = await this.getUbicacionesByUsuarioId(usuario_id);
    const creada = ubicaciones.find((u) => u.id === res.insertId);
    if (!creada) throw new NotFoundError('No se pudo recuperar la ubicación recién creada.');
    return creada;
  }
}
