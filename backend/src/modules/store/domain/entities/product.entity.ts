export interface Producto {
  id: number;
  sucursal_id: number;
  nombre: string;
  categoria: string;
  precio: number;
  precio_costo?: number;
  stock: number;
  alerta_stock_min?: number;
  sku: string;
  imagen_url?: string;
  descripcion?: string;
  marca?: string;
  garantia_meses?: number;
  estado: boolean;
  creado_en?: Date;
}
