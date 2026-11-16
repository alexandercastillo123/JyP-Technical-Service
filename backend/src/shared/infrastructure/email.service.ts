import nodemailer from 'nodemailer';
import { env, isDev } from '@config/env';

const transporter = env.GMAIL_USER && env.GMAIL_APP_PASSWORD
  ? nodemailer.createTransport({
      service: 'gmail',
      auth: { user: env.GMAIL_USER, pass: env.GMAIL_APP_PASSWORD },
    })
  : null;

function brand(content: string): string {
  return `
    <div style="font-family:Arial,Helvetica,sans-serif;max-width:560px;margin:0 auto;border:1px solid #e5e7eb;border-radius:12px;overflow:hidden">
      <div style="background:#1e3a8a;color:#fff;padding:20px 24px">
        <h1 style="margin:0;font-size:20px">J&amp;P Technical Service</h1>
        <p style="margin:4px 0 0;font-size:12px;opacity:.85">Servicio técnico a domicilio y tienda</p>
      </div>
      <div style="padding:24px;color:#111827;font-size:14px;line-height:1.6">${content}</div>
      <div style="padding:12px 24px;background:#f9fafb;color:#6b7280;font-size:11px">
        © ${new Date().getFullYear()} J&amp;P Technical Service — Proyecto de tesis. No responder a este correo.
      </div>
    </div>`;
}

async function send(to: string, subject: string, html: string): Promise<void> {
  if (!transporter) {
    if (isDev) console.log(`[Email:dev] Para: ${to} | Asunto: ${subject}`);
    return;
  }
  try {
    await transporter.sendMail({ from: `"J&P Technical Service" <${env.GMAIL_USER}>`, to, subject, html });
  } catch (err) {
    console.error('[Email] Error al enviar correo:', err);
  }
}

export const EmailService = {
  async sendVerificationCode(correo: string, nombre: string, codigo: string): Promise<void> {
    await send(
      correo,
      `Tu código de verificación J&P: ${codigo}`,
      brand(`
        <p>Hola <strong>${nombre}</strong>,</p>
        <p>Tu código de verificación es:</p>
        <p style="text-align:center;margin:24px 0">
          <span style="font-size:32px;font-weight:bold;letter-spacing:8px;background:#f3f4f6;padding:12px 24px;border-radius:8px">${codigo}</span>
        </p>
        <p>Válido por <strong>15 minutos</strong>. Si no solicitaste este código, ignora este mensaje.</p>`)
    );
  },

  async sendPasswordResetCode(correo: string, nombre: string, codigo: string): Promise<void> {
    await send(
      correo,
      `Recuperación de contraseña J&P: ${codigo}`,
      brand(`
        <p>Hola <strong>${nombre}</strong>,</p>
        <p>Recibimos una solicitud para restablecer tu contraseña. Tu código es:</p>
        <p style="text-align:center;margin:24px 0">
          <span style="font-size:32px;font-weight:bold;letter-spacing:8px;background:#f3f4f6;padding:12px 24px;border-radius:8px">${codigo}</span>
        </p>
        <p>Válido por <strong>15 minutos</strong>. Si no fuiste tú, cambia tu contraseña de inmediato.</p>`)
    );
  },

  async sendApprovalNotification(
    correo: string,
    nombre: string,
    aprobado: boolean,
    motivo?: string
  ): Promise<void> {
    await send(
      correo,
      aprobado ? '✅ Tu perfil fue aprobado — J&P' : '❌ Tu perfil fue rechazado — J&P',
      brand(`
        <p>Hola <strong>${nombre}</strong>,</p>
        <p>${aprobado
          ? '¡Felicitaciones! Tu perfil fue <strong>aprobado</strong> por el equipo de J&P. Ya puedes usar la plataforma.'
          : `Lamentamos informarte que tu perfil fue <strong>rechazado</strong>.${motivo ? `<br/><strong>Motivo:</strong> ${motivo}` : ''}`}</p>`)
    );
  },

  async sendOrderConfirmation(
    correo: string,
    nombre: string,
    numeroPedido: string,
    total: number
  ): Promise<void> {
    await send(
      correo,
      `Confirmación de pedido ${numeroPedido} — J&P`,
      brand(`
        <p>Hola <strong>${nombre}</strong>,</p>
        <p>Tu pedido <strong>${numeroPedido}</strong> fue pagado exitosamente por un total de <strong>S/ ${total.toFixed(2)}</strong>.</p>
        <p>Recibirás actualizaciones del despacho en la app.</p>`)
    );
  },
};
