import { Request, Response } from 'express';
import { ZodError } from 'zod';
import { asyncHandler } from '@shared/presentation/middlewares/async.handler';
import { AuthenticatedRequest } from '@shared/presentation/middlewares/auth.middleware';
import { MessageRepository } from '../../infrastructure/repositories/message.repository';
import {
  GetMessagesUseCase,
  SendMessageUseCase,
  MarkMessagesReadUseCase,
} from '../../application/use-cases/message.usecases';
import { sendMessageSchema } from '../../application/dtos/message.dto';
import { BadRequestError } from '@shared/domain/errors/http.error';

const messageRepository = new MessageRepository();

function parseWith<T>(schema: { parse: (data: unknown) => T }, data: unknown): T {
  try {
    return schema.parse(data);
  } catch (err) {
    if (err instanceof ZodError) {
      const detalle = err.issues.map(i => `${i.path.join('.') || 'body'}: ${i.message}`).join(' | ');
      throw new BadRequestError(`Validación fallida → ${detalle}`);
    }
    throw err;
  }
}

export const getMessages = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const solicitudId = Number(req.params.solicitud_id);
  if (!Number.isFinite(solicitudId)) {
    throw new BadRequestError('ID de solicitud inválido.');
  }
  const mensajes = await new GetMessagesUseCase(messageRepository).execute(
    solicitudId,
    req.user!.id
  );
  res.json({ mensajes });
});

export const sendMessage = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const solicitudId = Number(req.params.solicitud_id);
  if (!Number.isFinite(solicitudId)) {
    throw new BadRequestError('ID de solicitud inválido.');
  }
  const dto = parseWith(sendMessageSchema, req.body);
  const mensaje = await new SendMessageUseCase(messageRepository).execute(
    solicitudId,
    req.user!.id,
    dto
  );
  res.status(201).json(mensaje);
});

export const markMessagesRead = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const solicitudId = Number(req.params.solicitud_id);
  if (!Number.isFinite(solicitudId)) {
    throw new BadRequestError('ID de solicitud inválido.');
  }
  const resultado = await new MarkMessagesReadUseCase(messageRepository).execute(
    solicitudId,
    req.user!.id
  );
  res.json(resultado);
});

/**
 * Bandeja de conversaciones del usuario autenticado (chat desbloqueado).
 */
export const getConversations = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const conversaciones = await messageRepository.getConversations(req.user!.id);
  res.json({ conversaciones });
});
