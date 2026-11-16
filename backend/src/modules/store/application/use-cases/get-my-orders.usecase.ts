import { IStoreRepository } from '../../domain/interfaces/store-repository.interface';
import { Pedido } from '../../domain/entities/order.entity';

export class GetMyOrdersUseCase {
  constructor(private storeRepository: IStoreRepository) {}

  async execute(compradorId: number): Promise<Pedido[]> {
    return this.storeRepository.getMyOrders(compradorId);
  }
}
