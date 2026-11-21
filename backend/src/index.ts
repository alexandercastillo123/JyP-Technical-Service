import http from 'http';
import dotenv from 'dotenv';
import app from './app';
import { initSocket } from './config/socket';
import { connectDB, pool } from './shared/infrastructure/database';
import { crearNotificacion } from './shared/infrastructure/notification.service';

dotenv.config();

const PORT = Number(process.env.PORT) || 3000;

connectDB();

const server = http.createServer(app);
initSocket(server);

/**
 * Recordatorios previos a la cita (TES-12) — agendado real:
 * cada 5 minutos revisa solicitudes ASIGNADO con cita futura y envía:
 *  - recordatorio 24 h antes (cliente + técnico asignado, o sucursal si aún no hay técnico)
 *  - recordatorio 45 min antes (mismos destinatarios)
 * La hora de la cita sale de fecha_programada (fecha + inicio de franja combinados
 * al crear); si es NULL se reconstruye con fecha_solicitud + franja_horaria.
 */
function iniciarJobRecordatorios(): void {
  const INTERVALO_MS = 5 * 60 * 1000;

  const revisar = async () => {
    try {
      const [rows]: any = await pool.query(
        `SELECT ss.id, ss.titulo, ss.fecha_solicitud, ss.fecha_programada, ss.franja_horaria,
                ss.recordatorio_enviado, ss.recordatorio_24h_enviado,
                c.Usuario_id AS cliente_usuario_id,
                tu.id AS tecnico_usuario_id,
                su.id AS sucursal_usuario_id
         FROM SolicitudServicio ss
         JOIN Cliente c ON ss.Cliente_id = c.id
         LEFT JOIN Tecnico t ON ss.Tecnico_id = t.id
         LEFT JOIN Usuario tu ON t.Usuario_id = tu.id
         LEFT JOIN Sucursal s ON ss.Sucursal_id = s.id
         LEFT JOIN Usuario su ON s.Usuario_id = su.id
         WHERE ss.estado = 'ASIGNADO' AND ss.franja_horaria IS NOT NULL`
      );

      const ahora = new Date();
      for (const s of rows) {
        const cita = construirFechaCita(s.fecha_programada, s.fecha_solicitud, s.franja_horaria);
        if (!cita) continue;

        const diffMin = (cita.getTime() - ahora.getTime()) / 60000;
        const franjaTexto = s.franja_horaria || '';
        const destinatarios = [s.cliente_usuario_id, s.tecnico_usuario_id ?? s.sucursal_usuario_id]
          .filter((v): v is number => typeof v === 'number' && v > 0)
          .filter((v, idx, arr) => arr.indexOf(v) === idx);

        // Recordatorio 24 h antes (solo si la cita no es inminente: > 60 min)
        if (diffMin > 60 && diffMin <= 1440 && !s.recordatorio_24h_enviado) {
          for (const usuarioId of destinatarios) {
            await crearNotificacion({
              usuario_id: usuarioId,
              titulo: 'Recuerda tu cita de mañana',
              mensaje: `Tu servicio "${s.titulo}" está programado para mañana (${franjaTexto}).`,
              tipo: 'SISTEMA',
              referencia_tipo: 'SOLICITUD',
              referencia_id: s.id,
              url_accion: `/client/appointment/${s.id}`,
            });
          }
          await pool.query('UPDATE SolicitudServicio SET recordatorio_24h_enviado = 1 WHERE id = ?', [s.id]);
        }

        // Recordatorio 45 min antes
        if (diffMin > 0 && diffMin <= 45 && !s.recordatorio_enviado) {
          for (const usuarioId of destinatarios) {
            await crearNotificacion({
              usuario_id: usuarioId,
              titulo: 'Tu servicio es pronto',
              mensaje: `Faltan ${Math.round(diffMin)} minutos para tu cita "${s.titulo}" (${franjaTexto}).`,
              tipo: 'SISTEMA',
              referencia_tipo: 'SOLICITUD',
              referencia_id: s.id,
              url_accion: `/client/appointment/${s.id}`,
            });
          }
          await pool.query('UPDATE SolicitudServicio SET recordatorio_enviado = 1 WHERE id = ?', [s.id]);
        }
      }
    } catch (err) {
      console.warn('[Recordatorios] Error en job:', err);
    }
  };

  setTimeout(revisar, 30_000); // primera pasada 30s después de iniciar
  setInterval(revisar, INTERVALO_MS);
}

/** Hora exacta de la cita: fecha_programada (ya combinada al crear) o fallback fecha + inicio de franja. */
function construirFechaCita(fechaProgramada: Date | string | null, fechaSolicitud: Date | string, franjaHoraria: string | null): Date | null {
  if (fechaProgramada) return new Date(fechaProgramada);

  const inicioFranja = (franjaHoraria || '').split('-')[0]?.trim();
  if (!inicioFranja) return null;
  const match = inicioFranja.match(/(\d{1,2}):(\d{2})\s*(AM|PM)/i);
  if (!match) return null;

  let horas = Number(match[1]);
  const minutos = Number(match[2]);
  const ampm = match[3].toUpperCase();
  if (ampm === 'PM' && horas !== 12) horas += 12;
  if (ampm === 'AM' && horas === 12) horas = 0;

  const cita = new Date(fechaSolicitud);
  cita.setHours(horas, minutos, 0, 0);
  return cita;
}

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on http://0.0.0.0:${PORT}`);
  console.log(`Swagger docs available at http://0.0.0.0:${PORT}/api-docs`);
  console.log(`Socket.IO listening on port ${PORT}`);
  iniciarJobRecordatorios();
});
