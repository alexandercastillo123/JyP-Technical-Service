import { asyncHandler } from '@shared/presentation/middlewares/async.handler';
import { AuthenticatedRequest } from '@shared/presentation/middlewares/auth.middleware';
import { NotificationRepository } from '../../infrastructure/repositories/notification.repository';
import { Request, Response } from 'express';

const notificationRepository = new NotificationRepository();

export const getMyNotifications = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const soloNoLeidas = req.query.leido === 'false';
  const notificaciones = await notificationRepository.getMisNotificaciones(req.user!.id, soloNoLeidas);
  res.json({ notificaciones });
});

export const getUnreadCount = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const total = await notificationRepository.contarNoLeidas(req.user!.id);
  res.json({ total });
});

export const markNotificationRead = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const ok = await notificationRepository.marcarLeida(Number(req.params.id), req.user!.id);
  if (!ok) {
    res.status(404).json({ error: 'NotFound', message: 'Notificación no encontrada.' });
    return;
  }
  await notificationRepository.emitirConteo(req.user!.id);
  res.json({ message: 'Notificación marcada como leída.' });
});

export const markAllRead = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const actualizadas = await notificationRepository.marcarTodasLeidas(req.user!.id);
  await notificationRepository.emitirConteo(req.user!.id);
  res.json({ message: 'Notificaciones marcadas como leídas.', actualizadas });
});
