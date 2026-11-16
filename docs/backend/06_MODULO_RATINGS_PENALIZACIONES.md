# Módulo 06: Calificaciones, Penalizaciones y Seguridad Comunitaria
> [← Módulo 05 — Tienda & Culqi](./05_MODULO_STORE_CULQI.md) | [Índice de Backend](./README.md) | [Siguiente: Módulo 07 — Admin Web & BI →](./07_MODULO_ADMIN_WEB_BI.md)

---

## 🎯 1. Objetivo y Alcance
Preservar la calidad, seguridad y honestidad en el ecosistema multiplataforma mediante:
1. **Calificación Mutua Obligatoria:** Evaluación bidireccional (Cliente $\leftrightarrow$ Técnico) con puntuación de 1 a 5 estrellas y etiquetas de retroalimentación.
2. **Sistema de Penalización de Cancelaciones:** Aplicación estricta de descuento de reputación comunitaria (-0.20★) ante cancelaciones posteriores a la asignación.
3. **Módulo de Reporte de Incidencias:** Canal de denuncia formal para prevención de cobros abusivos, acoso, incumplimiento o daños de hardware, arbitrado en el panel Web del Administrador.

---

## 📱 Pantallas y Vistas Asociadas

| Plataforma | Archivo / Vista | Propósito |
| :--- | :--- | :--- |
| **Mobile** | `screens/client/client_rating_screen.dart` | Calificación del cliente hacia el técnico al terminar el servicio. |
| **Mobile** | `screens/client/appointment_cancel_screen.dart` | Modal de confirmación de cancelación con descuento de reputación. |
| **Mobile** | `screens/client/help_center_screen.dart` | Envío de reclamos y denuncias por soporte. |
| **Web** | `presentation/views/admin/IncidentsReportsView.tsx` | Bandeja de auditoría y sanción de incidentes comunitarios. |
| **Web** | `presentation/views/admin/AdminOverviewView.tsx` | Gráficas analíticas de tasas de cancelación por rol. |

---

## 🗄️ Tablas Involucradas

1. **`Resena`**: Registro de calificaciones mutuas (`SolicitudServicio_id`, `de_usuario_id`, `para_usuario_id`, `puntuacion`, `comentario`).
2. **`PenalizacionCancelacion`**: Historial inmutable de cancelaciones (`Usuario_id`, `SolicitudServicio_id`, `motivo`, `penalizacion_puntos`).
3. **`ReporteIncidencia`**: Denuncias para arbitraje (`denunciante_id`, `denunciado_id`, `tipo_incidencia`, `descripcion`, `evidencia_url`, `estado_resolucion`).
4. **`Usuario`**: Actualización de `calificacion_promedio`, `total_calificaciones` y `total_cancelaciones`.

---

## 📡 Contratos de API REST

### 1. `POST /api/ratings` (Calificar al Especialista o al Cliente)
- **Headers:** `Authorization: Bearer <token>`
- **Body:**
```json
{
  "solicitud_servicio_id": 104,
  "para_usuario_id": 2,
  "puntuacion": 5,
  "comentario": "Excelente técnico. Llegó muy puntual, solucionó el corto en placa y me explicó el mantenimiento preventivo."
}
```
- **Lógica de Negocio y Recálculo de Promedio:**
  1. Verifica que la solicitud esté en estado `COMPLETADO`.
  2. Inserta la reseña en la tabla `Resena`.
  3. Recalcula el promedio del usuario evaluado:
     $$\text{NuevaCalificación} = \frac{(\text{calificacion\_promedio} \cdot \text{total}) + \text{puntuacion}}{\text{total} + 1}$$
  4. Actualiza `Usuario.calificacion_promedio` y `total_calificaciones = total_calificaciones + 1`.
- **Respuesta (`201 Created`):**
```json
{
  "success": true,
  "data": {
    "resena_id": 89,
    "mensaje": "Calificación registrada con éxito. ¡Gracias por contribuir a la comunidad!"
  }
}
```

---

### 2. `GET /api/ratings/tecnico/:id` (Listado Público de Reseñas de un Técnico)
- **Path Param:** `id` (ID de técnico o usuario)
- **Respuesta (`200 OK`):**
```json
{
  "success": true,
  "data": {
    "promedio": 4.95,
    "total_resenas": 48,
    "resenas": [
      {
        "id": 89,
        "cliente_nombre": "Alex Castillo",
        "puntuacion": 5,
        "comentario": "Excelente técnico, muy puntual.",
        "fecha": "2026-10-25"
      }
    ]
  }
}
```

---

### 3. `POST /api/ratings/incidents` (Reportar una Incidencia / Denuncia)
- **Headers:** `Authorization: Bearer <token>`
- **Body:**
```json
{
  "denunciado_id": 2,
  "solicitud_servicio_id": 104,
  "tipo_incidencia": "PRECIO_ABUSIVO",
  "descripcion": "El técnico intentó cobrarme S/. 90.00 al finalizar, a pesar de que en la oferta inDrive pactamos S/. 65.00.",
  "evidencia_url": "https://cdn.jyp.pe/evidencias/chat_captura_104.jpg"
}
```
- **Valores Permitidos para `tipo_incidencia`:**
  - `'ACOSO'`, `'PRECIO_ABUSIVO'`, `'NO_SE_PRESENTO'`, `'DANOS_EQUIPO'`, `'LENGUAJE_INAPROPIADO'`, `'OTRO'`.
- **Efecto:**
  - Inserta en `ReporteIncidencia` con `estado_resolucion = 'PENDIENTE'`.
  - Alerta en tiempo real al panel Web del Administrador (`IncidentsReportsView.tsx`).
- **Respuesta (`201 Created`):**
```json
{
  "success": true,
  "data": {
    "reporte_id": 12,
    "mensaje": "Su reporte ha sido recibido por el equipo de seguridad y auditoría. Será revisado en un plazo máximo de 24 horas."
  }
}
```

---

[← Módulo 05 — Tienda & Culqi](./05_MODULO_STORE_CULQI.md) | [Índice de Backend](./README.md) | [Siguiente: Módulo 07 — Admin Web & BI →](./07_MODULO_ADMIN_WEB_BI.md)
