# Módulo 05: Tienda E-Commerce, Sucursales y Pasarela Culqi
> [← Módulo 04 — Chat](./04_MODULO_CHAT_WEBSOCKETS.md) | [Índice de Backend](./README.md) | [Siguiente: Módulo 06 — Ratings & Penalizaciones →](./06_MODULO_RATINGS_PENALIZACIONES.md)

---

## 🎯 1. Objetivo y Alcance
Administrar el canal virtual de venta de repuestos y hardware de las sucursales físicas:
1. **Catálogos Aislados por Tienda:** Cada sucursal opera su propio stock e inventario físico.
2. **Carrito Exclusivo por Sede:** Se impide mezclar productos de distintas tiendas en una misma orden para proteger la logística de despacho.
3. **Integración con Pasarela de Pago Culqi:** Procesamiento seguro de cobros mediante tarjeta de crédito/débito y código QR Culqi exclusivo para productos.
4. **Logística de Despacho sin Rol Repartidor:** La sucursal gestiona directamente el empaque, la entrega al motorizado y el avance de estados hasta la recepción del cliente.

---

## 📱 Pantallas y Vistas Asociadas

| Plataforma | Archivo / Vista | Propósito |
| :--- | :--- | :--- |
| **Mobile** | `screens/client/branch_catalog_screen.dart` | Catálogo de productos de la tienda física seleccionada. |
| **Mobile** | `screens/client/cart_screen.dart` | Carrito de compras restringido a una sucursal. |
| **Mobile** | `screens/client/checkout_screen.dart` | Formulario de pago Culqi / Contraentrega y dirección. |
| **Mobile** | `screens/client/order_detail_screen.dart` | Trazabilidad del despacho del pedido. |
| **Mobile** | `screens/branch/branch_catalog_mgmt_screen.dart`| Inventario y precios de la tienda en móvil. |
| **Mobile** | `screens/branch/branch_orders_screen.dart` | Despacho de pedidos entrantes en móvil. |
| **Web** | `presentation/views/client/ClientStoreView.tsx` | Tienda virtual y checkout Culqi en PC. |
| **Web** | `presentation/views/branch/InventoryManagementView.tsx`| CRUD masivo de inventario (SKU, costo, precio, alerta stock). |
| **Web** | `presentation/views/branch/BranchOrdersView.tsx` | Bandeja de pedidos y actualización de estados logísticos. |
| **Web** | `presentation/views/branch/BranchSettingsView.tsx` | Configuración de llaves Culqi y métodos aceptados por tienda. |

---

## 🗄️ Tablas Involucradas

1. **`Producto`**: Catálogo e inventario (`Sucursal_id`, `nombre`, `precio`, `precio_costo`, `stock`, `alerta_stock_min`, `sku`).
2. **`Pedido`**: Órdenes (`numero_pedido`, `comprador_id`, `Sucursal_id`, `total`, `tipo_entrega`, `metodo_pago`, `culqi_charge_id`, `estado`).
3. **`DetallePedido`**: Renglones del pedido (`Pedido_id`, `Producto_id`, `cantidad`, `precio_unitario`, `subtotal`).
4. **`Sucursal`**: Políticas comerciales y llaves de pago.

---

## 💳 2. Integración Formal con la API de Culqi (Servidor a Servidor)

```mermaid
sequenceDiagram
    autonumber
    actor Cliente as Cliente (Mobile / Web)
    participant Backend as Backend J&P
    participant Culqi as API Culqi (api.culqi.com)
    actor Tienda as Sucursal Física

    Cliente->>Cliente: Ingresa tarjeta en Checkout
    Cliente->>Culqi: Tokeniza tarjeta con Culqi.js / Culqi SDK
    Culqi-->>Cliente: Retorna token (tkn_live_...)
    Cliente->>Backend: POST /api/store/checkout (token, items, sucursal_id)
    
    Backend->>Backend: Valida stock disponible en BD
    Backend->>Culqi: POST /v2/charges (Bearer SecretKey, amount, currency: PEN, token)
    Culqi-->>Backend: Cargo aprobado (id: chr_live_99812, status: successful)
    
    Backend->>Backend: Descuenta stock en Producto
    Backend->>Backend: Inserta Pedido (estado: PAGADO) y DetallePedido
    Backend-->>Tienda: Socket: order:new a sala branch_<id>
    Backend-->>Cliente: Respuesta 201: Pedido confirmado
```

---

## 📡 Contratos de API REST

### 1. `GET /api/store/productos` (Catálogo Filtrado)
- **Query Params:**
  - `sucursal_id` (int, obligatorio para compra)
  - `categoria` (string, opcional)
  - `busqueda` (string, opcional)
- **Respuesta (`200 OK`):**
```json
{
  "success": true,
  "data": {
    "productos": [
      {
        "id": 12,
        "sucursal_id": 1,
        "nombre": "Memoria RAM Kingston Fury Beast 16GB DDR4 3200MHz",
        "categoria": "ram",
        "precio": 185.00,
        "stock": 14,
        "sku": "RAM-KNG-16GB-3200",
        "imagen_url": "https://cdn.jyp.pe/prod/ram_kingston.jpg",
        "marca": "Kingston",
        "garantia_meses": 24
      }
    ]
  }
}
```

---

### 2. `POST /api/store/checkout` (Procesamiento de Pago y Descuento de Stock)
- **Headers:** `Authorization: Bearer <token>`
- **Body:**
```json
{
  "sucursal_id": 1,
  "tipo_entrega": "DELIVERY_EXPRESS",
  "direccion_entrega": "Av. Benavides 1540, Dpto 402, Miraflores",
  "distrito_entrega": "Miraflores",
  "referencia_entrega": "Frente al parque Reducto",
  "metodo_pago": "CULQI_ONLINE",
  "culqi_token": "tkn_live_a89f7832bc9812",
  "items": [
    { "producto_id": 12, "cantidad": 2 }
  ]
}
```
- **Proceso Transaccional (`ACID`):**
  1. Verifica que todos los items pertenezcan a la `sucursal_id` indicada.
  2. Valida stock suficiente (`stock >= cantidad`).
  3. Ejecuta cargo contra `https://api.culqi.com/v2/charges` enviando el monto en centavos (`total * 100`).
  4. Si Culqi aprueba el cobro:
     - Reduce `Producto.stock = stock - cantidad`.
     - Inserta en `Pedido` con `numero_pedido = 'PED-2026-XXXX'` y `estado = 'PAGADO'`.
     - Inserta en `DetallePedido`.
     - Emite Socket.IO `order:new` a la sala `branch_<sucursal_id>`.
- **Respuesta (`201 Created`):**
```json
{
  "success": true,
  "data": {
    "pedido_id": 85,
    "numero_pedido": "PED-2026-0085",
    "total": 380.00,
    "estado": "PAGADO",
    "culqi_charge_id": "chr_live_99812481",
    "mensaje": "Pago procesado con éxito. La tienda ha recibido su pedido para preparación."
  }
}
```

---

### 3. `PUT /api/store/orders/:orderId/status` (Actualización de Despacho)
- **Headers:** `Authorization: Bearer <token>` (Encargado de la tienda)
- **Body:**
```json
{
  "estado": "EN_CAMINO"
}
```
- **Valores Permitidos:** `'EN_PREPARACION'`, `'EN_CAMINO'`, `'EN_PUNTO_ENTREGA'`, `'ENTREGADO'`, `'CANCELADO'`.
- **Efecto:**
  - Registra las estampas de tiempo (`hora_despacho_camino`, `hora_llegada_punto_entrega`, `hora_confirmacion_entrega`).
  - Emite Socket.IO `order:status_update` a la sala `user_<comprador_id>`.

---

[← Módulo 04 — Chat](./04_MODULO_CHAT_WEBSOCKETS.md) | [Índice de Backend](./README.md) | [Siguiente: Módulo 06 — Ratings & Penalizaciones →](./06_MODULO_RATINGS_PENALIZACIONES.md)
