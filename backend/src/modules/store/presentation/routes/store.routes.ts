import { Router } from 'express';
import {
  getBranches,
  getCulqiConfig,
  getProducts,
  getProductById,
  checkout,
  getMyOrders,
  getBranchOrders,
  getOrderById,
  updateOrderStatus,
  cancelOrder,
  updatePaymentConfig,
  createProduct,
  updateProduct,
  deleteProduct,
  culqiWebhook,
} from '../controllers/store.controller';
import { requireAuth, requireRole } from '@shared/presentation/middlewares/auth.middleware';
import { uploadProducto } from '@shared/presentation/middlewares/upload.middleware';

const router = Router();

/**
 * @openapi
 * /api/store/sucursales:
 *   get:
 *     summary: Listar sucursales aprobadas
 *     tags: [Tienda]
 */
router.get('/sucursales', getBranches);

/**
 * @openapi
 * /api/store/culqi/config:
 *   get:
 *     summary: Configuración pública de Culqi para el checkout (sin llave secreta)
 *     tags: [Tienda]
 */
router.get('/culqi/config', getCulqiConfig);

/**
 * @openapi
 * /api/store/productos:
 *   get:
 *     summary: Catálogo de productos (por sucursal y categoría/código)
 *     tags: [Tienda]
 */
router.get('/productos', getProducts);

/**
 * @openapi
 * /api/store/productos/{id}:
 *   get:
 *     summary: Detalle de producto
 *     tags: [Tienda]
 */
router.get('/productos/:id', getProductById);

/**
 * @openapi
 * /api/store/checkout:
 *   post:
 *     summary: Checkout ACID con Culqi real (o QR) y comprobante automático
 *     description: Valida items de una sola sucursal, cobra server-to-server a Culqi en céntimos (o genera QR), descuenta stock, emite comprobante, notifica a la tienda y envía correo de confirmación.
 *     tags: [Tienda]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       201: { description: Pedido creado (incluye qr_data cuando el método es CULQI_QR). }
 *       400: { $ref: '#/components/schemas/Error' }
 *       402: { $ref: '#/components/schemas/Error' }
 */
router.post('/checkout', requireAuth, checkout);

/**
 * @openapi
 * /api/store/culqi/webhook:
 *   post:
 *     summary: Webhook de Culqi — confirma pagos QR (público, verificado por firma HMAC)
 *     description: 'Recibe la notificación de pago de Culqi, valida la firma del body crudo y marca el pedido PAGADO descontando stock en transacción. Sin autenticación JWT: la seguridad es la firma HMAC con CULQI_WEBHOOK_SECRET.'
 *     tags: [Tienda]
 */
router.post('/culqi/webhook', culqiWebhook);

/**
 * @openapi
 * /api/store/orders/my-orders:
 *   get:
 *     summary: Mis compras
 *     tags: [Tienda]
 *     security: [{ bearerAuth: [] }]
 */
router.get('/orders/my-orders', requireAuth, getMyOrders);

/**
 * @openapi
 * /api/store/orders/branch/{branchId}:
 *   get:
 *     summary: Pedidos de la sucursal (rol sucursal o admin)
 *     tags: [Tienda]
 *     security: [{ bearerAuth: [] }]
 */
router.get('/orders/branch/:branchId', requireAuth, requireRole('sucursal', 'admin'), getBranchOrders);

/**
 * @openapi
 * /api/store/orders/{orderId}:
 *   get:
 *     summary: Detalle de pedido con items y comprobante
 *     tags: [Tienda]
 *     security: [{ bearerAuth: [] }]
 */
router.get('/orders/:orderId', requireAuth, getOrderById);

/**
 * @openapi
 * /api/store/orders/{orderId}/status:
 *   put:
 *     summary: Avanzar estado de despacho (PAGADO → EN_PREPARACION → LISTO_PARA_RECOJO → EN_CAMINO → EN_PUNTO_ENTREGA → ENTREGADO)
 *     tags: [Tienda]
 *     security: [{ bearerAuth: [] }]
 */
router.put('/orders/:orderId/status', requireAuth, requireRole('sucursal', 'admin'), updateOrderStatus);

/**
 * @openapi
 * /api/store/orders/{orderId}/cancel:
 *   post:
 *     summary: Cancelar pedido con restauración de stock (transacción ACID)
 *     description: Permitido al comprador o la sucursal solo antes de EN_CAMINO.
 *     tags: [Tienda]
 *     security: [{ bearerAuth: [] }]
 */
router.post('/orders/:orderId/cancel', requireAuth, cancelOrder);

/**
 * @openapi
 * /api/store/sucursal/payment-methods:
 *   put:
 *     summary: Configurar métodos de pago de la tienda (Culqi, QR, contraentrega, costo de envío)
 *     tags: [Tienda]
 *     security: [{ bearerAuth: [] }]
 */
router.put('/sucursal/payment-methods', requireAuth, requireRole('sucursal', 'admin'), updatePaymentConfig);

/**
 * @openapi
 * /api/store/products:
 *   post:
 *     summary: Crear producto en el catálogo de la sucursal (rol sucursal)
 *     tags: [Tienda]
 *     security: [{ bearerAuth: [] }]
 */
router.post(
  '/products',
  requireAuth,
  requireRole('sucursal', 'admin'),
  uploadProducto.single('imagen'),
  createProduct
);

/**
 * @openapi
 * /api/store/products/{id}:
 *   put:
 *     summary: Actualizar producto (stock, precio, estado) — solo su sucursal
 *     tags: [Tienda]
 *     security: [{ bearerAuth: [] }]
 */
router.put('/products/:id', requireAuth, requireRole('sucursal', 'admin'), updateProduct);

/**
 * @openapi
 * /api/store/products/{id}:
 *   delete:
 *     summary: Quitar producto del catálogo (borrado lógico) — solo sucursal dueña
 *     tags: [Tienda]
 *     security: [{ bearerAuth: [] }]
 */
router.delete('/products/:id', requireAuth, requireRole('sucursal'), deleteProduct);

export default router;
