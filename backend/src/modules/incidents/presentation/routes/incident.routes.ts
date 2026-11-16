import { Router } from 'express';
import { createIncident, getMyIncidents } from '../controllers/incident.controller';
import { requireAuth } from '@shared/presentation/middlewares/auth.middleware';
import { uploadEvidencia } from '@shared/presentation/middlewares/upload.middleware';

const router = Router();

/**
 * @openapi
 * /api/incidents:
 *   post:
 *     summary: Reportar una incidencia (ACOSO, PRECIO_ABUSIVO, NO_SE_PRESENTO, DANOS_EQUIPO, LENGUAJE_INAPROPIADO, OTRO)
 *     description: Acepta multipart con campo "evidencia" (imagen/PDF) opcional.
 *     tags: [Incidencias]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       201: { description: Incidencia registrada para arbitraje del admin. }
 */
router.post('/', requireAuth, uploadEvidencia.single('evidencia'), createIncident);

/**
 * @openapi
 * /api/incidents/mine:
 *   get:
 *     summary: Mis incidencias reportadas y su estado de resolución
 *     tags: [Incidencias]
 *     security: [{ bearerAuth: [] }]
 */
router.get('/mine', requireAuth, getMyIncidents);

export default router;
