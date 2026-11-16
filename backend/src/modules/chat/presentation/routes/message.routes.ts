import { Router } from 'express';
import { getMessages, sendMessage, markMessagesRead, getConversations } from '../controllers/message.controller';
import { requireAuth } from '@shared/presentation/middlewares/auth.middleware';

const router = Router();

/**
 * @openapi
 * /api/chat/conversations:
 *   get:
 *     summary: Mis conversaciones (salas con último mensaje y contraparte)
 *     tags: [Chat]
 *     security: [{ bearerAuth: [] }]
 */
router.get('/conversations', requireAuth, getConversations);

/**
 * @openapi
 * /api/chat/{solicitud_id}:
 *   get:
 *     summary: Historial de mensajes (solo participantes; chat bloqueado devuelve 403)
 *     tags: [Chat]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: solicitud_id
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200: { description: Lista de mensajes con recibos de lectura. }
 *       403: { $ref: '#/components/schemas/Error' }
 *   post:
 *     summary: Enviar mensaje (TEXTO, IMAGEN con adjunto_url o UBICACION con coordenadas)
 *     description: El candado chat_habilitado se valida en servidor (403). Emite socket y notifica a la contraparte.
 *     tags: [Chat]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       201: { description: Mensaje enviado. }
 *       403: { $ref: '#/components/schemas/Error' }
 */
router.get('/:solicitud_id', requireAuth, getMessages);
router.post('/:solicitud_id', requireAuth, sendMessage);

/**
 * @openapi
 * /api/chat/{solicitud_id}/leido:
 *   post:
 *     summary: Marcar mensajes como leídos (recibo de lectura por usuario)
 *     tags: [Chat]
 *     security: [{ bearerAuth: [] }]
 */
router.post('/:solicitud_id/leido', requireAuth, markMessagesRead);

export default router;
