import { IStoreRepository } from '../../domain/interfaces/store-repository.interface';
import { Pedido } from '../../domain/entities/order.entity';

export class GetBranchOrdersUseCase {
  constructor(private storeRepository: IStoreRepository) {}

  async execute(sucursalId: number): Promise<Pedido[]> {
    return this.storeRepository.getBranchOrders(sucursalId);
  }
}
