import { RowDataPacket, OkPacket } from 'mysql2';
import { pool } from '@shared/infrastructure/database';
import {
  IAdminRepository,
  CreateJypBranchDTO,
} from '../../domain/interfaces/admin-repository.interface';
import {
  AdminTechnicianSummary,
  AdminBranchSummary,
  AdminCancellationRecord,
  AdminMetrics,
} from '../../domain/entities/admin.entity';

export class AdminRepository implements IAdminRepository {
  async getTechnicians(status?: 'PENDIENTE' | 'APROBADO' | 'RECHAZADO'): Promise<AdminTechnicianSummary[]> {
    let query = `
      SELECT 
        t.id AS tecnico_id,
        u.id AS usuario_id,
        u.nombre_completo,
        u.correo,
        u.telefono,
        u.documento_entidad,
        u.foto_di_frontal_url,
        u.foto_di_dorsal_url,
        t.tipo_vinculo,
        t.nivel_prestigio_academico,
        t.explicacion_experiencia,
        u.es_verificado,
        u.estado_revision_admin,
        u.calificacion_promedio,
        u.total_calificaciones,
        u.total_cancelaciones,
        t.saldo_billetera,
        t.comision_pendiente,
        s.nombre AS nombre_sucursal_adscrita,
        (SELECT COUNT(*) FROM CertificadoTecnico c WHERE c.Tecnico_id = t.id AND c.estado_revision = 'APROBADO') AS total_certificados_aprobados,
        (SELECT COUNT(*) FROM CertificadoTecnico c WHERE c.Tecnico_id = t.id AND c.estado_revision = 'PENDIENTE') AS certificados_por_revisar
      FROM Tecnico t
      INNER JOIN Usuario u ON t.Usuario_id = u.id
      LEFT JOIN Sucursal s ON t.Sucursal_id = s.id
    `;

    const params: any[] = [];
    if (status) {
      query += ' WHERE u.estado_revision_admin = ?';
      params.push(status);
    }
    query += ' ORDER BY FIELD(t.nivel_prestigio_academico, "ALTO_PRESTIGIO", "OTRO_INSTITUTO", "EMPIRICO_SIN_CERTIFICADO"), t.id DESC';

    const [rows] = await pool.query<RowDataPacket[]>(query, params);

    return rows.map((r) => ({
      tecnico_id: r.tecnico_id,
      usuario_id: r.usuario_id,
      nombre_completo: r.nombre_completo,
      correo: r.correo,
      telefono: r.telefono,
      documento_entidad: r.documento_entidad,
      foto_di_frontal_url: r.foto_di_frontal_url,
      foto_di_dorsal_url: r.foto_di_dorsal_url,
      tipo_vinculo: r.tipo_vinculo,
      nivel_prestigio_academico: r.nivel_prestigio_academico,
      explicacion_experiencia: r.explicacion_experiencia,
      es_verificado: Boolean(r.es_verificado),
      estado_revision_admin: r.estado_revision_admin,
      calificacion_promedio: Number(r.calificacion_promedio || 5.0),
      total_calificaciones: Number(r.total_calificaciones || 0),
      total_cancelaciones: Number(r.total_cancelaciones || 0),
      saldo_billetera: Number(r.saldo_billetera || 0),
      comision_pendiente: Number(r.comision_pendiente || 0),
      nombre_sucursal_adscrita: r.nombre_sucursal_adscrita,
      total_certificados_aprobados: Number(r.total_certificados_aprobados || 0),
      certificados_por_revisar: Number(r.certificados_por_revisar || 0),
    }));
  }

  async getTechnicianDetail(technicianId: number): Promise<AdminTechnicianSummary | null> {
    const list = await this.getTechnicians();
    const tech = list.find((t) => t.tecnico_id === technicianId);
    if (!tech) return null;

    // Obtener certificados
    const [certRows] = await pool.query<RowDataPacket[]>(
      `SELECT id, titulo, institucion, nivel_prestigio, documento_url, estado_revision, motivo_rechazo 
       FROM CertificadoTecnico WHERE Tecnico_id = ?`,
      [technicianId]
    );

    tech.certificados = certRows.map((c) => ({
      id: c.id,
      titulo: c.titulo,
      institucion: c.institucion,
      nivel_prestigio: c.nivel_prestigio,
      documento_url: c.documento_url,
      estado_revision: c.estado_revision,
      motivo_rechazo: c.motivo_rechazo,
    }));

    return tech;
  }

  async verifyTechnician(
    technicianId: number,
    adminId: number,
    decision: 'APROBADO' | 'RECHAZADO',
    _motivo?: string
  ): Promise<boolean> {
    const [techRows] = await pool.query<RowDataPacket[]>(
      'SELECT Usuario_id FROM Tecnico WHERE id = ?',
      [technicianId]
    );
    if (techRows.length === 0) return false;

    const usuarioId = techRows[0].Usuario_id;
    await pool.query(
      `UPDATE Usuario 
       SET estado_revision_admin = ?, es_verificado = ?
       WHERE id = ?`,
      [decision, decision === 'APROBADO' ? 1 : 0, usuarioId]
    );

    // Si se aprueba o rechaza el técnico, actualizamos también certificados pendientes
    if (decision === 'APROBADO') {
      await pool.query(
        `UPDATE CertificadoTecnico 
         SET estado_revision = 'APROBADO', revisado_por_admin_id = ? 
         WHERE Tecnico_id = ? AND estado_revision = 'PENDIENTE'`,
        [adminId, technicianId]
      );
    }

    return true;
  }

  async verifyCertificate(
    certificateId: number,
    adminId: number,
    decision: 'APROBADO' | 'RECHAZADO',
    motivo?: string
  ): Promise<boolean> {
    const [result] = await pool.query<OkPacket>(
      `UPDATE CertificadoTecnico 
       SET estado_revision = ?, revisado_por_admin_id = ?, motivo_rechazo = ? 
       WHERE id = ?`,
      [decision, adminId, motivo || null, certificateId]
    );
    return result.affectedRows > 0;
  }

  async getBranches(status?: 'PENDIENTE' | 'APROBADO' | 'RECHAZADO'): Promise<AdminBranchSummary[]> {
    let query = `
      SELECT 
        id, nombre, tipo_sucursal, ruc, direccion, distrito, telefono,
        horario_atencion, latitud, longitud, calificacion, foto_fachada_url,
        licencia_funcionamiento_url, estado_aprobacion, motivo_rechazo,
        esta_abierta, creado_en
      FROM Sucursal
    `;
    const params: any[] = [];
    if (status) {
      query += ' WHERE estado_aprobacion = ?';
      params.push(status);
    }
    query += ' ORDER BY id DESC';

    const [rows] = await pool.query<RowDataPacket[]>(query, params);
    return rows.map((r) => ({
      id: r.id,
      nombre: r.nombre,
      tipo_sucursal: r.tipo_sucursal,
      ruc: r.ruc,
      direccion: r.direccion,
      distrito: r.distrito,
      telefono: r.telefono,
      horario_atencion: r.horario_atencion,
      latitud: Number(r.latitud),
      longitud: Number(r.longitud),
      calificacion: Number(r.calificacion || 5.0),
      foto_fachada_url: r.foto_fachada_url,
      licencia_funcionamiento_url: r.licencia_funcionamiento_url,
      estado_aprobacion: r.estado_aprobacion,
      motivo_rechazo: r.motivo_rechazo,
      esta_abierta: Boolean(r.esta_abierta),
      creado_en: r.creado_en,
    }));
  }

  async createJypBranch(data: CreateJypBranchDTO, adminId: number): Promise<AdminBranchSummary> {
    const [result] = await pool.query<OkPacket>(
      `INSERT INTO Sucursal 
       (nombre, tipo_sucursal, direccion, distrito, telefono, horario_atencion, latitud, longitud, 
        imagen_url, foto_fachada_url, estado_aprobacion, revisado_por_admin_id, acepta_culqi_online, 
        acepta_contraentrega, acepta_recojo_tienda, esta_abierta)
       VALUES (?, 'PROPIA_JYP', ?, ?, ?, ?, ?, ?, ?, ?, 'APROBADO', ?, 1, 1, 1, 1)`,
      [
        data.nombre,
        data.direccion,
        data.distrito,
        data.telefono,
        data.horario_atencion || 'Lun - Sáb: 8:00 AM - 7:00 PM',
        data.latitud,
        data.longitud,
        data.imagen_url || null,
        data.foto_fachada_url || null,
        adminId,
      ]
    );

    return {
      id: result.insertId,
      nombre: data.nombre,
      tipo_sucursal: 'PROPIA_JYP',
      direccion: data.direccion,
      distrito: data.distrito,
      telefono: data.telefono,
      horario_atencion: data.horario_atencion || 'Lun - Sáb: 8:00 AM - 7:00 PM',
      latitud: data.latitud,
      longitud: data.longitud,
      calificacion: 5.0,
      foto_fachada_url: data.foto_fachada_url,
      estado_aprobacion: 'APROBADO',
      esta_abierta: true,
      creado_en: new Date(),
    };
  }

  async approveBranch(
    branchId: number,
    adminId: number,
    decision: 'APROBADO' | 'RECHAZADO',
    motivo?: string
  ): Promise<boolean> {
    const [result] = await pool.query<OkPacket>(
      `UPDATE Sucursal 
       SET estado_aprobacion = ?, revisado_por_admin_id = ?, motivo_rechazo = ? 
       WHERE id = ?`,
      [decision, adminId, motivo || null, branchId]
    );
    return result.affectedRows > 0;
  }

  async getCancellationAudit(): Promise<AdminCancellationRecord[]> {
    const query = `
      SELECT 
        s.id AS solicitud_id,
        c.nombre AS categoria,
        u_cli.nombre_completo AS cliente_nombre,
        u_tec.nombre_completo AS tecnico_nombre,
        s.motivo_cancelacion,
        CASE 
          WHEN s.cancelado_por_usuario_id = u_cli.id THEN 'CLIENTE'
          WHEN s.cancelado_por_usuario_id = u_tec.id THEN 'TECNICO'
          ELSE 'SISTEMA'
        END AS cancelado_por_rol,
        s.creado_en AS fecha_cancelacion,
        0.20 AS penalizacion_estrellas
      FROM SolicitudServicio s
      INNER JOIN Categoria c ON s.Categoria_id = c.id
      INNER JOIN Cliente cli ON s.Cliente_id = cli.id
      INNER JOIN Usuario u_cli ON cli.Usuario_id = u_cli.id
      LEFT JOIN Tecnico tec ON s.Tecnico_id = tec.id
      LEFT JOIN Usuario u_tec ON tec.Usuario_id = u_tec.id
      WHERE s.estado = 'CANCELADO'
      ORDER BY s.id DESC
      LIMIT 100
    `;
    const [rows] = await pool.query<RowDataPacket[]>(query);
    return rows.map((r) => ({
      solicitud_id: r.solicitud_id,
      categoria: r.categoria,
      cliente_nombre: r.cliente_nombre,
      tecnico_nombre: r.tecnico_nombre || 'Sin técnico asignado',
      motivo_cancelacion: r.motivo_cancelacion || 'Cancelado sin motivo detallado',
      cancelado_por_rol: r.cancelado_por_rol,
      fecha_cancelacion: r.fecha_cancelacion,
      penalizacion_estrellas: Number(r.penalizacion_estrellas),
    }));
  }

  async getDashboardMetrics(): Promise<AdminMetrics> {
    // 1. Conteos generales
    const [userRows] = await pool.query<RowDataPacket[]>('SELECT COUNT(*) as total FROM Usuario');
    const [techRows] = await pool.query<RowDataPacket[]>('SELECT COUNT(*) as total FROM Tecnico');
    const [pendingTechRows] = await pool.query<RowDataPacket[]>(
      "SELECT COUNT(*) as total FROM Usuario WHERE rol = 'tecnico' AND estado_revision_admin = 'PENDIENTE'"
    );
    const [branchRows] = await pool.query<RowDataPacket[]>('SELECT COUNT(*) as total FROM Sucursal');
    const [serviceStats] = await pool.query<RowDataPacket[]>(`
      SELECT 
        COUNT(*) as total_solicitudes,
        SUM(CASE WHEN estado = 'COMPLETADO' THEN 1 ELSE 0 END) as completados,
        SUM(CASE WHEN estado = 'CANCELADO' THEN 1 ELSE 0 END) as cancelados,
        SUM(CASE WHEN estado = 'COMPLETADO' THEN precio_final_acordado ELSE 0 END) as ingreso_bruto
      FROM SolicitudServicio
    `);

    // 2. Comisión real acumulada por la plataforma (movimientos de billetera)
    const [commissionRows] = await pool.query<RowDataPacket[]>(`
      SELECT COALESCE(SUM(ABS(monto)), 0) AS comision_total
      FROM MovimientoBilletera
      WHERE tipo_movimiento = 'COMISION_PLATAFORMA'
    `);

    // 3. Desglose por categoría
    const [categoryRows] = await pool.query<RowDataPacket[]>(`
      SELECT 
        c.nombre AS categoria,
        COUNT(s.id) AS total_solicitudes,
        SUM(CASE WHEN s.estado = 'COMPLETADO' THEN 1 ELSE 0 END) AS completados,
        SUM(CASE WHEN s.estado = 'CANCELADO' THEN 1 ELSE 0 END) AS cancelados,
        ROUND(AVG(COALESCE(s.precio_final_acordado, s.precio_estimado_sistema)), 2) AS precio_promedio
      FROM Categoria c
      LEFT JOIN SolicitudServicio s ON c.id = s.Categoria_id
      GROUP BY c.id, c.nombre
      ORDER BY total_solicitudes DESC
    `);

    const totalSol = Number(serviceStats[0]?.total_solicitudes || 0);
    const compSol = Number(serviceStats[0]?.completados || 0);

    return {
      total_usuarios: Number(userRows[0]?.total || 0),
      total_tecnicos: Number(techRows[0]?.total || 0),
      total_tecnicos_pendientes: Number(pendingTechRows[0]?.total || 0),
      total_sucursales: Number(branchRows[0]?.total || 0),
      total_solicitudes: totalSol,
      solicitudes_completadas: compSol,
      solicitudes_canceladas: Number(serviceStats[0]?.cancelados || 0),
      tasa_completadas_porcentaje: totalSol > 0 ? Math.round((compSol / totalSol) * 100) : 0,
      ingreso_bruto_servicios: Number(serviceStats[0]?.ingreso_bruto || 0),
      comision_plataforma: Number(commissionRows[0]?.comision_total || 0),
      categorias_mas_demandadas: categoryRows.map((c) => ({
        categoria: c.categoria,
        total_solicitudes: Number(c.total_solicitudes || 0),
        completados: Number(c.completados || 0),
        cancelados: Number(c.cancelados || 0),
        precio_promedio: Number(c.precio_promedio || 0),
      })),
    };
  }

  async getCategories(): Promise<Array<{ id: number; nombre: string; descripcion?: string; precio_base: number; icono?: string; estado: boolean }>> {
    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT id, nombre, descripcion, precio_base, icono, estado FROM Categoria ORDER BY id ASC'
    );
    return rows.map((r) => ({
      id: r.id,
      nombre: r.nombre,
      descripcion: r.descripcion,
      precio_base: Number(r.precio_base || 50),
      icono: r.icono,
      estado: Boolean(r.estado),
    }));
  }

  async createCategory(data: { nombre: string; descripcion?: string; precio_base: number; icono?: string }): Promise<any> {
    const [res] = await pool.query<OkPacket>(
      'INSERT INTO Categoria (nombre, descripcion, precio_base, icono, estado) VALUES (?, ?, ?, ?, 1)',
      [data.nombre, data.descripcion || null, data.precio_base || 50, data.icono || 'build']
    );
    return {
      id: res.insertId,
      ...data,
      estado: true,
    };
  }

  async updateCategory(
    id: number,
    data: { nombre?: string; descripcion?: string; precio_base?: number; icono?: string; estado?: boolean }
  ): Promise<boolean> {
    const fields: string[] = [];
    const values: any[] = [];

    if (data.nombre !== undefined) {
      fields.push('nombre = ?');
      values.push(data.nombre);
    }
    if (data.descripcion !== undefined) {
      fields.push('descripcion = ?');
      values.push(data.descripcion);
    }
    if (data.precio_base !== undefined) {
      fields.push('precio_base = ?');
      values.push(data.precio_base);
    }
    if (data.icono !== undefined) {
      fields.push('icono = ?');
      values.push(data.icono);
    }
    if (data.estado !== undefined) {
      fields.push('estado = ?');
      values.push(data.estado ? 1 : 0);
    }

    if (fields.length === 0) return true;

    values.push(id);
    const [res] = await pool.query<OkPacket>(
      `UPDATE Categoria SET ${fields.join(', ')} WHERE id = ?`,
      values
    );
    return res.affectedRows > 0;
  }

  // ---------------------------------------------------------------------------
  // Business Intelligence — consume las vistas analíticas del esquema
  // ---------------------------------------------------------------------------

  async getBiTechnicians(): Promise<any[]> {
    const [rows] = await pool.query<RowDataPacket[]>('SELECT * FROM vw_admin_resumen_tecnicos');
    return rows;
  }

  async getBiServices(): Promise<any[]> {
    const [rows] = await pool.query<RowDataPacket[]>('SELECT * FROM vw_admin_metricas_servicios');
    return rows;
  }

  async getBiDemandByDistrict(): Promise<any[]> {
    const [rows] = await pool.query<RowDataPacket[]>('SELECT * FROM vw_admin_demanda_distrito');
    return rows;
  }

  async getBiCulqiSales(): Promise<any> {
    const [rows] = await pool.query<RowDataPacket[]>(`
      SELECT
        COUNT(*) AS total_pedidos,
        COALESCE(SUM(CASE WHEN metodo_pago IN ('CULQI_ONLINE', 'CULQI_QR') THEN total ELSE 0 END), 0) AS ventas_culqi,
        COALESCE(SUM(CASE WHEN metodo_pago IN ('CONTRAENTREGA_EFECTIVO', 'CONTRAENTREGA_POS') THEN total ELSE 0 END), 0) AS ventas_contraentrega,
        COALESCE(SUM(total), 0) AS ventas_totales
      FROM Pedido
      WHERE estado NOT IN ('CANCELADO')
    `);
    return rows[0];
  }

  // ---------------------------------------------------------------------------
  // Catálogo maestro de especialidades
  // ---------------------------------------------------------------------------

  async getEspecialidades(categoria_id?: number): Promise<any[]> {
    let query = `SELECT e.*, c.nombre AS categoria_nombre
                 FROM Especialidad e JOIN Categoria c ON e.Categoria_id = c.id`;
    const params: any[] = [];
    if (categoria_id) {
      query += ' WHERE e.Categoria_id = ?';
      params.push(categoria_id);
    }
    query += ' ORDER BY e.Categoria_id, e.id';
    const [rows] = await pool.query<RowDataPacket[]>(query, params);
    return rows;
  }

  async createEspecialidad(data: {
    categoria_id: number;
    nombre: string;
    descripcion?: string;
    precio_referencial_mercado?: number;
    tiempo_estimado_minutos?: number;
  }): Promise<any> {
    const [res] = await pool.query<OkPacket>(
      `INSERT INTO Especialidad (Categoria_id, nombre, descripcion, precio_referencial_mercado, tiempo_estimado_minutos, estado)
       VALUES (?, ?, ?, ?, ?, 1)`,
      [
        data.categoria_id,
        data.nombre,
        data.descripcion || null,
        data.precio_referencial_mercado || 60,
        data.tiempo_estimado_minutos || 60,
      ]
    );
    return { id: res.insertId, ...data, estado: true };
  }

  async updateEspecialidad(
    id: number,
    data: {
      nombre?: string;
      descripcion?: string;
      precio_referencial_mercado?: number;
      tiempo_estimado_minutos?: number;
      estado?: boolean;
    }
  ): Promise<boolean> {
    const fields: string[] = [];
    const values: any[] = [];
    if (data.nombre !== undefined) { fields.push('nombre = ?'); values.push(data.nombre); }
    if (data.descripcion !== undefined) { fields.push('descripcion = ?'); values.push(data.descripcion); }
    if (data.precio_referencial_mercado !== undefined) { fields.push('precio_referencial_mercado = ?'); values.push(data.precio_referencial_mercado); }
    if (data.tiempo_estimado_minutos !== undefined) { fields.push('tiempo_estimado_minutos = ?'); values.push(data.tiempo_estimado_minutos); }
    if (data.estado !== undefined) { fields.push('estado = ?'); values.push(data.estado ? 1 : 0); }

    if (fields.length === 0) return true;
    values.push(id);
    const [res] = await pool.query<OkPacket>(
      `UPDATE Especialidad SET ${fields.join(', ')} WHERE id = ?`,
      values
    );
    return res.affectedRows > 0;
  }
}
