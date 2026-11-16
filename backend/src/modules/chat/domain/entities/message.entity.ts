export type TipoMensaje = 'TEXTO' | 'IMAGEN' | 'UBICACION' | 'SISTEMA';

export interface Mensaje {
  id: number;
  solicitud_id: number;
  chat_sala_id?: number;
  remitente_id: number;
  remitente_nombre?: string;
  remitente_avatar?: string;
  remitente_rol?: string;
  contenido: string;
  tipo?: TipoMensaje;
  adjunto_url?: string;
  latitud?: number;
  longitud?: number;
  leido?: boolean;
  lecturas?: Array<{ usuario_id: number; nombre: string; leido_en: Date }>;
  created_at: Date;
}
