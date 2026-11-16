import { ITechnicianRepository } from '../../domain/interfaces/technician-repository.interface';
import { OfertaTecnico } from '../../domain/entities/technician.entity';
import { BadRequestError } from '@shared/domain/errors/http.error';

export class GetOffersUseCase {
  constructor(private technicianRepository: ITechnicianRepository) {}

  async execute(solicitudId: number): Promise<OfertaTecnico[]> {
    if (!solicitudId || Number.isNaN(solicitudId)) {
      throw new BadRequestError('ID de solicitud inválido.');
    }
    return this.technicianRepository.getOffers(solicitudId);
  }
}
