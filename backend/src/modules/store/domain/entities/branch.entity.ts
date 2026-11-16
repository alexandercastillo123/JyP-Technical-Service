export interface Sucursal {
  id: number;
  usuario_id?: number | null;
  nombre: string;
  direccion: string;
  distrito: string;
  telefono: string;
  horario_atencion: string;
  latitud: number;
  longitud: number;
  calificacion: number;
  imagen_url?: string;
  esta_abierta: boolean;
  creado_en?: Date;
}
