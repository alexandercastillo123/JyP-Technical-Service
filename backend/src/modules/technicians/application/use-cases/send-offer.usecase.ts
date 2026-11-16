import { RowDataPacket } from 'mysql2';
import { pool } from '@shared/infrastructure/database';
import { ITechnicianRepository } from '../../domain/interfaces/technician-repository.interface';
import { SendOfferDto } from '../dtos/technician.dto';
import { OfertaTecnico } from '../../domain/entities/technician.entity';
import { notifyClientNewOffer } from '@config/socket';
import { crearNotificacion } from '@shared/infrastructure/notification.service';
import { ForbiddenError } from '@shared/domain/errors/http.error';

export class SendOfferUseCase {
  constructor(private technicianRepository: ITechnicianRepository) {}

  async execute(usuario: { id: number; rol: string }, dto: SendOfferDto): Promise<OfertaTecnico> {
    let oferta: OfertaTecnico;

    if (usuario.rol === 'sucursal') {
      // TES-13: la sucursal también puede ofertar (ofertado_por_tipo = SUCURSAL)
      const sucursalId = await this.technicianRepository.getSucursalIdByUserId(usuario.id);
      oferta = await this.technicianRepository.sendOffer({
        ofertado_por_tipo: 'SUCURSAL',
        sucursal_id: sucursalId,
        solicitud_servicio_id: dto.solicitud_servicio_id,
        descripcion_oferta: dto.descripcion_oferta,
        precio_oferta: dto.precio_oferta,
        es_contrapropuesta: dto.es_contrapropuesta ?? false,
        tiempo_estimado_llegada: dto.tiempo_estimado_llegada,
      });
    } else if (usuario.rol === 'tecnico') {
      const vinculo = await this.technicianRepository.getTecnicoVinculo(usuario.id);
      // TES-16: técnico interno de tienda bloqueado del marketplace
      if (vinculo.tipo_vinculo === 'EMPLEADO_SUCURSAL') {
        throw new ForbiddenError(
          'Las cuentas internas de tienda solo atienden trabajos asignados por su sucursal y no pueden ofertar en el marketplace.'
        );
      }
      oferta = await this.technicianRepository.sendOffer({
        ofertado_por_tipo: 'TECNICO_INDEPENDIENTE',
        tecnico_id: vinculo.tecnico_id,
        solicitud_servicio_id: dto.solicitud_servicio_id,
        descripcion_oferta: dto.descripcion_oferta,
        precio_oferta: dto.precio_oferta,
        es_contrapropuesta: dto.es_contrapropuesta ?? false,
        tiempo_estimado_llegada: dto.tiempo_estimado_llegada,
      });
    } else {
      throw new ForbiddenError('Solo técnicos o sucursales pueden enviar ofertas.');
    }

    // Notificar al cliente dueño de la solicitud
    const [solRows] = await pool.query<RowDataPacket[]>(
      `SELECT ss.titulo, u.id AS cliente_usuario_id
       FROM SolicitudServicio ss
       JOIN Cliente c ON ss.Cliente_id = c.id
       JOIN Usuario u ON c.Usuario_id = u.id
       WHERE ss.id = ?`,
      [dto.solicitud_servicio_id]
    );
    const clienteUsuarioId = solRows[0]?.cliente_usuario_id;
    const titulo = solRows[0]?.titulo || 'tu solicitud';

    if (clienteUsuarioId) {
      const oferente = oferta.tecnico?.nombre_completo || oferta.sucursal?.nombre || 'Un técnico';
      const payload = {
        solicitud_id: dto.solicitud_servicio_id,
        oferta_id: oferta.id,
        ofertado_por_tipo: oferta.ofertado_por_tipo,
        tecnico: oferta.tecnico,
        sucursal: oferta.sucursal,
        precio_oferta: oferta.precio_oferta,
        descripcion_oferta: oferta.descripcion_oferta,
        es_contrapropuesta: oferta.es_contrapropuesta,
        tiempo_estimado_llegada: oferta.tiempo_estimado_llegada,
        creado_en: oferta.creado_en,
      };

      notifyClientNewOffer(clienteUsuarioId, payload);
      await crearNotificacion({
        usuario_id: clienteUsuarioId,
        titulo: oferta.es_contrapropuesta ? 'Nueva contrapropuesta' : 'Nueva oferta recibida',
        mensaje: `${oferente} postuló con S/ ${oferta.precio_oferta.toFixed(2)} a "${titulo}".`,
        tipo: 'SERVICIO_NUEVA_OFERTA',
        referencia_tipo: 'SOLICITUD',
        referencia_id: dto.solicitud_servicio_id,
        url_accion: `/client/searching-technician/${dto.solicitud_servicio_id}`,
      });
    }

    return oferta;
  }
}
