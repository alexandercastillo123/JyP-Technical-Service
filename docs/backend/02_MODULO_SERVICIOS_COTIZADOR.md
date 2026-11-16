# Módulo 02: Servicios, Cotizador Algorítmico y Ciclo inDrive
> [← Módulo 01 — Auth](./01_MODULO_AUTH_USUARIOS.md) | [Índice de Backend](./README.md) | [Siguiente: Módulo 03 — Técnicos inDrive →](./03_MODULO_TECNICOS_NEGOCIACION.md)

---

## 🎯 1. Objetivo y Alcance
Implementar el núcleo operativo de soporte técnico a domicilio bajo el modelo **inDrive**:
1. **Cotizador Algorítmico Inteligente:** Cálculo multivariable de tarifa referencial y bloqueo estricto anti-precios absurdos (márgenes -25% a +40%).
2. **Publicación y Despacho Geográfico:** Filtrado por fórmula de Haversine para alertar a técnicos disponibles en un radio $\le 15\text{ km}$.
3. **Máquina de Estados en Vivo:** Progresión controlada (`EN_CAMINO` $\rightarrow$ `EN_PUNTO` con cuenta regresiva de 10 min $\rightarrow$ `EN_PROGRESO` $\rightarrow$ `COMPLETADO`).
4. **Política de Cancelación Estricta:** Descuento inmutable de reputación (-0.20 estrellas) para desincentivar cancelaciones injustificadas.

---

## 📱 Pantallas y Vistas Asociadas

| Plataforma | Archivo / Vista | Propósito |
| :--- | :--- | :--- |
| **Mobile** | `screens/client/service_request_screen.dart` | Formulario de avería, cotizador visual y presupuesto inicial. |
| **Mobile** | `screens/client/appointment_detail_screen.dart` | Seguimiento de estados, mapa GPS y cuenta regresiva de espera. |
| **Mobile** | `screens/client/appointment_cancel_screen.dart` | Cancelación con advertencia de penalización y motivo obligatorio. |
| **Web** | `presentation/views/client/ClientRequestServiceView.tsx` | Cotizador interactivo en entorno Web. |
| **Web** | `presentation/views/branch/LiveDispatchView.tsx` | Tablero Kanban de sucursal para mover estados y despachar técnicos. |

---

## 🧮 2. Algoritmo de Estimación de Precios y Márgenes Anti-1 Sol

### Fórmula Multivariable:
$$\text{PrecioEstimado} = \left( 0.4 \cdot \bar{P}_{\text{técnicos}} + 0.4 \cdot P_{\text{mercado}} + 0.2 \cdot P_{\text{base}} \right) \cdot F_{\text{urgencia}} + (\text{DistanciaKm} \cdot 1.50)$$

- $\bar{P}_{\text{técnicos}}$: Promedio de tarifas base declaradas en `TarifaTecnicoServicio` para esa especialidad.
- $P_{\text{mercado}}$: Benchmark registrado en `ReferenciaPrecioMercado`.
- $P_{\text{base}}$: Precio base de la tabla `Categoria`.
- $F_{\text{urgencia}}$: Multiplicador según prioridad (`BAJA`: 1.0, `NORMAL`: 1.0, `ALTA`: 1.25, `URGENTE`: 1.50).

### Regla Estricta de Márgenes (Regulación de Mercado):
$$\text{Precio Mínimo} = \max(\text{PrecioEstimado} \times 0.75, 35.00 \text{ PEN})$$
$$\text{Precio Máximo} = \text{PrecioEstimado} \times 1.40$$

> [!CAUTION]
> Si el cliente intenta publicar una solicitud o un técnico intenta postular una oferta por fuera de `[Precio Mínimo, Precio Máximo]`, el backend **debe rechazar la transacción con error `400 Bad Request`**.

---

## 📡 Contratos de API REST

### 1. `GET /api/services/estimate-price`
- **Query Params:**
  - `categoria_id` (int, obligatorio)
  - `especialidad_id` (int, opcional)
  - `prioridad` (enum: 'baja', 'normal', 'alta', 'urgente')
  - `latitud`, `longitud` (decimales)
- **Respuesta (`200 OK`):**
```json
{
  "success": true,
  "data": {
    "precio_estimado": 50.00,
    "precio_minimo": 37.50,
    "precio_maximo": 70.00,
    "desglose": {
      "tarifa_base": 45.00,
      "factor_urgencia": 1.0,
      "recargo_distancia": 5.00
    }
  }
}
```

---

### 2. `POST /api/services` (Crear Solicitud y Notificar Radar)
- **Headers:** `Authorization: Bearer <token>`
- **Body:**
```json
{
  "categoria_id": 1,
  "especialidad_id": 3,
  "tipo_solicitud": "MARKETPLACE_ABIERTO",
  "titulo": "Laptop HP no enciende tras descarga eléctrica",
  "descripcion": "Estaba cargando durante una tormenta y se apagó de golpe. Huele levemente a quemado cerca del jack.",
  "dispositivo_tipo": "Laptop",
  "dispositivo_marca_modelo": "HP Pavilion 15-eg0025la",
  "prioridad": "ALTA",
  "latitud": -12.1215,
  "longitud": -77.0298,
  "direccion_texto": "Av. Larco 743, Miraflores",
  "presupuesto_inicial_cliente": 60.00
}
```
- **Validación del Backend:**
  - Verifica que `presupuesto_inicial_cliente` esté dentro del rango permitido calculado.
  - Inserta en `SolicitudServicio` con `estado = 'PENDIENTE'` y `chat_habilitado = 0`.
  - Calcula técnicos cercanos con fórmula Haversine y emite Socket.IO `service:new_request`.
- **Respuesta (`201 Created`):**
```json
{
  "success": true,
  "data": {
    "solicitud_id": 104,
    "estado": "PENDIENTE",
    "tecnicos_notificados": 8,
    "chat_habilitado": false
  }
}
```

---

### 3. `POST /api/services/:id/cancel` (Cancelación con Penalización)
- **Headers:** `Authorization: Bearer <token>`
- **Body:**
```json
{
  "motivo": "Se solucionó de improvisto o cambiaron mis planes personales.",
  "confirmacion_penalizacion": true
}
```
- **Acciones Atómicas en Base de Datos:**
  1. Valida que el motivo tenga al menos 10 caracteres.
  2. Actualiza `SolicitudServicio.estado = 'CANCELADO'`, fija `motivo_cancelacion` y `cancelado_por_usuario_id`.
  3. Descuenta **-0.20** en `Usuario.calificacion_promedio` y suma 1 a `total_cancelaciones`.
  4. Inserta registro formal en `PenalizacionCancelacion`.
  5. Emite evento Socket.IO `service:status_update` liberando al técnico asignado.
- **Respuesta (`200 OK`):**
```json
{
  "success": true,
  "data": {
    "mensaje": "Servicio cancelado. Se aplicó la penalización de -0.20 estrellas a su reputación.",
    "nueva_calificacion": 4.80
  }
}
```

---

## 🔄 Máquina de Estados del Servicio Técnico

```mermaid
stateDiagram-v2
    [*] --> PENDIENTE : Cliente publica solicitud
    PENDIENTE --> OFERTADO : Técnicos / Tiendas envían propuestas
    OFERTADO --> ASIGNADO : Cliente acepta una oferta (¡Desbloquea Chat!)
    ASIGNADO --> EN_CAMINO : Técnico marca salida al domicilio
    EN_CAMINO --> EN_PUNTO : Técnico llega (Activa Timer 10 min)
    EN_PUNTO --> EN_PROGRESO : Cliente y técnico confirman inicio
    EN_PROGRESO --> CONFIRMADO : Técnico culmina reparación
    CONFIRMADO --> COMPLETADO : Cliente abona directo (Efectivo/Yape) y califica
    
    ASIGNADO --> CANCELADO : Cancelación con penalización (-0.20★)
    EN_CAMINO --> CANCELADO : Cancelación con penalización (-0.20★)
    EN_PUNTO --> CANCELADO : Cancelación con penalización (-0.20★)
```

---

[← Módulo 01 — Auth](./01_MODULO_AUTH_USUARIOS.md) | [Índice de Backend](./README.md) | [Siguiente: Módulo 03 — Técnicos inDrive →](./03_MODULO_TECNICOS_NEGOCIACION.md)
