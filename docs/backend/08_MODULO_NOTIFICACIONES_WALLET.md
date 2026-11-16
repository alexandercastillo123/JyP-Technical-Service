# Módulo 08: Notificaciones y Billetera Técnica (Wallet)
> [← Módulo 07 — Admin Web](./07_MODULO_ADMIN_WEB_BI.md) | [Índice de Backend](./README.md) | [Volver al Índice de Base de Datos →](../database/README.md)

> ⚠️ **Cambio de regla de negocio (PROP-02):** el flujo de la tesis es inDrive — **pago directo entre partes, sin comisión de plataforma**. Al finalizar un servicio se acredita el **100% del precio acordado** a la billetera del técnico (movimiento `INGRESO_SERVICIO`). No se generan movimientos `COMISION_PLATAFORMA` y `Tecnico.comision_pendiente` permanece en 0 (la columna se conserva en el esquema como campo reservado, sin uso activo).

---

## 🎯 1. Objetivo y Alcance
1. **Centro de Notificaciones Multiplataforma:** Gestión de alertas in-app y push en tiempo real para clientes, técnicos y tiendas (nuevas ofertas, técnico en camino, cuenta regresiva iniciada, cambio de estado de pedidos Culqi).
2. **Billetera Financiera del Técnico (`TechWallet`):** Control del saldo neto acumulado por servicios finalizados y registro del libro diario en `MovimientoBilletera` (sin descuentos: el pago es directo entre cliente y técnico).
3. **Solicitudes de Retiro de Ganancias:** Mecanismo para que el especialista solicite transferencia bancaria o abono a su cuenta Yape/Plin.

---

## 📱 Pantallas y Vistas Asociadas

| Plataforma | Archivo / Vista | Propósito |
| :--- | :--- | :--- |
| **Mobile** | `screens/client/notifications_screen.dart` | Bandeja de notificaciones del cliente con filtros y lectura. |
| **Mobile** | `screens/technician/tech_wallet_screen.dart` | Billetera móvil, saldo disponible, comisiones y movimientos. |
| **Web** | `presentation/views/technician/TechnicianHomeView.tsx`| Tarjetas de balance financiero e historial en PC. |
| **Web** | Componente Topbar / Notificaciones | Campana de alertas en la barra superior. |

---

## 🗄️ Tablas Involucradas

1. **`Notificacion`**: Registro de alertas in-app (`Usuario_id`, `titulo`, `mensaje`, `tipo`, `referencia_id`, `leido`, `creado_en`).
2. **`MovimientoBilletera`**: Transacciones financieras (`Tecnico_id`, `tipo_movimiento`, `monto`, `saldo_resultante`, `descripcion`).
3. **`Tecnico`**: Saldo consolidado (`saldo_billetera`, `comision_pendiente`).

---

## 📡 Contratos de API REST

### 1. `GET /api/notifications` (Bandeja de Notificaciones)
- **Headers:** `Authorization: Bearer <token>`
- **Query Params:** `solo_no_leidas=true|false`
- **Respuesta (`200 OK`):**
```json
{
  "success": true,
  "data": {
    "total_no_leidas": 2,
    "notificaciones": [
      {
        "id": 501,
        "titulo": "¡Nueva oferta para tu laptop!",
        "mensaje": "Carlos Mendoza ha enviado una propuesta de S/. 65.00 con llegada en 25 minutos.",
        "tipo": "SERVICIO_NUEVA_OFERTA",
        "referencia_id": 104,
        "leido": false,
        "creado_en": "2026-10-25T14:22:10Z"
      },
      {
        "id": 498,
        "titulo": "Tu pedido #PED-0085 fue despachado",
        "mensaje": "Servicio Técnico J&P Miraflores entregó tu paquete al motorizado.",
        "tipo": "PEDIDO_ESTADO",
        "referencia_id": 85,
        "leido": true,
        "creado_en": "2026-10-25T12:15:00Z"
      }
    ]
  }
}
```

---

### 2. `PUT /api/notifications/:id/read` (Marcar Notificación como Leída)
- **Headers:** `Authorization: Bearer <token>`
- **Path Param:** `id` (int)
- **Respuesta (`200 OK`):**
```json
{
  "success": true,
  "data": {
    "notificacion_id": 501,
    "leido": true
  }
}
```

---

### 3. `GET /api/technicians/wallet` (Resumen Financiero del Técnico)
- **Headers:** `Authorization: Bearer <token>` (Rol técnico)
- **Respuesta (`200 OK`):**
```json
{
  "success": true,
  "data": {
    "saldo_disponible": 480.00,
    "ganancias_totales_historicas": 3250.00,
    "comision_pendiente_pago": 45.00,
    "porcentaje_comision_plataforma": "10%",
    "servicios_completados_mes": 18
  }
}
```

---

### 4. `GET /api/technicians/wallet/transactions` (Historial de Movimientos)
- **Headers:** `Authorization: Bearer <token>`
- **Respuesta (`200 OK`):**
```json
{
  "success": true,
  "data": {
    "movimientos": [
      {
        "id": 881,
        "tipo": "INGRESO_SERVICIO",
        "monto": 65.00,
        "saldo_resultante": 480.00,
        "descripcion": "Pago recibido en efectivo por Solicitud #104",
        "fecha": "2026-10-25T15:10:00Z"
      },
      {
        "id": 880,
        "tipo": "COMISION_PLATAFORMA",
        "monto": -6.50,
        "saldo_resultante": 415.00,
        "descripcion": "Comisión del 10% por servicio #104",
        "fecha": "2026-10-25T15:10:00Z"
      },
      {
        "id": 875,
        "tipo": "RETIRO_BANCARIO",
        "monto": -300.00,
        "saldo_resultante": 421.50,
        "descripcion": "Transferencia BCP a cuenta personal terminada en 8920",
        "fecha": "2026-10-20T11:00:00Z"
      }
    ]
  }
}
```

---

### 5. `POST /api/technicians/wallet/payout-request` (Solicitar Retiro de Saldo)
- **Headers:** `Authorization: Bearer <token>`
- **Body:**
```json
{
  "monto": 200.00,
  "metodo_retiro": "TRANSFERENCIA_BCP",
  "cuenta_destino": "193-48192014-0-28",
  "titular_cuenta": "Carlos Mendoza"
}
```
- **Validaciones:**
  1. Verifica que `monto <= saldo_disponible`.
  2. Monto mínimo de retiro: S/. 50.00.
  3. Descuenta provisionalmente el saldo y genera movimiento en `MovimientoBilletera` con estado pendiente de liquidación por el Administrador.
- **Respuesta (`201 Created`):**
```json
{
  "success": true,
  "data": {
    "solicitud_retiro_id": 44,
    "monto_solicitado": 200.00,
    "saldo_restante": 280.00,
    "mensaje": "Solicitud de retiro registrada. El abono se procesará en un plazo de 24 horas hábiles."
  }
}
```

---

[← Módulo 07 — Admin Web](./07_MODULO_ADMIN_WEB_BI.md) | [Índice de Backend](./README.md) | [Volver al Índice de Base de Datos →](../database/README.md)
