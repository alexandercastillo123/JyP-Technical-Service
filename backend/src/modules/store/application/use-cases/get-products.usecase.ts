import { IStoreRepository } from '../../domain/interfaces/store-repository.interface';
import { Producto } from '../../domain/entities/product.entity';

export class GetProductsUseCase {
  constructor(private storeRepository: IStoreRepository) {}

  async execute(sucursalId?: number, categoria?: string): Promise<Producto[]> {
    return this.storeRepository.getProducts(sucursalId, categoria);
  }
}
