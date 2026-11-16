import { IServiceRepository } from '../../domain/interfaces/service-repository.interface';
import { SolicitudServicioConDetalle } from '../../domain/entities/service-request.entity';
import { NotFoundError } from '@shared/domain/errors/http.error';

export class GetServiceByIdUseCase {
  constructor(private serviceRepository: IServiceRepository) {}

  async execute(id: number): Promise<SolicitudServicioConDetalle> {
    const solicitud = await this.serviceRepository.getSolicitudById(id);
    if (!solicitud) {
      throw new NotFoundError('Solicitud de servicio no encontrada.');
    }
    return solicitud;
  }
}
