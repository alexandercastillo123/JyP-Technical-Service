import { ITechnicianRepository } from '../../domain/interfaces/technician-repository.interface';

export class ToggleAvailabilityUseCase {
  constructor(private technicianRepository: ITechnicianRepository) {}

  async execute(usuarioId: number, disponible: boolean): Promise<{ disponible: boolean }> {
    await this.technicianRepository.toggleAvailability(usuarioId, disponible);
    return { disponible };
  }
}
