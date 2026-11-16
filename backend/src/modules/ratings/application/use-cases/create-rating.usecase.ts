import { RowDataPacket } from 'mysql2';
import { pool } from '@shared/infrastructure/database';
import { IRatingRepository } from '../../domain/interfaces/rating-repository.interface';
import { CreateRatingDto } from '../dtos/rating.dto';
import { Resena } from '../../domain/entities/rating.entity';
import { BadRequestError, ForbiddenError } from '@shared/domain/errors/http.error';

export class CreateRatingUseCase {
  constructor(private ratingRepository: IRatingRepository) {}

  async execute(usuario: { id: number; rol: string }, dto: CreateRatingDto): Promise<Resena> {
    let paraUsuarioId = dto.para_usuario_id;

    if (dto.tipo_resena === 'SERVICIO') {
      // Solo con servicio COMPLETADO y siendo parte del servicio
      const [rows] = await pool.query<RowDataPacket[]>(
        `SELECT ss.estado, ss.Tecnico_id, ss.Sucursal_id,
                c.Usuario_id AS cliente_usuario_id,
                t.Usuario_id AS tecnico_usuario_id,
                s.Usuario_id AS sucursal_usuario_id
         FROM SolicitudServicio ss
         JOIN Cliente c ON ss.Cliente_id = c.id
         LEFT JOIN Tecnico t ON ss.Tecnico_id = t.id
         LEFT JOIN Sucursal s ON ss.Sucursal_id = s.id
         WHERE ss.id = ?`,
        [dto.solicitud_id]
      );
      if (rows.length === 0) {
        throw new BadRequestError('La solicitud de servicio no existe.');
      }
      const sol = rows[0];

      if (sol.estado !== 'COMPLETADO') {
        throw new BadRequestError('Solo puedes calificar servicios COMPLETADOS.');
      }

      const participantes = [sol.cliente_usuario_id, sol.tecnico_usuario_id, sol.sucursal_usuario_id].filter(Boolean);
      if (!participantes.includes(usuario.id)) {
        throw new ForbiddenError('Solo los participantes del servicio pueden calificarlo.');
      }

      // Dirección mutua: si no indicaron destino, se asigna la contraparte
      if (!paraUsuarioId) {
        const contraparte = participantes.find((p: number) => p !== usuario.id);
        if (!contraparte) {
          throw new BadRequestError('No hay contraparte para calificar en este servicio.');
        }
        paraUsuarioId = contraparte;
      }
      if (paraUsuarioId === usuario.id) {
        throw new BadRequestError('No puedes calificarte a ti mismo.');
      }
    }

    return this.ratingRepository.crearResena({
      tipo_resena: dto.tipo_resena,
      solicitud_id: dto.solicitud_id,
      sucursal_id: dto.sucursal_id,
      producto_id: dto.producto_id,
      de_usuario_id: usuario.id,
      para_usuario_id: paraUsuarioId,
      puntuacion: dto.calificacion,
      comentario: dto.comentario,
      etiqueta_ids: dto.etiqueta_ids,
    });
  }
}
