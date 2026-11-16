import { Router } from 'express';
import {
  getCategories,
  getEspecialidades,
  estimatePrice,
  createService,
  getMyServices,
  getTechnicianServices,
  getBranchServices,
  getServiceById,
  updateServiceStatus,
  cancelService,
  finalizeService,
  addServiceImages,
  getMyUbicaciones,
  createUbicacion,
} from '../controllers/service.controller';
import { requireAuth } from '@shared/presentation/middlewares/auth.middleware';
import { uploadSolicitud } from '@shared/presentation/middlewares/upload.middleware';

const router = Router();

/**
 * @openapi
 * /api/services/categorias:
 *   get:
 *     summary: Listar categorías de servicios
 *     tags: [Servicios]
 *     responses:
 *       200: { description: Lista de categorías con precios base. }
 */
router.get('/categorias', getCategories);

/**
 * @openapi
 * /api/services/especialidades:
 *   get:
 *     summary: Listar especialidades (filtrables por categoría)
 *     tags: [Servicios]
 *     parameters:
 *       - in: query
 *         name: categoria_id
 *         schema: { type: integer }
 *     responses:
 *       200: { description: Lista de especialidades. }
 */
router.get('/especialidades', getEspecialidades);

/**
 * @openapi
 * /api/services/estimate-price:
 *   get:
 *     summary: Cotizador algorítmico (0.4 tarifas + 0.4 mercado + 0.2 base, urgencia y distancia)
 *     description: Calcula precio estimado, recargo por distancia y márgenes anti-fraude [max(35, 0.75×est), 1.40×est].
 *     tags: [Servicios]
 *     parameters:
 *       - in: query
 *         name: categoria_id
 *         required: true
 *         schema: { type: integer }
 *       - in: query
 *         name: especialidad_id
 *         schema: { type: integer }
 *       - in: query
 *         name: prioridad
 *         schema: { type: string, enum: [BAJA, NORMAL, ALTA, URGENTE] }
 *       - in: query
 *         name: latitud
 *         schema: { type: number }
 *       - in: query
 *         name: longitud
 *         schema: { type: number }
 *     responses:
 *       200: { description: Estimación con desglose de componentes. }
 *       404: { $ref: '#/components/schemas/Error' }
 */
router.get('/estimate-price', estimatePrice);

/**
 * @openapi
 * /api/services:
 *   post:
 *     summary: Crear solicitud (marketplace o directa a sucursal)
 *     description: Valida el presupuesto contra el margen del cotizador (400 si está fuera), inserta PENDIENTE con chat bloqueado y notifica por socket (radar Haversine o sala de sucursal).
 *     tags: [Servicios]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       201: { description: Solicitud creada. }
 *       400: { $ref: '#/components/schemas/Error' }
 */
router.post('/', requireAuth, createService);

/**
 * @openapi
 * /api/services/mis-solicitudes:
 *   get:
 *     summary: Mis solicitudes (cliente)
 *     tags: [Servicios]
 *     security: [{ bearerAuth: [] }]
 */
router.get('/mis-solicitudes', requireAuth, getMyServices);

/**
 * @openapi
 * /api/services/tecnico/mis-servicios:
 *   get:
 *     summary: Servicios asignados al técnico autenticado
 *     tags: [Servicios]
 *     security: [{ bearerAuth: [] }]
 */
router.get('/tecnico/mis-servicios', requireAuth, getTechnicianServices);

/**
 * @openapi
 * /api/services/sucursal/mis-servicios:
 *   get:
 *     summary: Solicitudes dirigidas a mi sucursal (rol sucursal)
 *     tags: [Servicios]
 *     security: [{ bearerAuth: [] }]
 */
router.get('/sucursal/mis-servicios', requireAuth, getBranchServices);

/**
 * @openapi
 * /api/services/ubicaciones:
 *   get:
 *     summary: Mis lugares guardados (cliente)
 *     tags: [Servicios]
 *     security: [{ bearerAuth: [] }]
 *   post:
 *     summary: Guardar un nuevo lugar de atención (cliente)
 *     tags: [Servicios]
 *     security: [{ bearerAuth: [] }]
 */
router.get('/ubicaciones', requireAuth, getMyUbicaciones);
router.post('/ubicaciones', requireAuth, createUbicacion);

/**
 * @openapi
 * /api/services/{id}:
 *   get:
 *     summary: Detalle de solicitud con cliente, técnico, sucursal e imágenes
 *     tags: [Servicios]
 *     security: [{ bearerAuth: [] }]
 */
router.get('/:id', requireAuth, getServiceById);

/**
 * @openapi
 * /api/services/{id}/imagenes:
 *   post:
 *     summary: Subir fotos de la avería (multipart, campo "imagenes", máx. 5)
 *     tags: [Servicios]
 *     security: [{ bearerAuth: [] }]
 */
router.post('/:id/imagenes', requireAuth, uploadSolicitud.array('imagenes', 5), addServiceImages);

/**
 * @openapi
 * /api/services/{id}/estado:
 *   put:
 *     summary: Máquina de estados (EN_CAMINO, EN_PUNTO, EN_DIAGNOSTICO, EN_PROGRESO con doble confirmación, COMPLETADO, CANCELADO, ANULADO)
 *     description: Cada transición valida rol, registra timestamps (hora_en_camino, hora_llegada_punto, hora_inicio_trabajo, duración real) y notifica por socket + Notificacion.
 *     tags: [Servicios]
 *     security: [{ bearerAuth: [] }]
 */
router.put('/:id/estado', requireAuth, updateServiceStatus);

/**
 * @openapi
 * /api/services/{id}/cancel:
 *   post:
 *     summary: Cancelar servicio con penalización -0.20 (transacción ACID)
 *     tags: [Servicios]
 *     security: [{ bearerAuth: [] }]
 */
router.post('/:id/cancel', requireAuth, cancelService);

/**
 * @openapi
 * /api/services/{id}/finalizar:
 *   post:
 *     summary: Finalizar servicio (acredita billetera del técnico + comisión 15% en transacción)
 *     tags: [Servicios]
 *     security: [{ bearerAuth: [] }]
 */
router.post('/:id/finalizar', requireAuth, finalizeService);

export default router;
