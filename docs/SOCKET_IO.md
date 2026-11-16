# Socket.IO — Eventos en Tiempo Real

## Autenticación

El handshake exige JWT (`auth: { token }` o header `Authorization`). Las conexiones
anónimas se rechazan (PROP-01). Al conectar, el socket se une a las salas:

- `user_<id>` — eventos dirigidos al usuario.
- `role_<rol>` — eventos por rol (p. ej. `role_tecnico`, `role_sucursal`).
- `branch_<id>` — la sucursal escucha sus pedidos y solicitudes directas.
- `chat_<solicitud_id>` — se entra solo si el usuario participa del servicio
  (cliente dueño, técnico asignado, sucursal receptora o admin). Verificado contra BD.

## Eventos del Backend → Frontend

| Evento | Payload (claves reales) | Quién lo recibe | Móvil | Web |
|--------|------------------------|-----------------|-------|-----|
| `service:new_request` | `ServiceRequest` | Técnicos del radio (`user_<id>`) + `role_tecnico` | `socketEventsBridgeProvider` → `serviceRequestProvider` | `AppStore.onSocketEvent` refresca marketplace |
| `service:marketplace_update` | `ServiceRequest` | `role_tecnico` | bridge | igual |
| `service:new_offer` | `{solicitud_id, oferta_id, precio_oferta, ...}` | Cliente dueño (`user_<id>`) | bridge → `onNewOffer` | refetch de la solicitud afectada |
| `service:offer_accepted` | payload oferta | Técnico ganador (`user_<id>`) | bridge | refetch |
| `service:status_update` | `{solicitud_id, nuevo_estado, cliente_usuario_id}` | Sala `chat_<id>` + cliente | bridge → `onStatusUpdate` | refetch de la solicitud |
| `service:direct_request` | `ServiceRequest` | `branch_<id>` | — | refetch de servicios de sucursal |
| `service:cancelled` | `{solicitud_id, ...}` | Sala `chat_<id>` | — | — |
| `order:new` | `{pedido_id, numero_pedido, total, estado, ...}` | `branch_<id>` | — | refetch de pedidos de la tienda |
| `order:new_general` | igual | `role_sucursal` | — | igual |
| `order:status_update` | `{pedido_id, numero_pedido, nuevo_estado}` | Comprador (`user_<id>`) | — | refetch de mis pedidos |
| `chat:receive_message` | mensaje completo | Sala `chat_<id>` | `chatProvider.onIncomingMessage` | append al hilo cargado |
| `chat:typing` | `{solicitud_id, usuario_id, nombre}` | Sala `chat_<id>` | — | — |
| `technician:location_update` | `{tecnico_usuario_id, latitud, longitud, solicitud_id}` | Sala `chat_<id>` (solo servicio activo) | tracking en vivo | — |

## Eventos Frontend → Backend

| Evento | Payload | Regla |
|--------|---------|-------|
| `chat:join` | `{solicitud_id}` | Solo participantes del servicio (verificado en BD). |
| `chat:leave` | `{solicitud_id}` | — |
| `chat:typing` | `{solicitud_id, nombre?}` | Se retransmite solo a la sala. |
| `technician:location_update` | `{latitud, longitud, solicitud_id?}` | Rol técnico; se emite solo a la sala del servicio activo. |

## Clientes implementados

| Componente | Estado |
|-----------|--------|
| Backend: emite eventos | ✅ |
| Móvil: `lib/data/api/socket_service.dart` + `socketEventsBridgeProvider` | ✅ Conectado tras login |
| Web: `src/data/api/socketService.ts` + `AppStore.onSocketEvent` | ✅ Conectado tras login/restore |

La web reconecta automáticamente en `login`/`restoreSession` y desconecta en
`logout`. Los eventos refrescan la caché afectada con debounce (400 ms) para
agrupar ráfagas.
