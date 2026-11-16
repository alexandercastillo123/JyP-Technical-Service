import { IStoreRepository } from '../../domain/interfaces/store-repository.interface';
import { Pedido, EstadoPedido } from '../../domain/entities/order.entity';

export class UpdateOrderStatusUseCase {
  constructor(private storeRepository: IStoreRepository) {}

  async execute(orderId: number, nuevoEstado: EstadoPedido): Promise<Pedido> {
    return this.storeRepository.updateOrderStatus(orderId, nuevoEstado);
  }
}
