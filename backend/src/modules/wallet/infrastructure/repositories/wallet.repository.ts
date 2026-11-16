import { RowDataPacket, ResultSetHeader } from 'mysql2';
import { pool } from '@shared/infrastructure/database';
import { env } from '@config/env';

export interface WalletResumen {
  tecnico_id: number;
  saldo_disponible: number;
  comision_pendiente: number;
  ganancias_totales: number;
  ingresos_historicos: number;
  total_retirado: number;
}

export interface MovimientoBilletera {
  id: number;
  tipo_movimiento: string;
  monto: number;
  saldo_resultante: number;
  metodo_pago?: string;
  estado: string;
  descripcion: string;
  solicitud_id?: number;
  pedido_id?: number;
  creado_en: Date;
}

export class WalletRepository {
  async getResumen(usuario_id: number): Promise<WalletResumen> {
    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT * FROM vw_wallet_resumen WHERE tecnico_id = (SELECT id FROM Tecnico WHERE Usuario_id = ?)',
      [usuario_id]
    );
    if (rows.length === 0) {
      throw { statusCode: 403, message: 'El usuario no tiene perfil de técnico registrado.' };
    }
    const r = rows[0];
    return {
      tecnico_id: r.tecnico_id,
      saldo_disponible: Number(r.saldo_disponible || 0),
      comision_pendiente: Number(r.comision_pendiente || 0),
      ganancias_totales: Number(r.ganancias_totales || 0),
      ingresos_historicos: Number(r.ingresos_historicos || 0),
      total_retirado: Number(r.total_retirado || 0),
    };
  }

  async getMovimientos(usuario_id: number, limite: number = 50): Promise<MovimientoBilletera[]> {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT m.* FROM MovimientoBilletera m
       JOIN Tecnico t ON m.Tecnico_id = t.id
       WHERE t.Usuario_id = ?
       ORDER BY m.creado_en DESC
       LIMIT ?`,
      [usuario_id, limite]
    );
    return rows.map(r => ({
      id: r.id,
      tipo_movimiento: r.tipo_movimiento,
      monto: Number(r.monto),
      saldo_resultante: Number(r.saldo_resultante),
      metodo_pago: r.metodo_pago ?? undefined,
      estado: r.estado,
      descripcion: r.descripcion,
      solicitud_id: r.SolicitudServicio_id ?? undefined,
      pedido_id: r.Pedido_id ?? undefined,
      creado_en: r.creado_en,
    }));
  }

  /**
   * Solicitud de retiro: mínimo configurable (S/ 50 por defecto).
   * El monto se retiene de inmediato (hold) en una transacción para evitar
   * doble gasto; el admin liquida (PAGADO) o rechaza con devolución.
   */
  async solicitarRetiro(
    usuario_id: number,
    data: { monto: number; metodo_retiro: string; cuenta_destino: string; titular_cuenta: string }
  ): Promise<{ id: number }> {
    const minimo = env.WITHDRAWAL_MIN_AMOUNT;
    if (data.monto < minimo) {
      throw { statusCode: 400, message: `El retiro mínimo es S/ ${minimo.toFixed(2)}.` };
    }

    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      const [tecRows] = await connection.query<RowDataPacket[]>(
        'SELECT id, saldo_billetera FROM Tecnico WHERE Usuario_id = ? FOR UPDATE',
        [usuario_id]
      );
      if (tecRows.length === 0) {
        throw { statusCode: 403, message: 'El usuario no tiene perfil de técnico registrado.' };
      }
      const tecnicoId = tecRows[0].id;
      const saldo = Number(tecnicoRowsSaldo(tecRows[0]));

      if (saldo < data.monto) {
        throw { statusCode: 400, message: `Saldo insuficiente. Disponible: S/ ${saldo.toFixed(2)}, solicitado: S/ ${data.monto.toFixed(2)}.` };
      }

      const [retiroResult] = await connection.query<ResultSetHeader>(
        `INSERT INTO SolicitudRetiro (Tecnico_id, monto, metodo_retiro, cuenta_destino, titular_cuenta, estado)
         VALUES (?, ?, ?, ?, ?, 'PENDIENTE')`,
        [tecnicoId, data.monto, data.metodo_retiro, data.cuenta_destino, data.titular_cuenta]
      );

      const saldoResultante = Math.round((saldo - data.monto) * 100) / 100;
      await connection.query(
        `INSERT INTO MovimientoBilletera (Tecnico_id, tipo_movimiento, monto, saldo_resultante, metodo_pago, estado, descripcion)
         VALUES (?, 'RETIRO_BANCARIO', ?, ?, ?, 'PENDIENTE', ?)`,
        [tecnicoId, -data.monto, saldoResultante, data.metodo_retiro, `Solicitud de retiro #${retiroResult.insertId} (en validación)`]
      );
      await connection.query('UPDATE Tecnico SET saldo_billetera = ? WHERE id = ?', [saldoResultante, tecnicoId]);

      await connection.commit();
      return { id: retiroResult.insertId };
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  async getRetirosTecnico(usuario_id: number): Promise<any[]> {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT sr.* FROM SolicitudRetiro sr
       JOIN Tecnico t ON sr.Tecnico_id = t.id
       WHERE t.Usuario_id = ?
       ORDER BY sr.creado_en DESC`,
      [usuario_id]
    );
    return rows;
  }

  async getRetirosAdmin(estado?: string): Promise<any[]> {
    let query = `
      SELECT sr.*, u.nombre_completo AS tecnico_nombre, u.correo AS tecnico_correo
      FROM SolicitudRetiro sr
      JOIN Tecnico t ON sr.Tecnico_id = t.id
      JOIN Usuario u ON t.Usuario_id = u.id
    `;
    const params: any[] = [];
    if (estado) {
      query += ' WHERE sr.estado = ?';
      params.push(estado);
    }
    query += ' ORDER BY FIELD(sr.estado, "PENDIENTE", "APROBADO", "RECHAZADO", "PAGADO"), sr.creado_en DESC';
    const [rows] = await pool.query<RowDataPacket[]>(query, params);
    return rows;
  }

  /** Liquidación admin: PAGADO confirma el débito; RECHAZADO devuelve el hold. */
  async procesarRetiro(
    retiro_id: number,
    admin_id: number,
    decision: 'APROBADO' | 'RECHAZADO' | 'PAGADO',
    motivo?: string
  ): Promise<any> {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      const [rows] = await connection.query<RowDataPacket[]>(
        'SELECT * FROM SolicitudRetiro WHERE id = ? FOR UPDATE',
        [retiro_id]
      );
      if (rows.length === 0) {
        throw { statusCode: 404, message: 'Solicitud de retiro no encontrada.' };
      }
      const retiro = rows[0];
      if (retiro.estado !== 'PENDIENTE') {
        throw { statusCode: 400, message: `Esta solicitud ya fue ${retiro.estado.toLowerCase()}.` };
      }

      const estadoFinal = decision === 'RECHAZADO' ? 'RECHAZADO' : 'PAGADO';
      await connection.query(
        `UPDATE SolicitudRetiro
         SET estado = ?, motivo_rechazo = ?, revisado_por_admin_id = ?, procesado_en = NOW()
         WHERE id = ?`,
        [estadoFinal, decision === 'RECHAZADO' ? (motivo || null) : null, admin_id, retiro_id]
      );

      const [movRows] = await connection.query<RowDataPacket[]>(
        `SELECT id FROM MovimientoBilletera
         WHERE Tecnico_id = ? AND tipo_movimiento = 'RETIRO_BANCARIO' AND descripcion LIKE ?
         ORDER BY creado_en DESC LIMIT 1`,
        [retiro.Tecnico_id, `%retiro #${retiro_id}%`]
      );

      if (decision === 'RECHAZADO') {
        // Devolución del hold
        const [tecRows] = await connection.query<RowDataPacket[]>(
          'SELECT saldo_billetera FROM Tecnico WHERE id = ? FOR UPDATE',
          [retiro.Tecnico_id]
        );
        const saldo = Number(tecRows[0]?.saldo_billetera || 0);
        const saldoDevuelto = Math.round((saldo + Number(retiro.monto)) * 100) / 100;

        if (movRows.length > 0) {
          await connection.query("UPDATE MovimientoBilletera SET estado = 'RECHAZADO' WHERE id = ?", [movRows[0].id]);
        }
        await connection.query(
          `INSERT INTO MovimientoBilletera (Tecnico_id, tipo_movimiento, monto, saldo_resultante, metodo_pago, estado, descripcion)
           VALUES (?, 'AJUSTE_ADMIN', ?, ?, NULL, 'CONFIRMADO', ?)`,
          [retiro.Tecnico_id, Number(retiro.monto), saldoDevuelto, `Devolución del retiro #${retiro_id}: ${motivo || 'rechazado'}`]
        );
        await connection.query('UPDATE Tecnico SET saldo_billetera = ? WHERE id = ?', [saldoDevuelto, retiro.Tecnico_id]);
      } else if (movRows.length > 0) {
        await connection.query("UPDATE MovimientoBilletera SET estado = 'CONFIRMADO' WHERE id = ?", [movRows[0].id]);
      }

      await connection.commit();

      const [updated] = await pool.query<RowDataPacket[]>('SELECT * FROM SolicitudRetiro WHERE id = ?', [retiro_id]);
      return updated[0];
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }
}

function tecnicoRowsSaldo(row: any): number {
  return Number(row.saldo_billetera || 0);
}
