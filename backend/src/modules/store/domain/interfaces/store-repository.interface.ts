import { Sucursal } from '../entities/branch.entity';
import { Producto } from '../entities/product.entity';
import { Pedido, EstadoPedido } from '../entities/order.entity';

export interface CheckoutParams {
  comprador_id: number;
  sucursal_id: number;
  tipo_entrega: 'RECOJO_TIENDA' | 'DELIVERY_EXPRESS';
  direccion_entrega?: string;
  distrito_entrega?: string;
  referencia_entrega?: string;
  latitud_entrega?: number;
  longitud_entrega?: number;
  metodo_pago: string;
  culqi_token?: string;
  tipo_comprobante?: 'BOLETA' | 'FACTURA';
  ruc_cliente?: string;
  razon_social?: string;
  items: { producto_id: number; cantidad: number }[];
}

export interface IStoreRepository {
  getBranches(): Promise<Sucursal[]>;
  /** Configuración pública de pagos de una sucursal (sin llaves secretas). */
  getCulqiConfig(sucursal_id: number): Promise<Sucursal | null>;
  getProducts(sucursal_id?: number, categoria?: string): Promise<Producto[]>;
  getProductById(id: number): Promise<Producto | null>;
  checkout(params: CheckoutParams): Promise<Pedido>;
  /** Confirma el pago de un pedido CULQI_QR (webhook o verificación manual de la tienda). */
  confirmarPagoQr(numeroPedido: string, culqiStatus: string): Promise<Pedido>;
  getMyOrders(comprador_id: number): Promise<Pedido[]>;
  getBranchOrders(sucursal_id: number): Promise<Pedido[]>;
  /** Sucursal gestionada por el usuario (rol sucursal); null si no tiene. */
  getBranchIdByUserId(usuario_id: number): Promise<number | null>;
  getOrderById(id: number): Promise<Pedido | null>;
  updateOrderStatus(order_id: number, nuevo_estado: EstadoPedido): Promise<Pedido>;
  cancelOrder(order_id: number, usuario_id: number, motivo: string): Promise<Pedido>;
  createProduct(usuario_id: number, data: {
    nombre: string; categoria?: string; precio: number; stock: number; sku: string;
    descripcion?: string; marca?: string; imagen_url?: string; garantia_meses?: number;
    precio_costo?: number; sucursal_id?: number;
  }): Promise<Producto>;
  updateProduct(usuario_id: number, producto_id: number, data: {
    nombre?: string; categoria?: string; precio?: number; stock?: number;
    descripcion?: string; marca?: string; imagen_url?: string; estado?: boolean;
    precio_costo?: number; sucursal_id?: number;
  }): Promise<Producto>;
  /** Borrado lógico (estado = 0) de un producto de la sucursal del usuario. */
  deleteProduct(usuario_id: number, producto_id: number): Promise<Producto>;
  updatePaymentConfig(usuario_id: number, data: {
    acepta_culqi_online?: boolean;
    acepta_contraentrega?: boolean;
    acepta_recojo_tienda?: boolean;
    costo_envio_base?: number;
    culqi_public_key?: string;
    culqi_merchant_code?: string;
    culqi_habilitado?: boolean;
    qr_url?: string;
  }): Promise<Sucursal>;
}
