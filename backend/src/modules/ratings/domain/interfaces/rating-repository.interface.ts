import { Resena, CrearResenaParams, ResenaEtiqueta } from '../entities/rating.entity';

export interface IRatingRepository {
  crearResena(data: CrearResenaParams): Promise<Resena>;
  getResenasParaUsuario(usuario_id: number): Promise<Resena[]>;
  getResenasDeSucursal(sucursal_id: number): Promise<Resena[]>;
  getResenasDeProducto(producto_id: number): Promise<Resena[]>;
  /** Catálogo de etiquetas de reseña (chips de la UI). */
  getEtiquetas(): Promise<ResenaEtiqueta[]>;
}
