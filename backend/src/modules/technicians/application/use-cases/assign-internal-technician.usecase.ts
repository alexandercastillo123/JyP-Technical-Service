import { ITechnicianRepository, AssignOfferResult } from '../../domain/interfaces/technician-repository.interface';
import { notifyOfferAccepted, notifyServiceStatusUpdate } from '@config/socket';
import { crearNotificacion } from '@shared/infrastructure/notification.service';
import { ForbiddenError } from '@shared/domain/errors/http.error';
import { formatoCita } from '@shared/domain/utils/format-cita';

export class AssignInternalTechnicianUseCase {
  constructor(private technicianRepository: ITechnicianRepository) {}

  async execute(
    usuario: { id: number; rol: string },
    solicitudServicioId: number,
    tecnicoUsuarioId: number
  ): Promise<AssignOfferResult> {
    if (usuario.rol !== 'sucursal') {
      throw new ForbiddenError('Solo la sucursal receptora puede asignar técnicos internos.');
    }

    const result = await this.technicianRepository.assignInternalTechnician(
      usuario.id,
      solicitudServicioId,
      tecnicoUsuarioId
    );

    const citaTexto = formatoCita(result.fecha_programada, result.franja_horaria);

    // 1. Notificar al técnico asignado
    notifyOfferAccepted(result.tecnico_usuario_id, {
      solicitud_id: result.solicitud_servicio_id,
      chat_sala_id: result.chat_sala_id,
      precio_final: result.precio_final,
      titulo: result.titulo,
      mensaje: `Tu sucursal te asignó un servicio. El chat se habilitó para coordinar la visita.${citaTexto}`,
      chat_habilitado: true,
      timestamp: new Date().toISOString(),
    });
    await crearNotificacion({
      usuario_id: result.tecnico_usuario_id,
      titulo: 'Nuevo servicio asignado',
      mensaje: `Tu sucursal te asignó "${result.titulo}" por S/ ${result.precio_final.toFixed(2)}.${citaTexto}`,
      tipo: 'SERVICIO_OFERTA_ACEPTADA',
      referencia_tipo: 'SOLICITUD',
      referencia_id: result.solicitud_servicio_id,
    });

    // 2. Notificar al cliente
    await crearNotificacion({
      usuario_id: result.cliente_usuario_id,
      titulo: 'Técnico asignado',
      mensaje: `Tu sucursal asignó un técnico interno para "${result.titulo}". El chat ya está disponible.`,
      tipo: 'SERVICIO_OFERTA_ACEPTADA',
      referencia_tipo: 'SOLICITUD',
      referencia_id: result.solicitud_servicio_id,
    });

    // 3. Actualizar estado en la sala del servicio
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
