import { IStoreRepository } from '../../domain/interfaces/store-repository.interface';
import { Sucursal } from '../../domain/entities/branch.entity';

export class GetBranchesUseCase {
  constructor(private storeRepository: IStoreRepository) {}

  async execute(): Promise<Sucursal[]> {
    return this.storeRepository.getBranches();
  }
}
