import { RowDataPacket } from 'mysql2';
import { pool } from '@shared/infrastructure/database';
import { ITechnicianRepository, AcceptOfferResult } from '../../domain/interfaces/technician-repository.interface';
import { notifyOfferAccepted, notifyServiceStatusUpdate, notifyBranchDirectRequest, notifyOfferNotSelected } from '@config/socket';
import { crearNotificacion } from '@shared/infrastructure/notification.service';
import { ForbiddenError, NotFoundError } from '@shared/domain/errors/http.error';
import { formatoCita } from '@shared/domain/utils/format-cita';

export class AcceptOfferUseCase {
  constructor(private technicianRepository: ITechnicianRepository) {}

  async execute(usuario: { id: number; rol: string }, ofertaId: number): Promise<AcceptOfferResult> {
    // Seguridad: solo el cliente dueño de la solicitud puede aceptar ofertas
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT u.id AS cliente_usuario_id
       FROM OfertasTecnico o
       JOIN SolicitudServicio ss ON o.SolicitudServicio_id = ss.id
       JOIN Cliente c ON ss.Cliente_id = c.id
       JOIN Usuario u ON c.Usuario_id = u.id
       WHERE o.id = ?`,
      [ofertaId]
    );
    if (rows.length === 0) {
      throw new NotFoundError('Oferta no encontrada.');
    }
    if (usuario.rol !== 'cliente' || rows[0].cliente_usuario_id !== usuario.id) {
      throw new ForbiddenError('Solo el cliente dueño de la solicitud puede aceptar la oferta.');
    }

    const result = await this.technicianRepository.acceptOffer(ofertaId);
    const citaTexto = formatoCita(result.fecha_programada, result.franja_horaria);

    // 1. Notificar al técnico/sucursal ganador
    if (result.tecnico_usuario_id) {
      notifyOfferAccepted(result.tecnico_usuario_id, {
        solicitud_id: result.solicitud_servicio_id,
        chat_sala_id: result.chat_sala_id,
        precio_final: result.precio_final,
        titulo: result.titulo,
        mensaje: `¡Tu propuesta fue aceptada! El chat se habilitó para coordinar la visita.${citaTexto}`,
        chat_habilitado: true,
        timestamp: new Date().toISOString(),
      });
      await crearNotificacion({
        usuario_id: result.tecnico_usuario_id,
        titulo: '¡Oferta aceptada!',
        mensaje: `El cliente aceptó tu propuesta de S/ ${result.precio_final.toFixed(2)} para "${result.titulo}".${citaTexto}`,
        tipo: 'SERVICIO_OFERTA_ACEPTADA',
        referencia_tipo: 'SOLICITUD',
        referencia_id: result.solicitud_servicio_id,
      });
    } else if (result.sucursal_id) {
      notifyBranchDirectRequest(result.sucursal_id, {
        solicitud_id: result.solicitud_servicio_id,
        chat_sala_id: result.chat_sala_id,
        precio_final: result.precio_final,
        titulo: result.titulo,
        chat_habilitado: true,
        timestamp: new Date().toISOString(),
      });
    }

    // 1b. Aviso SOLO informativo a quienes postularon y no fueron elegidos:
    // sus ofertas quedan RECHAZADAS como estado, sin penalización ni registros extra.
    for (const rechazado of result.ofertas_rechazadas ?? []) {
      const payload = {
        solicitud_id: result.solicitud_servicio_id,
        titulo: result.titulo,
        mensaje: `El cliente eligió otra propuesta para "${result.titulo}". Tu oferta quedó registrada sin penalización. Gracias por postular.`,
        timestamp: new Date().toISOString(),
      };
      notifyOfferNotSelected(
        { usuarioId: rechazado.tecnico_usuario_id, sucursalId: rechazado.sucursal_id },
        payload,
      );
      if (rechazado.tecnico_usuario_id) {
        await crearNotificacion({
          usuario_id: rechazado.tecnico_usuario_id,
          titulo: 'Propuesta no seleccionada',
          mensaje: payload.mensaje,
          tipo: 'SERVICIO_OFERTA_NO_SELECCIONADA',
          referencia_tipo: 'SOLICITUD',
          referencia_id: result.solicitud_servicio_id,
        });
      }
    }

    // 2. Actualizar estado en la sala del servicio
    notifyServiceStatusUpdate(result.solicitud_servicio_id, {
      solicitud_id: result.solicitud_servicio_id,
      nuevo_estado: 'ASIGNADO',
      cliente_usuario_id: result.cliente_usuario_id,
      chat_habilitado: true,
      timestamp: new Date().toISOString(),
    });

    return result;
  }
}
