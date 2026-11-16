import { z } from 'zod';

export const checkoutSchema = z.object({
  sucursal_id: z.number().int().positive(),
  tipo_entrega: z.enum(['RECOJO_TIENDA', 'DELIVERY_EXPRESS']).default('RECOJO_TIENDA'),
  direccion_entrega: z.string().max(255).optional(),
  distrito_entrega: z.string().max(100).optional(),
  referencia_entrega: z.string().max(255).optional(),
  latitud_entrega: z.number().min(-90).max(90).optional(),
  longitud_entrega: z.number().min(-180).max(180).optional(),
  metodo_pago: z.enum(['CULQI_ONLINE', 'CULQI_QR', 'CONTRAENTREGA_EFECTIVO', 'CONTRAENTREGA_POS', 'CULQI', 'YAPE', 'PLIN', 'EFECTIVO']),
  culqi_token: z.string().optional(),
  tipo_comprobante: z.enum(['BOLETA', 'FACTURA']).default('BOLETA'),
  ruc_cliente: z.string().optional(),
  razon_social: z.string().max(150).optional(),
  items: z.array(z.object({
    producto_id: z.number().int().positive(),
    cantidad: z.number().int().positive().max(99),
  })).min(1, 'El carrito está vacío.'),
});
export type CheckoutDto = z.infer<typeof checkoutSchema>;

export const cancelOrderSchema = z.object({
  motivo: z.string().min(10, 'Indica el motivo (mín. 10 caracteres).'),
});
export type CancelOrderDto = z.infer<typeof cancelOrderSchema>;

export const updateOrderStatusSchema = z.object({
  estado: z.enum([
    'PENDIENTE_PAGO', 'PAGADO', 'EN_PREPARACION', 'LISTO_PARA_RECOJO',
    'EN_CAMINO', 'EN_PUNTO_ENTREGA', 'ENTREGADO', 'CANCELADO',
  ]),
});
export type UpdateOrderStatusDto = z.infer<typeof updateOrderStatusSchema>;

export const paymentConfigSchema = z.object({
  acepta_culqi_online: z.boolean().optional(),
  acepta_contraentrega: z.boolean().optional(),
  acepta_recojo_tienda: z.boolean().optional(),
  costo_envio_base: z.number().min(0).optional(),
  culqi_public_key: z.string().max(100).optional(),
  culqi_merchant_code: z.string().max(100).optional(),
  culqi_habilitado: z.boolean().optional(),
  qr_url: z.string().max(255).optional(),
});
export type PaymentConfigDto = z.infer<typeof paymentConfigSchema>;
