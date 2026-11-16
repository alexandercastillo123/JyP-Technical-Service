import { RowDataPacket, OkPacket, ResultSetHeader } from 'mysql2';
import { pool } from '@shared/infrastructure/database';
import {
  IAuthRepository,
  CreateClienteData,
  CreateTecnicoData,
  CreateSucursalData,
} from '../../domain/interfaces/auth-repository.interface';
import { Usuario, UsuarioConPerfil } from '../../domain/entities/user.entity';

const CODIGO_TTL_MINUTOS = 15;
const MAX_INTENTOS_CODIGO = 5;

function mapToUsuario(row: any): Usuario {
  return {
    id: row.id,
    correo: row.correo,
    clave: row.clave,
    rol: row.rol,
    nombre_completo: row.nombre_completo,
    f_nacimiento: row.f_nacimiento,
    telefono: row.telefono,
    direccion: row.direccion ?? undefined,
    distrito: row.distrito ?? undefined,
    tipo_di: row.tipo_di,
    documento_entidad: row.documento_entidad,
    foto_di_frontal_url: row.foto_di_frontal_url ?? undefined,
    foto_di_dorsal_url: row.foto_di_dorsal_url ?? undefined,
    avatar_url: row.avatar_url ?? undefined,
    modo_oscuro: Boolean(row.modo_oscuro),
    calificacion_promedio: Number(row.calificacion_promedio || 5.0),
    total_calificaciones: Number(row.total_calificaciones || 0),
    total_cancelaciones: Number(row.total_cancelaciones || 0),
    puntos_penalizacion: Number(row.puntos_penalizacion || 0),
    latitud: row.latitud ? Number(row.latitud) : undefined,
    longitud: row.longitud ? Number(row.longitud) : undefined,
    es_verificado: Boolean(row.es_verificado),
    estado_revision_admin: row.estado_revision_admin,
    motivo_rechazo_admin: row.motivo_rechazo_admin ?? undefined,
    creado_en: row.creado_en,
    estado: Boolean(row.estado),
  };
}

export class AuthRepository implements IAuthRepository {
  async findByEmail(correo: string): Promise<Usuario | null> {
    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT * FROM Usuario WHERE correo = ?',
      [correo]
    );
    return rows.length > 0 ? mapToUsuario(rows[0]) : null;
  }

  async findById(id: number): Promise<Usuario | null> {
    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT * FROM Usuario WHERE id = ?',
      [id]
    );
    return rows.length > 0 ? mapToUsuario(rows[0]) : null;
  }

  async createCliente(data: CreateClienteData): Promise<Usuario> {
    const [result] = await pool.query<ResultSetHeader>(
      `INSERT INTO Usuario (
        correo, clave, rol, nombre_completo, f_nacimiento, telefono,
        tipo_di, documento_entidad, foto_di_frontal_url, foto_di_dorsal_url,
        es_verificado, estado, estado_revision_admin
      ) VALUES (?, ?, 'cliente', ?, ?, ?, ?, ?, ?, ?, 0, 1, 'APROBADO')`,
      [
        data.correo, data.clave, data.nombre_completo, data.f_nacimiento, data.telefono,
        data.tipo_di, data.documento_entidad,
        data.foto_di_frontal_url ?? null, data.foto_di_dorsal_url ?? null,
      ]
    );

    const usuarioId = result.insertId;
    await pool.query('INSERT INTO Cliente (Usuario_id) VALUES (?)', [usuarioId]);

    return (await this.findById(usuarioId))!;
  }

  async createTecnico(data: CreateTecnicoData): Promise<Usuario> {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      const [result] = await connection.query<ResultSetHeader>(
        `INSERT INTO Usuario (
          correo, clave, rol, nombre_completo, f_nacimiento, telefono,
          tipo_di, documento_entidad, foto_di_frontal_url, foto_di_dorsal_url,
          es_verificado, estado, estado_revision_admin
        ) VALUES (?, ?, 'tecnico', ?, ?, ?, ?, ?, ?, ?, 0, 1, 'PENDIENTE')`,
        [
          data.correo, data.clave, data.nombre_completo, data.f_nacimiento, data.telefono,
          data.tipo_di, data.documento_entidad,
          data.foto_di_frontal_url ?? null, data.foto_di_dorsal_url ?? null,
        ]
      );

      const usuarioId = result.insertId;
      const [tecnicoResult] = await connection.query<ResultSetHeader>(
        `INSERT INTO Tecnico (Usuario_id, tipo_vinculo, nivel_prestigio_academico, explicacion_experiencia, disponible, radio_cobertura_km)
         VALUES (?, 'INDEPENDIENTE', ?, ?, 1, 15)`,
        [usuarioId, data.nivel_prestigio_academico, data.explicacion_experiencia ?? null]
      );
      const tecnicoId = tecnicoResult.insertId;

      for (const espId of data.especialidades || []) {
        const [tarifa] = await connection.query<ResultSetHeader>(
          `INSERT INTO TarifaTecnicoServicio
             (Tecnico_id, Especialidad_id, precio_base_tecnico, tiempo_estimado_minutos, anios_experiencia, activo)
           SELECT ?, e.id, e.precio_referencial_mercado, e.tiempo_estimado_minutos, 0, 1
           FROM Especialidad e
           WHERE e.id = ? AND e.estado = 1`,
          [tecnicoId, espId]
        );

        if (tarifa.affectedRows === 0) {
          throw { statusCode: 400, message: `La especialidad ${espId} no existe o está inactiva.` };
        }
      }

      if (data.certificado) {
        await connection.query(
          `INSERT INTO CertificadoTecnico
             (Tecnico_id, titulo, institucion, nivel_prestigio, documento_url, fecha_emision, estado_revision)
           VALUES (?, ?, ?, ?, ?, ?, 'PENDIENTE')`,
          [
            tecnicoId,
            data.certificado.titulo,
            data.certificado.institucion,
            data.certificado.nivel_prestigio,
            data.certificado.documento_url,
            data.certificado.fecha_emision ? new Date(data.certificado.fecha_emision) : null,
          ]
        );
      }

      await connection.commit();
      return (await this.findById(usuarioId))!;
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  async createSucursal(data: CreateSucursalData): Promise<Usuario> {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      const [result] = await connection.query<ResultSetHeader>(
        `INSERT INTO Usuario (
          correo, clave, rol, nombre_completo, f_nacimiento, telefono,
          tipo_di, documento_entidad, es_verificado, estado, estado_revision_admin
        ) VALUES (?, ?, 'sucursal', ?, ?, ?, ?, ?, 0, 1, 'PENDIENTE')`,
        [
          data.correo, data.clave, data.nombre_completo, data.f_nacimiento, data.telefono,
          data.tipo_di, data.documento_entidad,
        ]
      );

      const usuarioId = result.insertId;

      // Sucursal externa: queda PENDIENTE hasta aprobación del admin en Web
      await connection.query(
        `INSERT INTO Sucursal (
          Usuario_id, nombre, tipo_sucursal, ruc, direccion, distrito, telefono,
          latitud, longitud, foto_fachada_url, licencia_funcionamiento_url,
          estado_aprobacion, esta_abierta
        ) VALUES (?, ?, 'EXTERNA', ?, ?, ?, ?, ?, ?, ?, ?, 'PENDIENTE', 1)`,
        [
          usuarioId,
          data.nombre_sucursal,
          data.ruc,
          data.direccion,
          data.distrito,
          data.telefono,
          data.latitud,
          data.longitud,
          data.foto_fachada_url ?? null,
          data.licencia_funcionamiento_url ?? null,
        ]
      );

      await connection.commit();
      return (await this.findById(usuarioId))!;
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  async createVerificationCode(
    usuario_id: number,
    codigo: string,
    tipo: 'REGISTRO' | 'RECUPERAR_CLAVE' = 'REGISTRO'
  ): Promise<void> {
    // Invalida códigos previos del mismo tipo y crea uno nuevo con vigencia de 15 min
    await pool.query(
      'UPDATE CodigoValidacion SET es_valido = 0 WHERE Usuario_id = ? AND tipo = ?',
      [usuario_id, tipo]
    );
    const expiracion = new Date(Date.now() + CODIGO_TTL_MINUTOS * 60 * 1000);
    await pool.query(
      'INSERT INTO CodigoValidacion (Usuario_id, codigo, tipo, expiracion, es_valido) VALUES (?, ?, ?, ?, 1)',
      [usuario_id, codigo, tipo, expiracion]
    );
  }

  async verifyCode(
    correo: string,
    codigo: string,
    tipo: 'REGISTRO' | 'RECUPERAR_CLAVE'
  ): Promise<Usuario | null> {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT cv.id, cv.intentos, u.id AS usuario_id
       FROM CodigoValidacion cv
       JOIN Usuario u ON cv.Usuario_id = u.id
       WHERE u.correo = ? AND cv.codigo = ? AND cv.tipo = ?
         AND cv.es_valido = 1 AND cv.expiracion > NOW()
       ORDER BY cv.creado_en DESC
       LIMIT 1`,
      [correo, codigo, tipo]
    );

    if (rows.length === 0) {
      // Anti fuerza bruta: consume un intento del código vigente más reciente
      await pool.query(
        `UPDATE CodigoValidacion cv
         JOIN Usuario u ON cv.Usuario_id = u.id
         SET cv.intentos = cv.intentos + 1,
             cv.es_valido = IF(cv.intentos + 1 >= ?, 0, cv.es_valido)
         WHERE u.correo = ? AND cv.tipo = ? AND cv.es_valido = 1 AND cv.expiracion > NOW()`,
        [MAX_INTENTOS_CODIGO, correo, tipo]
      );
      return null;
    }

    // Código válido: se consume (un solo uso)
    await pool.query('UPDATE CodigoValidacion SET es_valido = 0 WHERE id = ?', [rows[0].id]);
    return this.findById(rows[0].usuario_id);
  }

  async updateVerifiedStatus(usuario_id: number): Promise<void> {
    await pool.query('UPDATE Usuario SET es_verificado = 1 WHERE id = ?', [usuario_id]);
  }

  async updatePassword(usuario_id: number, hashedClave: string): Promise<void> {
    await pool.query('UPDATE Usuario SET clave = ? WHERE id = ?', [hashedClave, usuario_id]);
  }

  async createPasswordResetCode(correo: string, codigo: string): Promise<void> {
    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT id FROM Usuario WHERE correo = ? AND estado = 1',
      [correo]
    );
    if (rows.length === 0) return;
    await this.createVerificationCode(rows[0].id, codigo, 'RECUPERAR_CLAVE');
  }

  async getProfile(id: number): Promise<UsuarioConPerfil | null> {
    const usuario = await this.findById(id);
    if (!usuario) return null;

    const [clienteRows] = await pool.query<RowDataPacket[]>(
      'SELECT id, Usuario_id FROM Cliente WHERE Usuario_id = ?',
      [id]
    );
    const [tecnicoRows] = await pool.query<RowDataPacket[]>(
      `SELECT id, Usuario_id, Sucursal_id, tipo_vinculo, nivel_prestigio_academico,
              explicacion_experiencia, disponible, radio_cobertura_km, saldo_billetera
       FROM Tecnico WHERE Usuario_id = ?`,
      [id]
    );

    const profile: UsuarioConPerfil = { ...usuario };
    delete (profile as any).clave;

    if (clienteRows.length > 0) {
      profile.cliente = { id: clienteRows[0].id, usuario_id: id };
    }

    // Sucursal gestionada por este usuario (rol sucursal)
    const [sucursalRows] = await pool.query<RowDataPacket[]>(
      'SELECT id, nombre FROM Sucursal WHERE Usuario_id = ?',
      [id]
    );
    if (sucursalRows.length > 0) {
      (profile as any).sucursal = {
        id: sucursalRows[0].id,
        nombre: sucursalRows[0].nombre,
      };
    }

    if (tecnicoRows.length > 0) {
      const t = tecnicoRows[0];
      profile.tecnico = {
        id: t.id,
        usuario_id: id,
        Sucursal_id: t.Sucursal_id ?? undefined,
        tipo_vinculo: t.tipo_vinculo,
        nivel_prestigio_academico: t.nivel_prestigio_academico,
        explicacion_experiencia: t.explicacion_experiencia ?? undefined,
        disponible: Boolean(t.disponible),
        radio_cobertura_km: t.radio_cobertura_km,
        saldo_billetera: Number(t.saldo_billetera || 0),
      };

      const [espRows] = await pool.query<RowDataPacket[]>(
        `SELECT e.id, e.nombre, e.Categoria_id,
                tts.anios_experiencia, tts.precio_base_tecnico
         FROM TarifaTecnicoServicio tts
         JOIN Especialidad e ON tts.Especialidad_id = e.id
         WHERE tts.Tecnico_id = ? AND tts.activo = 1
         ORDER BY e.nombre ASC`,
        [t.id]
      );
      profile.especialidades = espRows.map(r => ({
        id: r.id,
        nombre: r.nombre,
        categoria_id: r.Categoria_id,
        experiencia_anios: r.anios_experiencia,
        precio_base_tecnico: Number(r.precio_base_tecnico),
      }));
    }

    return profile;
  }

  async toggleDarkMode(usuario_id: number, modo_oscuro: boolean): Promise<boolean> {
    await pool.query('UPDATE Usuario SET modo_oscuro = ? WHERE id = ?', [modo_oscuro ? 1 : 0, usuario_id]);
    return modo_oscuro;
  }

  async updateUserLocation(usuario_id: number, latitud: number, longitud: number): Promise<void> {
    await pool.query('UPDATE Usuario SET latitud = ?, longitud = ? WHERE id = ?', [
      latitud, longitud, usuario_id,
    ]);
  }

  async updateProfile(
    usuario_id: number,
    data: { nombre_completo?: string; telefono?: string; avatar_url?: string; direccion?: string; distrito?: string }
  ): Promise<Usuario> {
    const updates: string[] = [];
    const values: any[] = [];

    for (const [column, value] of Object.entries(data)) {
      if (value !== undefined) {
        updates.push(`${column} = ?`);
        values.push(value);
      }
    }

    if (updates.length > 0) {
      values.push(usuario_id);
      await pool.query(`UPDATE Usuario SET ${updates.join(', ')} WHERE id = ?`, values);
    }

    return (await this.findById(usuario_id))!;
  }
}
