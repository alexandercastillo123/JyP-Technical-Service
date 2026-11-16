import { Router } from 'express';
import {
  createRating,
  getTechnicianRatings,
  getSucursalRatings,
  getProductRatings,
  getEtiquetas,
} from '../controllers/rating.controller';
import { requireAuth } from '@shared/presentation/middlewares/auth.middleware';

const router = Router();

/**
 * @openapi
 * /api/ratings:
 *   post:
 *     summary: Crear reseña mutua (servicio completado, sucursal o producto)
 *     description: SERVICIO exige solicitud COMPLETADA y participación; soporta etiquetas y recalcula promedios (usuario, sucursal o producto). Duplicadas → 409.
 *     tags: [Ratings]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       201: { description: Reseña creada. }
 *       400: { $ref: '#/components/schemas/Error' }
 *       409: { $ref: '#/components/schemas/Error' }
 */
router.post('/', requireAuth, createRating);

/**
 * @openapi
 * /api/ratings/tecnico/{id}:
 *   get:
 *     summary: Reseñas de un técnico (usuario_id)
 *     tags: [Ratings]
 */
router.get('/tecnico/:id', getTechnicianRatings);

/**
 * @openapi
 * /api/ratings/sucursal/{id}:
 *   get:
 *     summary: Reseñas de una sucursal
 *     tags: [Ratings]
 */
router.get('/sucursal/:id', getSucursalRatings);

/**
 * @openapi
 * /api/ratings/producto/{id}:
 *   get:
 *     summary: Reseñas de un producto
 *     tags: [Ratings]
 */
router.get('/producto/:id', getProductRatings);

/**
 * @openapi
 * /api/ratings/etiquetas:
 *   get:
 *     summary: Catálogo de etiquetas de reseña (chips de la UI)
 *     tags: [Ratings]
 */
router.get('/etiquetas', getEtiquetas);

export default router;
