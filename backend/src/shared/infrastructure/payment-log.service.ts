import { pool } from '@shared/infrastructure/database';
import { isDev } from '@config/env';

export type PaymentLogStatus = 'success' | 'failed' | 'rejected' | 'refunded' | 'pending';

export interface PaymentLogInput {
  pedidoId?: number | null;
  numeroPedido?: string | null;
  metodoPago: string;
  culqiChargeId?: string | null;
  montoSoles: number;
  status: PaymentLogStatus;
  errorMensaje?: string | null;
  raw?: any;
}

/**
 * Auditoría de respuestas de Culqi (equivalente a la tabla `payment_logs` del
 * proyecto de referencia). Es best-effort: un fallo al registrar NUNCA debe
 * alterar el resultado del checkout ni del webhook.
 */
export const PaymentLogService = {
  async registrar(input: PaymentLogInput): Promise<void> {
    try {
      await pool.query(
        `INSERT INTO payment_logs
           (Pedido_id, numero_pedido, payment_method, culqi_charge_id, amount, currency,
            status, error_message, raw_response)
         VALUES (?, ?, ?, ?, ?, 'PEN', ?, ?, ?)`,
        [
          input.pedidoId ?? null,
          input.numeroPedido ?? null,
          input.metodoPago,
          input.culqiChargeId ?? null,
          input.montoSoles,
          input.status,
          input.errorMensaje ?? null,
          input.raw ? JSON.stringify(input.raw) : null,
        ]
      );
    } catch (error) {
      if (isDev) console.error('[Culqi:audit] no se pudo registrar payment_log:', error);
    }
  },
};
