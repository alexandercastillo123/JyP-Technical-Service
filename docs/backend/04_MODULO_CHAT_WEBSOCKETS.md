# Módulo 04: Chat Seguro en Tiempo Real y Eventos Socket.IO
> [← Módulo 03 — Técnicos inDrive](./03_MODULO_TECNICOS_NEGOCIACION.md) | [Índice de Backend](./README.md) | [Siguiente: Módulo 05 — Tienda & Culqi →](./05_MODULO_STORE_CULQI.md)

---

## 🎯 1. Objetivo y Alcance
Proveer mensajería instantánea y eventos bidireccionales en tiempo real entre Clientes, Técnicos y Sucursales bajo una estricta política de privacidad:
1. **Candado de Privacidad Estricto:** Prohibición absoluta de intercambio de mensajes o números telefónicos antes de que el cliente acepte formalmente una oferta (`chat_habilitado = 0`).
2. **Desbloqueo Inmediato:** Creación y activación de la sala protegida `ChatSala` al pasar a estado `ASIGNADO`.
3. **Arquitectura de Salas (Rooms) Socket.IO:** Despacho selectivo de notificaciones a destinatarios específicos para evitar broadcast masivo e ineficiente.

---

## 📱 Pantallas y Vistas Asociadas

| Plataforma | Archivo / Vista | Propósito |
| :--- | :--- | :--- |
| **Mobile** | `screens/client/chat_screen.dart` | Mensajería del cliente con el técnico asignado. |
| **Mobile** | `screens/technician/tech_chat_screen.dart` | Mensajería del técnico con el cliente asignado. |
| **Mobile** | `screens/branch/branch_chats_screen.dart` | Chat de la tienda con clientes. |
| **Web** | `presentation/views/chat/ChatCenterView.tsx` | Consola de mensajería multi-conversación para escritorio. |

---

## 🗄️ Tablas Involucradas

1. **`ChatSala`**: Control de salas (`SolicitudServicio_id`, `Cliente_id`, `Tecnico_id`, `Sucursal_id`, `esta_activa`).
2. **`MensajeChat`**: Registro de mensajes (`ChatSala_id`, `remitente_id`, `contenido`, `tipo`, `leido`, `creado_en`).
3. **`SolicitudServicio`**: Candado booleano `chat_habilitado`.

---

## 🔒 2. El Candado de Privacidad y Seguridad Anti-Acoso

```mermaid
sequenceDiagram
    autonumber
    actor Cliente
    participant Backend as Backend / BD
    actor Técnico

    Note over Cliente,Técnico: ETAPA 1: NEGOCIACIÓN INICIAL (CANDADO CERRADO)
    Cliente->>Backend: Publica Solicitud (chat_habilitado = 0)
    Técnico->>Backend: Envía Propuesta / Contrapropuesta
    Note over Cliente,Técnico: ¡No hay chat, no hay teléfonos visibles!
    
    Note over Cliente,Técnico: ETAPA 2: ACEPTACIÓN FORMAL (CANDADO SE ABRE)
    Cliente->>Backend: Acepta la propuesta del Técnico
    Backend->>Backend: chat_habilitado = 1 en SolicitudServicio
    Backend->>Backend: Inserta o activa ChatSala
    Backend-->>Técnico: Evento Socket: service:offer_accepted
    Backend-->>Cliente: Evento Socket: chat:unlocked
    
    Note over Cliente,Técnico: ETAPA 3: COMUNICACIÓN COORDINATORIA
    Cliente->>Backend: Envía mensaje "Ya estoy en casa esperándote"
    Backend->>Backend: Valida chat_habilitado == 1 y guarda en MensajeChat
    Backend-->>Técnico: Evento Socket: chat:new_message
```

---

## 🌐 3. Arquitectura de Salas en Socket.IO

Al autenticarse el cliente web o móvil mediante `io.connect(url, { auth: { token } })`, el servidor une automáticamente al socket a sus canales privados:

1. **Canal Personal de Usuario:** `user_<userId>`  
   *Uso:* Alertas directas personales (ej. "Te llegó una oferta", "Tu pedido fue entregado").
2. **Canal del Servicio Técnico:** `service_<serviceRequestId>`  
   *Uso:* Compartido entre el cliente y el técnico asignado para seguimiento GPS en vivo, cuenta regresiva y chat.
3. **Canal de Sucursal:** `branch_<branchId>`  
   *Uso:* Notificaciones de nuevos pedidos de compra Culqi y asignaciones de tienda.
4. **Canal de Técnicos Disponibles:** `role_technicians`  
   *Uso:* Despacho de solicitudes nuevas en el radar.

---

## 📡 Matriz de Eventos en Tiempo Real

| Evento Socket.IO | Dirección | Sala Destino | Payload | Acción en Mobile / Web |
| :--- | :---: | :--- | :--- | :--- |
| `service:new_request` | Servidor $\rightarrow$ Técnicos | `role_technicians` | `{ serviceRequest }` | Agrega card en `client_requests_screen`. |
| `service:new_offer` | Servidor $\rightarrow$ Cliente | `user_<clientId>` | `{ requestId, offer }` | Agrega propuesta en radar `searching_technician`. |
| `service:offer_accepted`| Servidor $\rightarrow$ Técnico | `user_<technicianId>`| `{ requestId, client }` | Pasa solicitud a "Servicios Asignados". |
| `service:status_update` | Servidor $\rightarrow$ Ambos | `service_<requestId>`| `{ requestId, status }` | Avanza stepper (`EN_CAMINO`, `EN_PUNTO`, etc.). |
| `chat:new_message` | Servidor $\rightarrow$ Receptor | `service_<requestId>`| `{ message: MensajeChat }`| Agrega burbuja en el chat en tiempo real. |
| `chat:typing` | Ambos sentidos | `service_<requestId>`| `{ userId, isTyping }` | Muestra "Escribiendo...". |

---

## 📡 Contratos de API REST (Historial y Mensajería)

### 1. `GET /api/chat/:solicitud_id` (Historial de Mensajes)
- **Headers:** `Authorization: Bearer <token>`
- **Path Param:** `solicitud_id` (int)
- **Validación de Seguridad:**
  - Verifica que el usuario autenticado sea el `Cliente_id`, `Tecnico_id` o `Sucursal_id` de esa solicitud.
  - Verifica que `chat_habilitado = 1`. Si es `0`, retorna `403 Forbidden` (*"El chat no está habilitado para este servicio"*).
- **Respuesta (`200 OK`):**
```json
{
  "success": true,
  "data": {
    "sala_id": 88,
    "chat_habilitado": true,
    "mensajes": [
      {
        "id": 1050,
        "remitente_id": 2,
        "remitente_nombre": "Carlos Mendoza",
        "contenido": "Hola Alex, voy saliendo en moto. Llego en 20 minutos.",
        "tipo": "TEXTO",
        "leido": true,
        "creado_en": "2026-10-25T14:30:00Z"
      }
    ]
  }
}
```

---

### 2. `POST /api/chat/:solicitud_id` (Enviar Mensaje)
- **Headers:** `Authorization: Bearer <token>`
- **Body:**
```json
{
  "contenido": "Perfecto Carlos, aquí te espero. El timbre es el 201.",
  "tipo": "TEXTO"
}
```
- **Acciones:**
  1. Inserta en `MensajeChat`.
  2. Emite Socket.IO `chat:new_message` a la sala `service_<solicitud_id>`.
- **Respuesta (`201 Created`):**
```json
{
  "success": true,
  "data": {
    "id": 1051,
    "contenido": "Perfecto Carlos, aquí te espero. El timbre es el 201.",
    "creado_en": "2026-10-25T14:31:00Z"
  }
}
```

---

[← Módulo 03 — Técnicos inDrive](./03_MODULO_TECNICOS_NEGOCIACION.md) | [Índice de Backend](./README.md) | [Siguiente: Módulo 05 — Tienda & Culqi →](./05_MODULO_STORE_CULQI.md)
