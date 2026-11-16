import { Router } from 'express';
import {
  getMyNotifications,
  getUnreadCount,
  markNotificationRead,
  markAllRead,
} from '../controllers/notification.controller';
import { requireAuth } from '@shared/presentation/middlewares/auth.middleware';

const router = Router();

/**
 * @openapi
 * /api/notifications:
 *   get:
 *     summary: Mis notificaciones (campo leido=false para solo no leídas)
 *     tags: [Notificaciones]
 *     security: [{ bearerAuth: [] }]
 */
router.get('/', requireAuth, getMyNotifications);

/**
 * @openapi
 * /api/notifications/unread-count:
 *   get:
 *     summary: Conteo de notificaciones no leídas
 *     tags: [Notificaciones]
 *     security: [{ bearerAuth: [] }]
 */
router.get('/unread-count', requireAuth, getUnreadCount);

/**
 * @openapi
 * /api/notifications/read-all:
 *   post:
 *     summary: Marcar todas como leídas
 *     tags: [Notificaciones]
 *     security: [{ bearerAuth: [] }]
 */
router.post('/read-all', requireAuth, markAllRead);

/**
 * @openapi
 * /api/notifications/{id}/read:
 *   post:
 *     summary: Marcar una notificación como leída
 *     tags: [Notificaciones]
 *     security: [{ bearerAuth: [] }]
 */
router.post('/:id/read', requireAuth, markNotificationRead);

export default router;
