import { ITechnicianRepository } from '../../domain/interfaces/technician-repository.interface';

export class UpdateLocationUseCase {
  constructor(private technicianRepository: ITechnicianRepository) {}

  async execute(usuarioId: number, latitud: number, longitud: number): Promise<{ latitud: number; longitud: number }> {
    await this.technicianRepository.updateLocation(usuarioId, latitud, longitud);
    return { latitud, longitud };
  }
}
