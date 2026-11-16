import { IStoreRepository, CheckoutParams } from '../../domain/interfaces/store-repository.interface';
import { Pedido } from '../../domain/entities/order.entity';

export class CheckoutOrderUseCase {
  constructor(private storeRepository: IStoreRepository) {}

  async execute(params: CheckoutParams): Promise<Pedido> {
    return this.storeRepository.checkout(params);
  }
}
