import { IMessageRepository } from '../../domain/interfaces/message-repository.interface';
import { SendMessageDto } from '../dtos/message.dto';
import { Mensaje } from '../../domain/entities/message.entity';
import { ForbiddenError, NotFoundError } from '@shared/domain/errors/http.error';

export class GetMessagesUseCase {
  constructor(private messageRepository: IMessageRepository) {}

  async execute(solicitudId: number, usuarioId: number): Promise<Mensaje[]> {
    if (!(await this.messageRepository.esParticipante(solicitudId, usuarioId))) {
      throw new ForbiddenError('No participas en esta solicitud de servicio.');
    }
    return this.messageRepository.getMessages(solicitudId, usuarioId);
  }
}

export class SendMessageUseCase {
  constructor(private messageRepository: IMessageRepository) {}

  async execute(solicitudId: number, remitenteId: number, dto: SendMessageDto): Promise<Mensaje> {
    if (!(await this.messageRepository.esParticipante(solicitudId, remitenteId))) {
      throw new ForbiddenError('No participas en esta solicitud de servicio.');
    }
    if ((dto.tipo === 'IMAGEN' || dto.tipo === 'UBICACION') && !dto.adjunto_url && dto.latitud === undefined) {
      throw new ForbiddenError(`Un mensaje de tipo ${dto.tipo} requiere adjunto_url o coordenadas.`);
    }
    return this.messageRepository.sendMessage({
      solicitud_id: solicitudId,
      remitente_id: remitenteId,
      contenido: dto.contenido,
      tipo: dto.tipo,
      adjunto_url: dto.adjunto_url,
      latitud: dto.latitud,
      longitud: dto.longitud,
    });
  }
}

export class MarkMessagesReadUseCase {
  constructor(private messageRepository: IMessageRepository) {}

  async execute(solicitudId: number, usuarioId: number): Promise<{ marcados: number }> {
    if (!(await this.messageRepository.esParticipante(solicitudId, usuarioId))) {
      throw new NotFoundError('Solicitud no encontrada.');
    }
    const marcados = await this.messageRepository.marcarLeidos(solicitudId, usuarioId);
    return { marcados };
  }
}
