# Flujos de Negocio — J&P Technical Service

## 1. Flujo de Solicitud de Servicio Técnico (Modelo inDrive)

```
CLIENTE                        PLATAFORMA                    TÉCNICO / TIENDA
   │                               │                              │
   ├─ Publica solicitud ──────────►│                              │
   │  (con cotización del          │── socket: service:new_request►│
   │   algoritmo y margen)         │   (notifica radio cercano)   │
   │                               │                        ┌─────┤
   │                               │                        │ Revisa detalles
   │                               │                        │ de la solicitud
   │                               │                        └─────┤
   │                               │◄── Envía propuesta/contra ───┤
   │◄── Ofertas en tiempo real ────┤   (precio dentro de margen)  │
   │                               │                              │
   ├─ Acepta oferta elegida ──────►│                              │
   │                               │── socket: service:assigned──►│
   │◄── Chat desbloqueado ─────────┤◄── Chat desbloqueado ────────┤
   │   (¡Candado se abre!)         │   (¡Candado se abre!)        │
   │                               │                              │
   │                               │         ┌────────────────────┤
   │                               │         │ 1. En camino (GPS)
   │◄── Notificación de camino ────┤◄────────┤
   │                               │         │ 2. En punto (Llegada)
   │◄── Cuenta regresiva de espera─┤◄────────┤    (Timer de 10 min)
   │    (esperando en puerta)      │         │
   │                               │         │ 3. Inicio confirmado
   │◄── Trabajo en progreso ───────┤◄────────┤    (En reparación)
   │                               │         │
   │                               │         │ 4. Trabajo finalizado
   │◄── Confirma finalización ─────┤◄────────┤
   │                               │         └────────────────────┤
   ├─ Pago directo al técnico ───────────────────────────────────►│
   │  (Efectivo o Yape personal,   │                              │
   │   ¡Sin Culqi en servicios!)   │                              │
   │                               │                              │
   ├─ Califica al técnico ────────►│                              │
   │                               │◄── Califica al cliente ──────┤
   │                               │    (Calificación mutua)      │
```

---

## 2. Reglas de Negocio Clave

### 2.1 Margen de Precios y Cotización Algorítmica (Anti-1 Sol)
Cuando el cliente va a publicar, el sistema calcula el precio sugerido con base en las tarifas declaradas por los técnicos, precios de referencia de mercado y distancia:

```
priceMin = max(estimatedBudget * 0.75, 35.00)  // -25%, mínimo estricto S/. 35.00
priceMax = estimatedBudget * 1.40               // +40%
```

- Ninguna solicitud de cliente ni propuesta de técnico puede estar fuera de este margen.
- Se impiden ofertas absurdas o desleales.

### 2.2 Candado de Privacidad en Chat
- El chat permanece **completamente bloqueado** (`chatEnabled = false`) antes de aceptar una propuesta.
- Se evita el spam, el acoso y la intermediación clandestina no regulada.
- Se desbloquea únicamente cuando el cliente **acepta** la propuesta de un técnico o tienda y pasa a estado `ASIGNADO`.

### 2.3 Cancelación con Penalización Estricta
Si un usuario cancela después de haber acordado la cita:
- **Motivo obligatorio**: mínimo 10 caracteres explicativos.
- **Penalización**: Se restan **-0.20 estrellas** en su reputación comunitaria.
- Queda registrado en la tabla `PenalizacionCancelacion` y visible en el panel del Administrador.

### 2.4 Flujo de Estados del Servicio Técnico
```
PENDIENTE → OFERTADO → ASIGNADO → EN_CAMINO → EN_PUNTO → EN_DIAGNOSTICO → EN_PROGRESO → COMPLETADO
                                                                                            ↘ CANCELADO / ANULADO
```

| Estado | Quién lo activa | Efecto en la plataforma |
|---|---|---|
| `PENDIENTE` | Cliente al publicar | Técnicos y tiendas cercanos pueden ver y ofertar |
| `OFERTADO` | Sistema al recibir ofertas | Cliente compara propuestas y contrapropuestas |
| `ASIGNADO` | Cliente al aceptar propuesta | Chat desbloqueado y cita agendada (fecha + franja) |
| `EN_CAMINO` | Técnico asignado / sucursal dueña | Tracking GPS en vivo; transición condicional anti-race |
| `EN_PUNTO` | Técnico al llegar a la puerta | Cuenta regresiva de cortesía |
| `EN_DIAGNOSTICO` | Técnico inicia diagnóstico | Registra confirmación atómica del inicio |
| `EN_PROGRESO` | Doble confirmación cliente + técnico | `JSON_SET` atómico; sin doble confirmación no avanza |
| `COMPLETADO` | Técnico asignado / sucursal dueña | Pago directo (efectivo/yape) y reseña mutua |
| `CANCELADO` | Cliente, técnico asignado o sucursal dueña | Motivo obligatorio (mín. 10) y penalización -0.20 en transacción |
| `ANULADO` | Solo admin | Baja administrativa sin penalización |
| `CONFIRMADO` | — | **Reservado**: no se alcanza desde el flujo actual; la conformidad del cliente se modela con la reseña mutua. Se conserva en el enum por compatibilidad. |

---

## 3. Flujo de Compra en Tienda (E-Commerce con Pasarela Culqi)

> **Nota:** La pasarela Culqi se utiliza **exclusivamente para la compra de productos y repuestos** en las tiendas, no para los servicios técnicos.

```
Tienda física seleccionada
   │
   ├─ Explora catálogo exclusivo de esa sucursal
   ├─ Agrega productos al Carrito (Carrito independiente por tienda)
   ├─ Checkout: Selecciona tipo de entrega (Recojo en Tienda o Delivery)
   │   └─ El costo de envío lo define la TIENDA (Sucursal.costo_envio_base),
   │      nunca el cliente (F-10).
   ├─ Pago:
   │   ├─ Culqi online (tarjena/token) → cargo inmediato; si la transacción de
   │   │   BD falla después del cargo, se reembolsa automáticamente (compensación).
   │   ├─ Culqi QR → se genera la orden y el pedido queda PENDIENTE_PAGO.
   │   │   El stock NO se descuenta todavía. Cuando Culqi confirma el pago:
   │   │   POST /api/store/culqi/webhook (firma HMAC verificada) marca PAGADO y
   │   │   descuenta stock en transacción con SELECT ... FOR UPDATE + UPDATE
   │   │   condicional (anti-race). Si ya no hay stock, cancela y reembolsa.
   │   └─ Contraentrega → PENDIENTE_PAGO con stock reservado desde el checkout.
   │
   ├─ Comprobante automático (boleta/factura) + notificación a la tienda
   │
   └─ Logística gestionada por la Tienda:
         1. EN_PREPARACION (Empaque de productos)
         2. LISTO_PARA_RECOJO / EN_CAMINO (despacho)
         3. EN_PUNTO_ENTREGA (llegada al punto)
         4. ENTREGADO (Confirmación conforme de recepción)
```

> El webhook es idempotente (un pago duplicado no descuenta stock dos veces) y
> solo acepta estados de pago exitosos. En producción exige `CULQI_SECRET_KEY` y
> `CULQI_WEBHOOK_SECRET` configuradas (fail-fast en el arranque).

---

## 4. Matriz de Roles y Accesos

| Rol | Plataformas | Propósito |
|---|---|---|
| `cliente` | Móvil + Web | Solicita servicios tipo inDrive, compra en tiendas con Culqi, califica. |
| `tecnico` | Móvil + Web | Recibe solicitudes cercanas, envía ofertas/contraofertas, atiende en campo. |
| `sucursal` | Móvil + Web | Administra catálogo, despacha pedidos Culqi, asigna servicios a técnicos internos. |
| `admin` | **Solo Web** | Aprobación de certificados por prestigio, validación de tiendas externas, BI y métricas. |
