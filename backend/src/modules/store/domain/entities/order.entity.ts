export type TipoEntrega = 'RECOJO_TIENDA' | 'DELIVERY_EXPRESS';
export type MetodoPago =
  | 'CULQI_ONLINE'
  | 'CULQI_QR'
  | 'CONTRAENTREGA_EFECTIVO'
  | 'CONTRAENTREGA_POS';

export type EstadoPedido =
  | 'PENDIENTE_PAGO'
  | 'PAGADO'
  | 'EN_PREPARACION'
  | 'LISTO_PARA_RECOJO'
  | 'EN_CAMINO'
  | 'EN_PUNTO_ENTREGA'
  | 'ENTREGADO'
  | 'CANCELADO';

export interface DetallePedidoItem {
  id?: number;
  pedido_id?: number;
  producto_id: number;
  producto_nombre?: string;
  sku?: string;
  imagen_url?: string;
  cantidad: number;
  precio_unitario: number;
  subtotal: number;
}

export interface Comprobante {
  id: number;
  pedido_id: number;
  tipo: 'BOLETA' | 'FACTURA' | 'NOTA_VENTA';
  serie: string;
  numero: string;
  ruc_cliente?: string | null;
  razon_social?: string | null;
  monto_total: number;
  igv: number;
  estado_sunat: string;
}

export interface Pedido {
  id: number;
  numero_pedido: string;
  comprador_id: number;
  sucursal_id: number;
  sucursal_nombre?: string;
  subtotal: number;
  igv: number;
  costo_envio: number;
  descuento: number;
  total: number;
  tipo_entrega: TipoEntrega;
  direccion_entrega?: string | null;
  distrito_entrega?: string | null;
  referencia_entrega?: string | null;
  latitud_entrega?: number | null;
  longitud_entrega?: number | null;
  metodo_pago: MetodoPago | string;
  culqi_charge_id?: string | null;
  culqi_status?: string | null;
  qr_data?: string | null;
  estado: EstadoPedido;
  motivo_cancelacion?: string | null;
  creado_en: Date;
  items?: DetallePedidoItem[];
  comprobante?: Comprobante;
  comprador?: {
    id: number;
    nombre_completo: string;
    correo: string;
    telefono: string;
  };
}
