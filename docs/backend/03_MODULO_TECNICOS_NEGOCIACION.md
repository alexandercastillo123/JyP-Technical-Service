# Módulo 03: Técnicos, Negociación inDrive y Despacho GPS
> [← Módulo 02 — Servicios](./02_MODULO_SERVICIOS_COTIZADOR.md) | [Índice de Backend](./README.md) | [Siguiente: Módulo 04 — Chat & WebSockets →](./04_MODULO_CHAT_WEBSOCKETS.md)

---

## 🎯 1. Objetivo y Alcance
Controlar la postulación abierta de especialistas (técnicos independientes y tiendas asociadas) a las solicitudes de soporte en tiempo real:
1. **Bandeja de Oportunidades Geolocalizadas:** Filtrado por radio de cobertura ($\le 15\text{ km}$).
2. **Postulación con Contrapropuestas:** Envío de ofertas ajustadas con tiempo estimado de llegada y herramientas.
3. **Aceptación y Desbloqueo del Candado de Chat:** Al elegir el cliente, se fija al especialista ganador, se rechazan las demás ofertas y se desbloquea la sala de mensajería (`chat_habilitado = 1`).
4. **Tracking de Ubicación en Vivo:** Transmisión de coordenadas GPS durante el estado `EN_CAMINO`.

---

## 📱 Pantallas y Vistas Asociadas

| Plataforma | Archivo / Vista | Propósito |
| :--- | :--- | :--- |
| **Mobile** | `screens/technician/client_requests_screen.dart` | Bandeja de solicitudes abiertas en la zona para ofertar. |
| **Mobile** | `screens/client/searching_technician_screen.dart` | Radar del cliente donde llegan las propuestas en vivo. |
| **Mobile** | `screens/technician/technician_home_screen.dart` | Switch de disponibilidad y balance diario. |
| **Web** | `presentation/views/technician/TechnicianPortalView.tsx`| Consola de postulación y gestión de servicios activos. |
| **Web** | `presentation/views/client/ClientTrackingView.tsx` | Visualización y aceptación de ofertas en escritorio. |
| **Web** | `presentation/views/branch/BranchMarketplaceView.tsx` | Postulación institucional de sucursales a servicios abiertos. |

---

## 🗄️ Tablas Involucradas

1. **`OfertasTecnico`**: Registra propuestas y contrapropuestas (`precio_oferta`, `es_contrapropuesta`, `tiempo_estimado_llegada`, `estado`).
2. **`SolicitudServicio`**: Actualiza `estado = 'ASIGNADO'`, `Tecnico_id`, `precio_final_acordado` y `chat_habilitado = 1`.
3. **`Tecnico`**: Control de `disponible` (0/1), `saldo_billetera`, `comision_pendiente` y coordenadas GPS.
4. **`ChatSala`**: Creación/activación automática de la sala protegida tras la aceptación.

---

## 📡 Contratos de API REST

### 1. `GET /api/technicians/marketplace` (Bandeja del Técnico)
- **Headers:** `Authorization: Bearer <token>`
- **Query Params:** `latitud`, `longitud`, `categoria_id` (opcional).
- **Lógica:** Devuelve solicitudes con `estado = 'PENDIENTE'` u `'OFERTADO'` cuya distancia Haversine al técnico sea $\le \text{radio\_cobertura\_km}$ (default 15 km).
- **Respuesta (`200 OK`):**
```json
{
  "success": true,
  "data": {
    "solicitudes": [
      {
        "id": 104,
        "titulo": "Laptop HP no enciende tras descarga eléctrica",
        "descripcion": "Estaba cargando durante una tormenta y se apagó de golpe.",
        "categoria": "Hardware & Microelectrónica",
        "dispositivo": "Laptop HP Pavilion",
        "prioridad": "ALTA",
        "distancia_km": 3.4,
        "direccion_aproximada": "Miraflores, cerca a Parque Kennedy",
        "presupuesto_cliente": 60.00,
        "precio_minimo_permitido": 45.00,
        "precio_maximo_permitido": 84.00,
        "total_ofertas_actuales": 2,
        "creado_hace_minutos": 8
      }
    ]
  }
}
```

---

### 2. `POST /api/technicians/offer` (Enviar Propuesta / Contrapropuesta)
- **Headers:** `Authorization: Bearer <token>`
- **Body:**
```json
{
  "solicitud_servicio_id": 104,
  "precio_oferta": 65.00,
  "tiempo_estimado_llegada": "En 25 minutos",
  "descripcion_oferta": "Llevaré multímetro digital, cargador de prueba y estación cautín SMD para diagnóstico inicial."
}
```
- **Validaciones:**
  1. Verifica que el técnico esté verificado (`es_verificado = 1`, `estado_revision_admin = 'APROBADO'`).
  2. Valida que `precio_oferta` esté dentro del rango `[precio_minimo_permitido, precio_maximo_permitido]`.
  3. Compara `precio_oferta` con `presupuesto_inicial_cliente`: si difiere, marca `es_contrapropuesta = 1`.
  4. Actualiza `SolicitudServicio.estado = 'OFERTADO'` si estaba en `'PENDIENTE'`.
  5. Emite evento Socket.IO: `service:new_offer` a la sala del cliente (`client_<cliente_id>`).
- **Respuesta (`201 Created`):**
```json
{
  "success": true,
  "data": {
    "oferta_id": 402,
    "es_contrapropuesta": true,
    "mensaje": "Tu oferta ha sido enviada al cliente en tiempo real."
  }
}
```

---

### 3. `POST /api/technicians/accept-offer/:id` (Cliente Acepta Oferta)
- **Headers:** `Authorization: Bearer <token>` (Cliente dueño de la solicitud)
- **Path Param:** `id` (ID de la oferta en `OfertasTecnico`)
- **Transacción Atómica (`ACID`):**
  1. Marca la oferta seleccionada como `estado = 'ACEPTADA'`.
  2. Marca todas las demás ofertas de esa solicitud como `estado = 'RECHAZADA'`.
  3. Actualiza `SolicitudServicio`:
     - `Tecnico_id = oferta.Tecnico_id`
     - `precio_final_acordado = oferta.precio_oferta`
     - `estado = 'ASIGNADO'`
     - `chat_habilitado = 1` *(¡CANDADO DESBLOQUEADO!)*
  4. Crea o activa el registro en `ChatSala`.
  5. Emite Socket.IO `service:offer_accepted` al técnico ganador y `service:status_update` a la sala.
- **Respuesta (`200 OK`):**
```json
{
  "success": true,
  "data": {
    "solicitud_id": 104,
    "estado": "ASIGNADO",
    "tecnico_asignado": {
      "id": 2,
      "nombre": "Carlos Mendoza",
      "telefono": "+51 912 345 678",
      "avatar_url": "https://cdn.jyp.pe/avatars/carlos.jpg"
    },
    "precio_pactado": 65.00,
    "chat_habilitado": true,
    "chat_sala_id": 88
  }
}
```

---

### 4. `PUT /api/technicians/availability` (Disponibilidad)
- **Body:** `{ "disponible": true }`
- **Efecto:** Actualiza `Tecnico.disponible = 1` para ingresar al radar de despacho geográfico.

---

[← Módulo 02 — Servicios](./02_MODULO_SERVICIOS_COTIZADOR.md) | [Índice de Backend](./README.md) | [Siguiente: Módulo 04 — Chat & WebSockets →](./04_MODULO_CHAT_WEBSOCKETS.md)
