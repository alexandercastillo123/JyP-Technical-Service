import crypto from 'crypto';
import { env, isDev } from '@config/env';

const CULQI_API = 'https://api.culqi.com/v2';

export interface CulqiChargeResult {
  charge_id: string;
  status: string;
  amount_soles: number;
  qr_data?: string;
  simulated: boolean;
  raw?: any;
}

/** Header donde Culqi envía la firma del webhook: HMAC-SHA256 del body crudo. */
export const CULQI_SIGNATURE_HEADER = 'x-culqi-signature';

function authHeaders(idempotencyKey?: string) {
  return {
    Authorization: `Bearer ${env.CULQI_SECRET_KEY}`,
    'Content-Type': 'application/json',
    // Culqi deduplica reintentos con esta cabecera; el número de pedido es
    // estable entre reintentos del checkout.
    ...(idempotencyKey ? { 'X-Idempotency-Key': idempotencyKey } : {}),
  };
}

/** Extrae el mensaje más legible de una respuesta de error de Culqi. */
function mensajeCulqi(data: any, fallback: string): string {
  return data?.user_message || data?.merchant_message || data?.outcome?.message || fallback;
}

/**
 * Pasarela Culqi server-to-server.
 * - Sin CULQI_SECRET_KEY configurada opera en modo simulado (desarrollo/demo).
 * - Los montos se envían en CÉNTIMOS (Culqi no acepta decimales).
 */
export const CulqiService = {
  estaConfigurado(): boolean {
    return Boolean(env.CULQI_SECRET_KEY);
  },

  async crearCargo(input: {
    montoSoles: number;
    email: string;
    token?: string;
    descripcion: string;
    pedidoRef: string;
    idempotencyKey?: string;
  }): Promise<CulqiChargeResult> {
    const amount = Math.round(input.montoSoles * 100); // céntimos

    if (env.CULQI_SECRET_KEY && !input.token) {
      throw { statusCode: 400, message: 'Se requiere el token de tarjeta generado por Culqi.' };
    }

    if (!env.CULQI_SECRET_KEY) {
      if (isDev) console.log(`[Culqi:simulado] cargo S/ ${input.montoSoles} (${amount} céntimos) para ${input.email}`);
      return {
        charge_id: `chr_sim_${Date.now()}_${Math.random().toString(36).substring(7)}`,
        status: 'successful',
        amount_soles: input.montoSoles,
        simulated: true,
      };
    }

    const response = await fetch(`${CULQI_API}/charges`, {
      method: 'POST',
      headers: authHeaders(input.idempotencyKey || input.pedidoRef),
      body: JSON.stringify({
        amount,
        currency_code: 'PEN',
        email: input.email,
        source_id: input.token,
        description: input.descripcion,
        metadata: { pedido: input.pedidoRef },
      }),
    });

    const data: any = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw {
        statusCode: 402,
        message: `Pago rechazado: ${mensajeCulqi(data, 'Culqi rechazó el cargo')}`,
        culqi: data,
      };
    }

    // Un HTTP 200 NO significa venta aprobada: Culqi puede devolver outcome
    // 'rechazada'. Verificamos ambos campos antes de marcar el pedido pagado.
    if (data?.object !== 'charge' || data?.outcome?.type !== 'venta_exitosa') {
      throw {
        statusCode: 402,
        message: `Pago rechazado: ${mensajeCulqi(data, 'Culqi no aprobó la venta')}`,
        culqi: data,
      };
    }

    return {
      charge_id: data.id,
      status: data.outcome.type,
      amount_soles: input.montoSoles,
      simulated: false,
      raw: data,
    };
  },

  async crearCargoQr(input: {
    montoSoles: number;
    email: string;
    descripcion: string;
    pedidoRef: string;
    idempotencyKey?: string;
  }): Promise<CulqiChargeResult> {
    const amount = Math.round(input.montoSoles * 100);

    if (!env.CULQI_SECRET_KEY) {
      const qrPayload = JSON.stringify({
        tipo: 'CULQI_QR_SIMULADO',
        pedido: input.pedidoRef,
        monto: input.montoSoles,
        moneda: 'PEN',
      });
      if (isDev) console.log(`[Culqi:simulado] QR de S/ ${input.montoSoles} para ${input.email}`);
      return {
        charge_id: `chr_qr_sim_${Date.now()}_${Math.random().toString(36).substring(7)}`,
        status: 'pending',
        amount_soles: input.montoSoles,
        qr_data: qrPayload,
        simulated: true,
      };
    }

    // Orden de pago QR (Culqi Orders) — el escaneo confirma el cargo en la app del cliente
    const response = await fetch(`${CULQI_API}/orders`, {
      method: 'POST',
      headers: authHeaders(input.idempotencyKey || input.pedidoRef),
      body: JSON.stringify({
        amount,
        currency_code: 'PEN',
        description: input.descripcion,
        order_number: input.pedidoRef,
        client_details: { email: input.email },
        qr_payment: true,
        expiration_time: 600,
      }),
    });

    const data: any = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw {
        statusCode: 402,
        message: `QR rechazado: ${mensajeCulqi(data, 'Culqi rechazó la orden QR')}`,
        culqi: data,
      };
    }

    return {
      charge_id: data.id,
      status: 'pending',
      amount_soles: input.montoSoles,
      qr_data: data.qr || data.qr_data || JSON.stringify({ order_id: data.id, amount }),
      simulated: false,
      raw: data,
    };
  },

  /**
   * Reembolso de un cargo (compensación cuando la transacción de BD falla
   * después de un cargo exitoso). En modo simulado solo registra la intención.
   */
  async reembolsarCargo(chargeId: string, montoSoles: number, motivo: string): Promise<void> {
    if (!env.CULQI_SECRET_KEY || chargeId.startsWith('chr_sim_') || chargeId.startsWith('chr_qr_sim_')) {
      if (isDev) console.log(`[Culqi:simulado] reembolso de S/ ${montoSoles} (${chargeId}): ${motivo}`);
      return;
    }
    try {
      const response = await fetch(`${CULQI_API}/refunds`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          amount: Math.round(montoSoles * 100),
          charge_id: chargeId,
          reason: 'solicitud_comprador',
          metadata: { motivo },
        }),
      });
      if (!response.ok) {
        const data: any = await response.json().catch(() => ({}));
        if (isDev) console.error('[Culqi] reembolso rechazado:', data?.merchant_message || response.status);
      }
    } catch (e) {
      // El reembolso es compensación best-effort: no debe enmascarar el error original.
      if (isDev) console.error('[Culqi] error al reembolsar:', e);
    }
  },

  /**
   * Verifica la firma HMAC-SHA256 (hex) del body crudo contra CULQI_WEBHOOK_SECRET.
   * Sin secreto configurado solo se acepta en desarrollo (modo simulado).
   */
  verificarFirmaWebhook(rawBody: Buffer | string, signature: string | undefined): boolean {
    if (!env.CULQI_WEBHOOK_SECRET) {
      if (isDev) {
        console.warn('[Culqi:simulado] webhook sin firma (sin CULQI_WEBHOOK_SECRET) — solo válido en desarrollo.');
        return true;
      }
      return false;
    }
    if (!signature) return false;
    const esperada = crypto
      .createHmac('sha256', env.CULQI_WEBHOOK_SECRET)
      .update(rawBody)
      .digest('hex');
    const recibida = signature.trim();
    // Acepta tanto "hmac" plano como el formato "timestamp.hmac" de Culqi.
    const hmacRecibido = recibida.includes('.') ? recibida.split('.').pop()! : recibida;
    const a = Buffer.from(esperada, 'utf8');
    const b = Buffer.from(hmacRecibido, 'utf8');
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  },
};
