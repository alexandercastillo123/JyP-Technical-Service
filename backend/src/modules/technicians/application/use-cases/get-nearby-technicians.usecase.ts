import { ITechnicianRepository } from '../../domain/interfaces/technician-repository.interface';
import { TecnicoConDetalle } from '../../domain/entities/technician.entity';

export class GetNearbyTechniciansUseCase {
  constructor(private technicianRepository: ITechnicianRepository) {}

  async execute(latitud: number, longitud: number, categoria_id?: number): Promise<TecnicoConDetalle[]> {
    return this.technicianRepository.getNearbyTechnicians(latitud, longitud, categoria_id);
  }
}
