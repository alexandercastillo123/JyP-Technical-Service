import { Router } from 'express';
import {
  getNearbyTechnicians,
  sendOffer,
  getOffers,
  acceptOffer,
  updateLocation,
  toggleAvailability,
  getMarketplaceLeads,
  getTarifas,
  upsertTarifa,
  uploadCertificate,
  getStats,
  getProfessionalProfile,
  createInternalTechnician,
  getBranchTeam,
  assignInternalTechnician,
  updateInternalTechnician,
  deleteInternalTechnician,
} from '../controllers/technician.controller';
import { requireAuth, requireRole } from '@shared/presentation/middlewares/auth.middleware';
import { uploadCertificado } from '@shared/presentation/middlewares/upload.middleware';

const router = Router();

/**
 * @openapi
 * /api/technicians/nearby:
 *   get:
 *     summary: Técnicos independientes cercanos (Haversine)
 *     tags: [Técnicos]
 *     security: [{ bearerAuth: [] }]
 */
router.get('/nearby', requireAuth, getNearbyTechnicians);

/**
 * @openapi
 * /api/technicians/marketplace:
 *   get:
 *     summary: Leads del marketplace (técnicos independientes y tiendas)
 *     description: Los técnicos internos de tienda (EMPLEADO_SUCURSAL) no reciben marketplace. Solo roles técnico/sucursal/admin (F-23).
 *     tags: [Técnicos]
 *     security: [{ bearerAuth: [] }]
 */
router.get('/marketplace', requireAuth, requireRole('tecnico', 'sucursal', 'admin'), getMarketplaceLeads);

/**
 * @openapi
 * /api/technicians/offer:
 *   post:
 *     summary: Enviar oferta (técnico independiente o sucursal)
 *     description: Valida el margen del cotizador; marca contrapropuesta automática si el precio difiere del presupuesto del cliente. Las cuentas internas están bloqueadas.
 *     tags: [Técnicos]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       201: { description: Oferta registrada y cliente notificado. }
 *       400: { $ref: '#/components/schemas/Error' }
 *       403: { $ref: '#/components/schemas/Error' }
 */
router.post('/offer', requireAuth, sendOffer);

/**
 * @openapi
 * /api/technicians/offers/{id}:
 *   get:
 *     summary: Ofertas de una solicitud (técnicos y sucursales)
 *     tags: [Técnicos]
 *     security: [{ bearerAuth: [] }]
 */
router.get('/offers/:id', requireAuth, getOffers);

/**
 * @openapi
 * /api/technicians/accept-offer/{id}:
 *   post:
 *     summary: Aceptar oferta (solo el cliente dueño; transacción ACID)
 *     description: Oferta ACEPTADA, demás RECHAZADAS, solicitud ASIGNADO con chat desbloqueado, sala creada y mensaje de sistema.
 *     tags: [Técnicos]
 *     security: [{ bearerAuth: [] }]
 */
router.post('/accept-offer/:id', requireAuth, acceptOffer);

/**
 * @openapi
 * /api/technicians/tarifas:
 *   get:
 *     summary: Mis tarifas por especialidad
 *     tags: [Técnicos]
 *     security: [{ bearerAuth: [] }]
 *   post:
 *     summary: Crear o actualizar tarifa de una especialidad (alimenta el cotizador)
 *     tags: [Técnicos]
 *     security: [{ bearerAuth: [] }]
 */
router.get('/tarifas', requireAuth, requireRole('tecnico'), getTarifas);
router.post('/tarifas', requireAuth, requireRole('tecnico'), upsertTarifa);

/**
 * @openapi
 * /api/technicians/certificates:
 *   post:
 *     summary: Subir certificado adicional (multipart, campo "certificado")
 *     description: Queda PENDIENTE hasta revisión del admin.
 *     tags: [Técnicos]
 *     security: [{ bearerAuth: [] }]
 */
router.post('/certificates', requireAuth, requireRole('tecnico'), uploadCertificado.single('certificado'), uploadCertificate);

/**
 * @openapi
 * /api/technicians/stats:
 *   get:
 *     summary: Métricas del técnico (vw_tecnico_stats + billetera)
 *     tags: [Técnicos]
 *     security: [{ bearerAuth: [] }]
 */
router.get('/stats', requireAuth, requireRole('tecnico'), getStats);

/**
 * @openapi
 * /api/technicians/profile:
 *   get:
 *     summary: Perfil profesional del técnico autenticado
 *     description: Datos profesionales agregados (especialidades, certificados y métricas) para la cabecera y el perfil profesional de la web.
 *     tags: [Técnicos]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200:
 *         description: Perfil profesional del técnico
 *       401:
 *         description: Token requerido
 *       403:
 *         description: Rol no técnico o usuario sin perfil de técnico
 */
router.get('/profile', requireAuth, requireRole('tecnico'), getProfessionalProfile);

/**
 * @openapi
 * /api/technicians/equipo:
 *   get:
 *     summary: Técnicos internos de mi sucursal (rol sucursal)
 *     tags: [Técnicos]
 *     security: [{ bearerAuth: [] }]
 *   post:
 *     summary: Crear técnico interno de la tienda (rol sucursal)
 *     description: EMPLEADO_SUCURSAL — solo trabajos asignados, sin marketplace.
 *     tags: [Técnicos]
 *     security: [{ bearerAuth: [] }]
 */
router.get('/equipo', requireAuth, requireRole('sucursal'), getBranchTeam);
router.post('/equipo', requireAuth, requireRole('sucursal'), createInternalTechnician);

/**
 * @openapi
 * /api/technicians/equipo/{usuarioId}:
 *   patch:
 *     summary: Editar técnico interno de mi sucursal (rol sucursal)
 *     description: Actualiza datos personales, nivel académico, experiencia o disponibilidad. El correo y la clave no se modifican aquí.
 *     tags: [Técnicos]
 *     security: [{ bearerAuth: [] }]
 *   delete:
 *     summary: Dar de baja a un técnico interno (soft-delete, rol sucursal)
 *     description: Rechazado con 409 si el técnico tiene servicios en curso.
 *     tags: [Técnicos]
 *     security: [{ bearerAuth: [] }]
 */
router.patch('/equipo/:usuarioId', requireAuth, requireRole('sucursal'), updateInternalTechnician);
router.delete('/equipo/:usuarioId', requireAuth, requireRole('sucursal'), deleteInternalTechnician);

/**
 * @openapi
 * /api/technicians/equipo/asignar:
 *   post:
 *     summary: Asignar técnico interno a una solicitud directa de mi sucursal (transacción ACID)
 *     description: Oferta ACEPTADA implícita al presupuesto del cliente, solicitud ASIGNADO con chat desbloqueado, sala creada y mensaje de sistema. Solo solicitudes dirigidas a la sucursal.
 *     tags: [Técnicos]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Técnico asignado y chat desbloqueado. }
 *       400: { $ref: '#/components/schemas/Error' }
 *       403: { $ref: '#/components/schemas/Error' }
 */
router.post('/equipo/asignar', requireAuth, requireRole('sucursal'), assignInternalTechnician);

/**
 * @openapi
 * /api/technicians/location:
 *   put:
 *     summary: Actualizar GPS (el broadcast solo llega a la sala del servicio activo)
 *     tags: [Técnicos]
 *     security: [{ bearerAuth: [] }]
 */
router.put('/location', requireAuth, updateLocation);

/**
 * @openapi
 * /api/technicians/availability:
 *   put:
 *     summary: Alternar disponibilidad
 *     tags: [Técnicos]
 *     security: [{ bearerAuth: [] }]
 */
router.put('/availability', requireAuth, requireRole('tecnico'), toggleAvailability);

export default router;
