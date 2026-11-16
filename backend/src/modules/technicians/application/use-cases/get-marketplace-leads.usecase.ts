import { ITechnicianRepository } from '../../domain/interfaces/technician-repository.interface';

export class GetMarketplaceLeadsUseCase {
  constructor(private technicianRepository: ITechnicianRepository) {}

  async execute(usuarioId: number): Promise<any[]> {
    return this.technicianRepository.getMarketplaceLeads(usuarioId);
  }
}
