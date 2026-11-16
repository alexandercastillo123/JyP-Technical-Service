import { IServiceRepository } from '../../domain/interfaces/service-repository.interface';
import { Ubicacion } from '../../domain/entities/service-request.entity';

export type NuevaUbicacionParams = {
  etiqueta: string;
  direccion: string;
  distrito?: string;
  referencia?: string;
  latitud?: number;
  longitud?: number;
  es_principal?: boolean;
};

/** Lugares guardados del cliente autenticado (direcciones frecuentes). */
export class GetMyUbicacionesUseCase {
  constructor(private readonly repo: IServiceRepository) {}

  execute(usuario_id: number): Promise<Ubicacion[]> {
    return this.repo.getUbicacionesByUsuarioId(usuario_id);
  }
}

/** Registra un nuevo lugar guardado para el cliente autenticado. */
export class CreateUbicacionUseCase {
  constructor(private readonly repo: IServiceRepository) {}

  execute(usuario_id: number, data: NuevaUbicacionParams): Promise<Ubicacion> {
    return this.repo.createUbicacion(usuario_id, data);
  }
}
