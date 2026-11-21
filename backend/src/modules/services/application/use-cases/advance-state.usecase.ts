import { RowDataPacket } from 'mysql2';
import { pool } from '@shared/infrastructure/database';
import { IServiceRepository } from '../../domain/interfaces/service-repository.interface';
import { AdvanceStateDto } from '../dtos/service.dto';
import { SolicitudServicioConDetalle, EstadoSolicitud } from '../../domain/entities/service-request.entity';
import { notifyServiceStatusUpdate, notifyServiceCancelled } from '@config/socket';
import { crearNotificacion } from '@shared/infrastructure/notification.service';
import { BadRequestError, ForbiddenError } from '@shared/domain/errors/http.error';

const TIPOS_NOTIFICACION: Partial<Record<EstadoSolicitud, any>> = {
  EN_CAMINO: 'SERVICIO_EN_CAMINO',
  EN_PUNTO: 'SERVICIO_EN_PUNTO',
  EN_PROGRESO: 'SERVICIO_EN_PROGRESO',
  COMPLETADO: 'SERVICIO_FINALIZADO',
};

export class AdvanceStateUseCase {
  constructor(private serviceRepository: IServiceRepository) {}

  async execute(
    usuario: { id: number; rol: string },
    solicitudId: number,
    dto: AdvanceStateDto
  ): Promise<SolicitudServicioConDetalle> {
    const solicitud = await this.serviceRepository.getSolicitudById(solicitudId);
    if (!solicitud) {
      throw { statusCode: 404, message: 'Solicitud de servicio no encontrada.' };
    }

    // ---- Permisos por transición -------------------------------------------
    const esCliente = usuario.rol === 'cliente' && solicitud.cliente?.id === usuario.id;
    const esTecnicoAsignado = usuario.rol === 'tecnico' && solicitud.tecnico?.id === usuario.id;
    // Seguridad (PROP-02): la sucursal debe ser la DUEÑA de la solicitud,
    // no cualquiera con rol sucursal.
    let esSucursalDuena = false;
    if (usuario.rol === 'sucursal' && solicitud.sucursal_id) {
      const [sucRows] = await pool.query<RowDataPacket[]>(
        'SELECT Usuario_id FROM Sucursal WHERE id = ?',
        [solicitud.sucursal_id]
      );
      esSucursalDuena = sucRows.length > 0 && sucRows[0].Usuario_id === usuario.id;
    }
    const esAdmin = usuario.rol === 'admin';

    const estado = dto.nuevo_estado;

    if (estado === 'CANCELADO') {
      // Cancela el cliente dueño, el técnico asignado o la sucursal receptora
      if (!esCliente && !esTecnicoAsignado && !esSucursalDuena && !esAdmin) {
        throw new ForbiddenError('Solo el cliente, el técnico asignado, la sucursal receptora o un admin pueden cancelar este servicio.');
      }
      const motivo = (dto.motivo || '').trim();
      if (motivo.length < 10) {
        throw new BadRequestError('El motivo de cancelación debe tener al menos 10 caracteres.');
      }
      if (dto.confirmacion_penalizacion === false) {
        throw new BadRequestError('Debes aceptar la penalización para cancelar.');
      }
      const result = await this.serviceRepository.cancelSolicitud(
        solicitudId, usuario.id, motivo, dto.motivo_cancelacion_codigo
      );

      notifyServiceStatusUpdate(solicitudId, {
        solicitud_id: solicitudId,
        nuevo_estado: 'CANCELADO',
        cancelado_por_usuario_id: usuario.id,
        timestamp: new Date().toISOString(),
      });
      // El marketplace (técnicos y sucursales) debe quitar la solicitud de su
      // radar en tiempo real, aunque no participen del chat.
      notifyServiceCancelled(solicitudId, {
        solicitud_id: solicitudId,
        motivo,
        cancelado_por_usuario_id: usuario.id,
        timestamp: new Date().toISOString(),
      });

      const contraparte = esCliente
        ? solicitud.tecnico?.id
        : solicitud.cliente?.id;
      if (contraparte) {
        await crearNotificacion({
          usuario_id: contraparte,
          titulo: 'Servicio cancelado',
          mensaje: `El servicio "${solicitud.titulo}" fue cancelado. Motivo: ${motivo}`,
          tipo: 'SISTEMA',
          referencia_tipo: 'SOLICITUD',
          referencia_id: solicitudId,
        });
      }

      return {
        ...(result.solicitud as SolicitudServicioConDetalle),
        mensaje_penalizacion: result.mensaje_penalizacion,
      } as SolicitudServicioConDetalle;
    }

    if (estado === 'ANULADO') {
      if (!esAdmin) throw new ForbiddenError('Solo un admin puede anular solicitudes.');
    } else if (['EN_CAMINO', 'EN_PUNTO', 'EN_DIAGNOSTICO'].includes(estado)) {
      if (!esTecnicoAsignado && !esSucursalDuena && !esAdmin) {
        throw new ForbiddenError('Solo el técnico asignado o la sucursal receptora pueden actualizar el avance del servicio.');
      }
    } else if (estado === 'EN_PROGRESO') {
      // D-01: ya no se exige doble confirmación. El técnico asignado, la
      // sucursal dueña o un admin avanzan directamente a "Reparando".
      if (!esTecnicoAsignado && !esSucursalDuena && !esAdmin) {
        throw new ForbiddenError('Solo el técnico asignado, la sucursal dueña o un admin pueden avanzar a EN_PROGRESO.');
      }
    } else if (estado === 'COMPLETADO') {
      if (!esTecnicoAsignado && !esSucursalDuena && !esAdmin) {
        throw new ForbiddenError('Solo el técnico asignado o la sucursal receptora pueden marcar el servicio como completado.');
      }
      // El completado acredita billetera en transacción
      return this.serviceRepository.finalizarSolicitud(solicitudId);
    }

    const actualizada = await this.serviceRepository.advanceEstado(solicitudId, estado, {
      confirmado_por: dto.confirmado_por,
      motivo_cancelacion_codigo: dto.motivo_cancelacion_codigo,
    });

    // ---- Notificaciones de tiempo real --------------------------------------
    notifyServiceStatusUpdate(solicitudId, {
      solicitud_id: solicitudId,
      nuevo_estado: estado,
      cliente_usuario_id: solicitud.cliente?.id,
      timestamp: new Date().toISOString(),
    });

    const tipoNotif = TIPOS_NOTIFICACION[estado];
    if (tipoNotif && solicitud.cliente?.id) {
      const mensajes: Record<string, string> = {
        EN_CAMINO: `El técnico va en camino a tu domicilio para "${solicitud.titulo}".`,
        EN_PUNTO: `El técnico llegó al punto de encuentro. Tienes ${actualizada.tiempo_espera_minutos ?? 10} minutos de cortesía.`,
        EN_PROGRESO: `El servicio "${solicitud.titulo}" está en ejecución.`,
        COMPLETADO: `¡Servicio "${solicitud.titulo}" completado! Ya puedes calificar al técnico.`,
      };
      await crearNotificacion({
        usuario_id: solicitud.cliente.id,
        titulo: `Servicio ${estado.replace(/_/g, ' ').toLowerCase()}`,
        mensaje: mensajes[estado] || `Actualización del servicio: ${estado}`,
        tipo: tipoNotif,
        referencia_tipo: 'SOLICITUD',
        referencia_id: solicitudId,
        url_accion: `/client/appointment/${solicitudId}`,
      });
    }

    return actualizada;
  }
}
