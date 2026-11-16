export type TipoResena = 'SERVICIO' | 'SUCURSAL' | 'PRODUCTO';

export interface ResenaEtiqueta {
  id: number;
  nombre: string;
}

export interface Resena {
  id: number;
  tipo_resena: TipoResena;
  solicitud_id?: number;
  sucursal_id?: number;
  producto_id?: number;
  de_usuario_id: number;
  para_usuario_id?: number;
  calificacion: number;
  comentario?: string;
  etiquetas?: Array<{ id: number; nombre: string }>;
  created_at: Date;
  // Contexto de respuesta
  cliente_nombre?: string;
  cliente_avatar?: string;
  tecnico_id?: number;
}

export interface CrearResenaParams {
  tipo_resena: TipoResena;
  solicitud_id?: number;
  sucursal_id?: number;
  producto_id?: number;
  de_usuario_id: number;
  para_usuario_id?: number;
  puntuacion: number;
  comentario?: string;
  etiqueta_ids?: number[];
}
