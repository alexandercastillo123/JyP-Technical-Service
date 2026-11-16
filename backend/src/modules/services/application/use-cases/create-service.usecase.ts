import { RowDataPacket } from 'mysql2';
import { pool } from '@shared/infrastructure/database';
import { IServiceRepository } from '../../domain/interfaces/service-repository.interface';
import { CreateServiceDto } from '../dtos/service.dto';
import { SolicitudServicioConDetalle } from '../../domain/entities/service-request.entity';
import { notifyNearbyTechnicians, notifyBranchDirectRequest } from '@config/socket';
import { crearNotificacion } from '@shared/infrastructure/notification.service';
import { formatoCita } from '@shared/domain/utils/format-cita';

export class CreateServiceUseCase {
  constructor(private serviceRepository: IServiceRepository) {}

  /** Combina la fecha programada con el inicio de la franja elegida (fallback: turno clásico). */
  private combinarFechaYHora(dto: CreateServiceDto): Date | undefined {
    if (!dto.fecha_programada) return undefined;
    const fecha = new Date(`${dto.fecha_programada}T00:00:00`);

    let horas = 9;
    let minutos = 0;
    const inicioFranja = dto.franja_horaria?.split('-')[0]?.trim();
    const match = inicioFranja?.match(/(\d{1,2}):(\d{2})\s*(AM|PM)/i);
    if (match) {
      horas = Number(match[1]);
      minutos = Number(match[2]);
      const ampm = match[3].toUpperCase();
      if (ampm === 'PM' && horas !== 12) horas += 12;
      if (ampm === 'AM' && horas === 12) horas = 0;
    } else {
      const porTurno: Record<string, number> = { TEMPRANO: 9, TARDE: 14, NOCHE: 18 };
      horas = porTurno[dto.turno_hora_solicitud] ?? 9;
    }

    fecha.setHours(horas, minutos, 0, 0);
    return fecha;
  }

  async execute(clienteUsuarioId: number, dto: CreateServiceDto): Promise<SolicitudServicioConDetalle> {
    // Resolver el Cliente_id a partir del usuario autenticado
    const [cRows] = await pool.query<RowDataPacket[]>(
      'SELECT id, Usuario_id FROM Cliente WHERE Usuario_id = ?',
      [clienteUsuarioId]
    );
    if (cRows.length === 0) {
      throw { statusCode: 403, message: 'El usuario no tiene perfil de cliente. Inicia sesión como cliente.' };
    }
    const clienteId = cRows[0].id;

    // Presupuesto dentro del margen del cotizador (rechazo 400 controlado en repository.createSolicitud)
    const estimacion = await this.serviceRepository.estimatePrice({
      categoria_id: dto.categoria_id,
      especialidad_id: dto.especialidad_id,
      prioridad: dto.prioridad,
      latitud: dto.latitud,
      longitud: dto.longitud,
    });
    const presupuesto = dto.presupuesto_cliente ?? estimacion.precio_estimado;

    const tipoSolicitud = dto.sucursal_id ? 'DIRECTA_SUCURSAL' : 'MARKETPLACE_ABIERTO';

    // Agendado real: combinar fecha elegida con el inicio de la franja horaria.
    // Sin franja, el turno clásico define la hora (TEMPRANO=09:00, TARDE=14:00, NOCHE=18:00).
    const fechaProgramada = this.combinarFechaYHora(dto);

    const solicitud = await this.serviceRepository.createSolicitud({
      cliente_id: clienteId,
      categoria_id: dto.categoria_id,
      especialidad_id: dto.especialidad_id,
      tipo_solicitud: tipoSolicitud,
      sucursal_id: dto.sucursal_id ?? null,
      ubicacion_id: dto.ubicacion_id ?? null,
      titulo: dto.titulo || `Soporte Técnico - ${estimacion.categoria_nombre}`,
      descripcion: dto.descripcion,
      dispositivo_tipo: dto.dispositivo_tipo,
      dispositivo_marca_modelo: dto.dispositivo_marca_modelo,
      prioridad: dto.prioridad,
      latitud: dto.latitud,
      longitud: dto.longitud,
      direccion_texto: dto.direccion_texto,
      distrito: dto.distrito,
      modalidad: dto.modalidad,
      franja_horaria: dto.franja_horaria,
      fecha_programada: fechaProgramada,
      notas_tecnicas: dto.notas_tecnicas,
      presupuesto_inicial_cliente: presupuesto,
      fecha_solicitud: new Date(dto.fecha_solicitud),
      turno_hora_solicitud: dto.turno_hora_solicitud,
      imagenes: dto.imagenes,
    });

    // Notificaciones en tiempo real
    const citaTexto = formatoCita(solicitud.fecha_programada, solicitud.franja_horaria);

    // Confirmación inmediata al cliente con la fecha/hora de su cita
    await crearNotificacion({
      usuario_id: clienteUsuarioId,
      titulo: 'Solicitud creada',
      mensaje: `Tu solicitud "${solicitud.titulo}" fue publicada.${citaTexto}`,
      tipo: 'SISTEMA',
      referencia_tipo: 'SOLICITUD',
      referencia_id: solicitud.id,
      url_accion: `/client/appointment/${solicitud.id}`,
    });

    const payload = {
      solicitud_id: solicitud.id,
      titulo: solicitud.titulo,
      descripcion: solicitud.descripcion,
      categoria_id: solicitud.categoria_id,
      categoria_nombre: estimacion.categoria_nombre,
      prioridad: solicitud.prioridad,
      presupuesto_inicial_cliente: solicitud.presupuesto_inicial_cliente,
      precio_minimo_permitido: solicitud.precio_minimo_permitido,
      precio_maximo_permitido: solicitud.precio_maximo_permitido,
      distrito: solicitud.distrito,
      latitud: solicitud.latitud,
      longitud: solicitud.longitud,
      tipo_solicitud: solicitud.tipo_solicitud,
      creado_en: solicitud.creado_en,
    };

    if (tipoSolicitud === 'DIRECTA_SUCURSAL' && dto.sucursal_id) {
      // TES-11: solo la sucursal receptora recibe la solicitud, sin broadcast a técnicos
      notifyBranchDirectRequest(dto.sucursal_id, payload);
      const [sucRows] = await pool.query<RowDataPacket[]>(
        'SELECT Usuario_id, nombre FROM Sucursal WHERE id = ?',
        [dto.sucursal_id]
      );
      if (sucRows.length > 0 && sucRows[0].Usuario_id) {
        await crearNotificacion({
          usuario_id: sucRows[0].Usuario_id,
          titulo: 'Nueva solicitud directa',
          mensaje: `Te llegó una solicitud directa: "${solicitud.titulo}" por S/ ${presupuesto.toFixed(2)}.${citaTexto}`,
          tipo: 'SISTEMA',
          referencia_tipo: 'SOLICITUD',
          referencia_id: solicitud.id,
          url_accion: `/branch/request/${solicitud.id}`,
        });
      }
    } else if (dto.latitud && dto.longitud) {
      // Radar Haversine: notificar solo a técnicos independientes cercanos y aprobados
      try {
        const nearbyUserIds = await this.serviceRepository.getNearbyTechnicianUserIds(
          dto.latitud, dto.longitud, 15
        );
        notifyNearbyTechnicians(nearbyUserIds, payload);
      } catch (err) {
        console.warn('[Socket.IO] Error al notificar a técnicos cercanos:', err);
      }
    }

    return solicitud;
  }
}
