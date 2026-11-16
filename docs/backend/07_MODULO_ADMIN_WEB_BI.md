# Módulo 07: Panel de Administración Web y Business Intelligence
> [← Módulo 06 — Ratings](./06_MODULO_RATINGS_PENALIZACIONES.md) | [Índice de Backend](./README.md) | [Siguiente: Módulo 08 — Notificaciones & Wallet →](./08_MODULO_NOTIFICACIONES_WALLET.md)

---

## 🎯 1. Objetivo y Alcance
Proveer la suite de control y auditoría centralizada en entorno de escritorio (**exclusivo para la aplicación Web**):
1. **Padrón y Acreditación de Técnicos:** Evaluación y verificación de expedientes académicos filtrados por nivel de prestigio (SENATI/UNMSM vs Institutos vs Empíricos con biografía) y fotos de DNI.
2. **Gestión de Tiendas y Sedes J&P:** Creación inmediata de sucursales oficiales de la empresa y autorización de tiendas externas tras verificar RUC, fachada y licencia.
3. **Mantenimiento del Catálogo Maestro:** Configuración de categorías técnicas y tarifas base que alimentan el algoritmo cotizador.
4. **Métricas de Demanda e Incidencias:** Tableros analíticos de demanda por distrito, auditoría de cancelaciones y sanciones a usuarios infractores.

---

## 💻 Vistas Web Asociadas

| Vista Web | Archivo | Propósito |
| :--- | :--- | :--- |
| **Padrón de Técnicos** | `presentation/views/admin/TechnicianManagementView.tsx` | Visor de documentos, filtro por prestigio y botones Aprobar/Rechazar. |
| **Sedes y Sucursales** | `presentation/views/admin/BranchManagementView.tsx` | Alta directa de sedes J&P y aprobación de tiendas externas. |
| **Catálogo Maestro** | `presentation/views/admin/CategoryManagementView.tsx` | CRUD de rubros y precios base del sistema. |
| **Centro de Denuncias** | `presentation/views/admin/IncidentsReportsView.tsx` | Arbitraje de reportes de cobro abusivo, retrasos o acoso. |
| **Cuadro de Mando BI** | `presentation/views/admin/AdminOverviewView.tsx` | Gráficas analíticas de cancelaciones y demanda por zona. |

---

## 🗄️ Tablas y Vistas Involucradas

1. **`Usuario`**: Actualización de `estado_revision_admin`, `motivo_rechazo_admin`, `revisado_por_admin_id`.
2. **`CertificadoTecnico`**: Aprobación de documentos adjuntos (`estado_revision`).
3. **`Sucursal`**: Creación de sedes J&P y aprobación de tiendas externas (`estado_aprobacion`).
4. **`Categoria`** & **`Especialidad`**: Tarifas base de referencia.
5. **`PenalizacionCancelacion`** & **`ReporteIncidencia`**: Auditoría de conducta.
6. **Vistas SQL:** `vw_admin_resumen_tecnicos` y `vw_admin_metricas_servicios`.

---

## 📡 Contratos de API REST

> **Seguridad:** Todos los endpoints de este módulo exigen estrictamente:  
> `router.use(requireAuth, requireRole('admin'));`

---

### 1. `GET /api/admin/technicians` (Bandeja de Acreditación)
- **Query Params:**
  - `status` (`'PENDIENTE'`, `'APROBADO'`, `'RECHAZADO'`)
  - `prestigio` (`'ALTO_PRESTIGIO'`, `'OTRO_INSTITUTO'`, `'EMPIRICO_SIN_CERTIFICADO'`)
- **Respuesta (`200 OK`):**
```json
{
  "success": true,
  "data": {
    "tecnicos": [
      {
        "tecnico_id": 2,
        "usuario_id": 8,
        "nombre_completo": "Carlos Mendoza",
        "correo": "carlos.senati@gmail.com",
        "telefono": "+51 912 345 678",
        "documento_entidad": "45892014",
        "foto_di_frontal_url": "https://cdn.jyp.pe/dni/carlos_front.jpg",
        "foto_di_dorsal_url": "https://cdn.jyp.pe/dni/carlos_back.jpg",
        "nivel_prestigio_academico": "ALTO_PRESTIGIO",
        "explicacion_experiencia": null,
        "estado_revision_admin": "PENDIENTE",
        "certificados": [
          {
            "id": 14,
            "titulo": "Técnico en Soporte y Mantenimiento de Equipos de Cómputo",
            "institucion": "SENATI",
            "documento_url": "https://cdn.jyp.pe/certs/carlos_senati.pdf",
            "estado_revision": "PENDIENTE"
          }
        ]
      }
    ]
  }
}
```

---

### 2. `PUT /api/admin/technicians/:id/verify` (Aprobar / Rechazar Técnico)
- **Path Param:** `id` (ID del técnico)
- **Body:**
```json
{
  "estado": "APROBADO",
  "motivo_rechazo": null
}
```
- **Lógica:**
  - Si es `APROBADO`: actualiza `Usuario.estado_revision_admin = 'APROBADO'`, fija `revisado_por_admin_id = req.user.id`, habilita su recepción de órdenes.
  - Si es `RECHAZADO`: actualiza a `RECHAZADO`, guarda `motivo_rechazo_admin` y notifica al usuario por correo.
- **Respuesta (`200 OK`):**
```json
{
  "success": true,
  "data": {
    "tecnico_id": 2,
    "estado_revision": "APROBADO",
    "mensaje": "Técnico acreditado con éxito. Ya puede recibir trabajos en el radar."
  }
}
```

---

### 3. `POST /api/admin/branches` (Creación Directa de Sede J&P)
- **Body:**
```json
{
  "nombre": "Servicio Técnico J&P — Sede Surco",
  "direccion": "Av. Caminos del Inca 1280",
  "distrito": "Santiago de Surco",
  "telefono": "+51 (01) 271-4890",
  "horario_atencion": "Lun - Sáb: 8:30 AM - 7:30 PM",
  "latitud": -12.1385,
  "longitud": -76.9892,
  "foto_fachada_url": "https://cdn.jyp.pe/sedes/surco_fachada.jpg"
}
```
- **Lógica:**
  - Inserta en `Sucursal` con `tipo_sucursal = 'PROPIA_JYP'` y `estado_aprobacion = 'APROBADO'` inmediatamente, sin colas de revisión.
- **Respuesta (`201 Created`):**
```json
{
  "success": true,
  "data": {
    "sucursal_id": 4,
    "nombre": "Servicio Técnico J&P — Sede Surco",
    "tipo": "PROPIA_JYP",
    "mensaje": "Sede oficial creada e inaugurada en el mapa."
  }
}
```

---

### 4. `GET /api/admin/dashboard-metrics` (Business Intelligence)
- **Respuesta (`200 OK`):**
```json
{
  "success": true,
  "data": {
    "resumen_global": {
      "total_servicios_completados": 1420,
      "tasa_cancelacion_general": "4.2%",
      "tecnicos_activos": 86,
      "tiendas_afiliadas": 12,
      "volumen_ventas_culqi_pen": 48290.00
    },
    "demanda_por_distrito": [
      { "distrito": "Miraflores", "total_servicios": 412 },
      { "distrito": "San Isidro", "total_servicios": 305 },
      { "distrito": "Surco", "total_servicios": 289 },
      { "distrito": "San Miguel", "total_servicios": 194 }
    ],
    "cancelaciones_por_motivo": [
      { "motivo": "Demora en llegada del especialista", "total": 24 },
      { "motivo": "Solución imprevista por el cliente", "total": 18 },
      { "motivo": "Precio acordado no respetado en sitio", "total": 6 }
    ]
  }
}
```

---

[← Módulo 06 — Ratings](./06_MODULO_RATINGS_PENALIZACIONES.md) | [Índice de Backend](./README.md) | [Siguiente: Módulo 08 — Notificaciones & Wallet →](./08_MODULO_NOTIFICACIONES_WALLET.md)
