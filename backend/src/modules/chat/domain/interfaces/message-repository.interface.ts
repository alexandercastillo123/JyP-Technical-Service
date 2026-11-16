import { Mensaje, TipoMensaje } from '../entities/message.entity';

export interface SendMessageData {
  solicitud_id: number;
  remitente_id: number;
  contenido: string;
  tipo?: TipoMensaje;
  adjunto_url?: string;
  latitud?: number;
  longitud?: number;
}

export interface IMessageRepository {
  /** Verifica que el usuario pertenezca a la solicitud (cliente, técnico asignado o sucursal). */
  esParticipante(solicitud_id: number, usuario_id: number): Promise<boolean>;
  getMessages(solicitud_id: number, usuario_id: number): Promise<Mensaje[]>;
  sendMessage(data: SendMessageData): Promise<Mensaje>;
  marcarLeidos(solicitud_id: number, usuario_id: number): Promise<number>;
  /** Salas de chat del usuario con último mensaje y datos de la contraparte. */
  getConversations(usuario_id: number): Promise<any[]>;
}
