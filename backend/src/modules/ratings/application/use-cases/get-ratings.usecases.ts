import { IRatingRepository } from '../../domain/interfaces/rating-repository.interface';
import { Resena, ResenaEtiqueta } from '../../domain/entities/rating.entity';

export class GetTechnicianRatingsUseCase {
  constructor(private ratingRepository: IRatingRepository) {}

  async execute(tecnicoUsuarioId: number): Promise<Resena[]> {
    return this.ratingRepository.getResenasParaUsuario(tecnicoUsuarioId);
  }
}

export class GetSucursalRatingsUseCase {
  constructor(private ratingRepository: IRatingRepository) {}

  async execute(sucursalId: number): Promise<Resena[]> {
    return this.ratingRepository.getResenasDeSucursal(sucursalId);
  }
}

export class GetProductRatingsUseCase {
  constructor(private ratingRepository: IRatingRepository) {}

  async execute(productoId: number): Promise<Resena[]> {
    return this.ratingRepository.getResenasDeProducto(productoId);
  }
}

export class GetEtiquetasUseCase {
  constructor(private ratingRepository: IRatingRepository) {}

  async execute(): Promise<ResenaEtiqueta[]> {
    return this.ratingRepository.getEtiquetas();
  }
}
