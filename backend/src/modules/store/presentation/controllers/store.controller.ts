import { Request, Response } from 'express';
import { ZodError } from 'zod';
import { asyncHandler } from '@shared/presentation/middlewares/async.handler';
import { AuthenticatedRequest } from '@shared/presentation/middlewares/auth.middleware';
import { StoreRepository } from '../../infrastructure/repositories/store.repository';
import { GetBranchesUseCase } from '../../application/use-cases/get-branches.usecase';
import { GetProductsUseCase } from '../../application/use-cases/get-products.usecase';
import { CheckoutOrderUseCase } from '../../application/use-cases/checkout-order.usecase';
import { GetMyOrdersUseCase } from '../../application/use-cases/get-my-orders.usecase';
import { GetBranchOrdersUseCase } from '../../application/use-cases/get-branch-orders.usecase';
import { UpdateOrderStatusUseCase } from '../../application/use-cases/update-order-status.usecase';
import {
  checkoutSchema,
  cancelOrderSchema,
  updateOrderStatusSchema,
  paymentConfigSchema,
} from '../../application/dtos/store.dto';
import { CulqiService, CULQI_SIGNATURE_HEADER } from '@shared/infrastructure/culqi.service';
import { BadRequestError, ForbiddenError } from '@shared/domain/errors/http.error';

const storeRepository = new StoreRepository();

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

export const getBranches = asyncHandler(async (_req: Request, res: Response) => {
  const sucursales = await new GetBranchesUseCase(storeRepository).execute();
  res.json({ sucursales });
});

export const getProducts = asyncHandler(async (req: Request, res: Response) => {
  const sucursalId = req.query.sucursal_id ? Number(req.query.sucursal_id) : undefined;
  const categoria = req.query.categoria as string | undefined;
  const productos = await new GetProductsUseCase(storeRepository).execute(sucursalId, categoria);
  res.json({ productos });
});

export const getProductById = asyncHandler(async (req: Request, res: Response) => {
  const producto = await storeRepository.getProductById(Number(req.params.id));
  if (!producto) {
    res.status(404).json({ error: 'NotFound', message: 'Producto no encontrado.' });
    return;
  }
  res.json(producto);
});

export const checkout = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const dto = parseWith(checkoutSchema, req.body);
  const pedido = await new CheckoutOrderUseCase(storeRepository).execute({
    ...dto,
    comprador_id: req.user!.id,
  });
  res.status(201).json(pedido);
});

export const getMyOrders = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const pedidos = await new GetMyOrdersUseCase(storeRepository).execute(req.user!.id);
  res.json({ pedidos });
});

export const getBranchOrders = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  // Seguridad (PROP-02): una sucursal solo lista los pedidos de SU tienda;
  // solo el admin puede consultar por cualquier branchId.
  let sucursalId: number;
  if (req.user!.rol === 'admin') {
    sucursalId = Number(req.params.branchId);
  } else {
    const propia = await storeRepository.getBranchIdByUserId(req.user!.id);
    if (!propia) {
      throw new ForbiddenError('Tu usuario no gestiona ninguna sucursal.');
    }
    sucursalId = propia;
  }
  const pedidos = await new GetBranchOrdersUseCase(storeRepository).execute(sucursalId);
  res.json({ pedidos });
});

export const getOrderById = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const pedido = await storeRepository.getOrderById(Number(req.params.orderId));
  if (!pedido) {
    res.status(404).json({ error: 'NotFound', message: 'Pedido no encontrado.' });
    return;
  }
  // Seguridad (PROP-02): solo el comprador, la sucursal dueña o un admin ven el detalle.
  const esComprador = pedido.comprador_id === req.user!.id;
  const esAdmin = req.user!.rol === 'admin';
  let esSucursalDueña = false;
  if (req.user!.rol === 'sucursal') {
    const propia = await storeRepository.getBranchIdByUserId(req.user!.id);
    esSucursalDueña = propia !== null && propia === pedido.sucursal_id;
  }
  if (!esComprador && !esAdmin && !esSucursalDueña) {
    throw new ForbiddenError('No tienes acceso a este pedido.');
  }
  res.json(pedido);
});

export const updateOrderStatus = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const dto = parseWith(updateOrderStatusSchema, req.body);
  // Seguridad (PROP-02): solo la sucursal dueña o un admin avanzan el estado.
  const pedido = await storeRepository.getOrderById(Number(req.params.orderId));
  if (!pedido) {
    res.status(404).json({ error: 'NotFound', message: 'Pedido no encontrado.' });
    return;
  }
  if (req.user!.rol !== 'admin') {
    const propia = await storeRepository.getBranchIdByUserId(req.user!.id);
    if (propia === null || propia !== pedido.sucursal_id) {
      throw new ForbiddenError('Solo la sucursal dueña puede actualizar este pedido.');
    }
  }
  const actualizado = await new UpdateOrderStatusUseCase(storeRepository).execute(
    Number(req.params.orderId),
    dto.estado
  );
  res.json(actualizado);
});

export const cancelOrder = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const dto = parseWith(cancelOrderSchema, req.body);
  const pedido = await storeRepository.cancelOrder(Number(req.params.orderId), req.user!.id, dto.motivo);
  res.json({
    ...pedido,
    message: 'Pedido cancelado y stock restaurado en inventario.',
  });
});

export const updatePaymentConfig = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (req.user!.rol !== 'sucursal' && req.user!.rol !== 'admin') {
    throw new ForbiddenError('Solo la sucursal o un admin pueden configurar los métodos de pago.');
  }
  const dto = parseWith(paymentConfigSchema, req.body);
  const sucursal = await storeRepository.updatePaymentConfig(req.user!.id, dto);
  res.json({ message: 'Configuración de pagos actualizada.', sucursal });
});

export const createProduct = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {  const producto = await storeRepository.createProduct(req.user!.id, req.body);
  res.status(201).json({ message: 'Producto creado en el catálogo.', producto });
});

export const updateProduct = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const producto = await storeRepository.updateProduct(
    req.user!.id,
    Number(req.params.id),
    req.body
  );
  res.json({ message: 'Producto actualizado.', producto });
});

/**
 * Webhook de Culqi (PROP-03): confirma el pago de pedidos CULQI_QR.
 * Endpoint público (lo llama Culqi, no un usuario) protegido por firma
 * HMAC del body crudo con CULQI_WEBHOOK_SECRET.
 */
export const culqiWebhook = asyncHandler(async (req: Request, res: Response) => {
  const rawBody = (req as any).rawBody as Buffer | string | undefined;
  const cuerpo = rawBody ?? JSON.stringify(req.body ?? {});
  const firma = req.headers[CULQI_SIGNATURE_HEADER] as string | undefined;

  if (!CulqiService.verificarFirmaWebhook(cuerpo, firma)) {
    res.status(401).json({ error: 'Unauthorized', message: 'Firma de webhook inválida.' });
    return;
  }

  const payload = req.body ?? {};
  const data = payload.data ?? payload;
  // Culqi envía order_number propio; nosotros registramos el pedido con ese mismo número
  const numeroPedido: string | undefined =
    data?.order_number || data?.metadata?.pedido || payload?.order_number;
  const estadoCulqi: string = data?.status || payload?.status || 'paid';

  if (!numeroPedido) {
    res.status(400).json({ error: 'BadRequest', message: 'Webhook sin número de pedido.' });
    return;
  }

  // Solo confirmamos pagos exitosos; otros estados (expirado, pendiente) se ignoran
  const estadosPagados = ['paid', 'successful', 'captured'];
  if (!estadosPagados.includes(String(estadoCulqi).toLowerCase())) {
    res.status(200).json({ recibido: true, accion: 'ignorado', estado: estadoCulqi });
    return;
  }

  const pedido = await storeRepository.confirmarPagoQr(numeroPedido, String(estadoCulqi));
  res.status(200).json({ recibido: true, pedido_id: pedido.id, estado: pedido.estado });
});
