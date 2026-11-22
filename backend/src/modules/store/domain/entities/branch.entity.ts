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
  /** Configuración pública de pagos (jamás la llave secreta de Culqi). */
  acepta_culqi_online?: boolean;
  acepta_contraentrega?: boolean;
  acepta_recojo_tienda?: boolean;
  costo_envio_base?: number;
  culqi_public_key?: string | null;
  culqi_merchant_code?: string | null;
  culqi_habilitado?: boolean;
  qr_url?: string | null;
}
