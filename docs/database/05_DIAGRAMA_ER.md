# Diagrama Entidad-Relación — Servicio Técnico J&P

> **Fuente analizada:** `base_de_datos/Servicio_tecnico.sql` (DDL v2, octubre 2026),
> `base_de_datos/data_pruebas.sql` (solo datos, no define estructura) y
> `base_de_datos/migrations/001_culqi_payment_logs.sql` (migración idempotente).
> **Schema:** `servicio_tecnico` · **Motor:** MySQL 8 / InnoDB · **Collation:** `utf8mb4_unicode_ci`

---

## 1. Resumen del análisis

| Concepto | Cantidad | Detalle |
| :--- | ---: | :--- |
| Tablas | **31** | 29 numeradas + `MensajeChatLectura` (16.1) + `payment_logs` (21.1) |
| Claves foráneas declaradas | **60** | 57 *inline* + 3 diferidas al final del DDL |
| Restricciones `CHECK` | **4** | `chk_oferta_un_oferente`, `chk_chat_origen`, `chk_resena_puntuacion`, `chk_resena_destino` |
| Vistas analíticas | **6** | No son entidades: se listan al final |
| Relaciones N:M | **1** | `Resena` ↔ `ResenaEtiqueta` vía `ResenaEtiquetaDetalle` |
| Relaciones 1:1 | **5** | `Usuario↔Cliente`, `Usuario↔Tecnico`, `Solicitud↔ChatSala`, `Pedido↔ChatSala`, `Pedido↔Comprobante` |
| Autorreferencias | **1** | `Usuario.revisado_por_admin_id → Usuario.id` |
| Relaciones lógicas sin FK | **2** | `payment_logs.Pedido_id` y `Notificacion.referencia_id` (polimórfica) |

> **Nota:** `data_pruebas.sql` no crea ni altera tablas; solo inserta en 25 de las 31 tablas.
> La migración `001_culqi_payment_logs.sql` añade la columna `Pedido.qr_data` y la tabla
> `payment_logs`, ambas ya incorporadas al DDL v2.

### Convenciones del diagrama

| Símbolo Mermaid | Significado | Uso en este modelo |
| :--- | :--- | :--- |
| `\|\|` | exactamente 1 (obligatorio) | FK `NOT NULL` |
| `o\|` | 0 o 1 (opcional) | FK `NULL` o `UNIQUE` |
| `o{` | 0 o muchos | Cardinalidad máxima del lado hijo |
| `\|{` | 1 o muchos | — (no se usa) |
| `──` | relación identificativa / FK declarada | 60 FK reales |
| `··` | relación no identificativa / solo lógica | `payment_logs`, referencia polimórfica |

Los atributos muestran `PK`, `FK` y `UK` (unicidad). La columna calculada
`calificacion_efectiva` se marca como generada (`GENERATED`) en el diagrama físico.

---

## 2. Diagrama ER global (entidades, claves y cardinalidad)

Vista completa del modelo. Por legibilidad solo se muestran las claves; el detalle
campo por campo está en los diagramas por dominio (sección 3).

```mermaid
erDiagram
    %% ---------- Dominio 1: usuarios, roles y acreditación ----------
    Usuario {
        INT id PK
        VARCHAR correo UK
        INT revisado_por_admin_id FK
    }
    Cliente {
        INT id PK
        INT Usuario_id FK, UK
    }
    CodigoValidacion {
        INT id PK
        INT Usuario_id FK
    }
    Sucursal {
        INT id PK
        INT Usuario_id FK
        INT revisado_por_admin_id FK
    }
    Tecnico {
        INT id PK
        INT Usuario_id FK, UK
        INT Sucursal_id FK
    }
    CertificadoTecnico {
        INT id PK
        INT Tecnico_id FK
        INT revisado_por_admin_id FK
    }

    %% ---------- Dominio 2: catálogo técnico y algoritmo ----------
    Categoria {
        INT id PK
    }
    Especialidad {
        INT id PK
        INT Categoria_id FK
    }
    TarifaTecnicoServicio {
        INT id PK
        INT Tecnico_id FK
        INT Especialidad_id FK
    }
    ReferenciaPrecioMercado {
        INT id PK
        INT Especialidad_id FK
    }
    CategoriaProducto {
        INT id PK
        VARCHAR codigo UK
    }

    %% ---------- Dominio 3: solicitudes inDrive ----------
    Ubicaciones {
        INT id PK
        INT Cliente_id FK
    }
    SolicitudServicio {
        INT id PK
        INT Cliente_id FK
        INT Categoria_id FK
        INT Especialidad_id FK
        INT Sucursal_id FK
        INT Tecnico_id FK
        INT Ubicacion_id FK
        INT cancelado_por_usuario_id FK
    }
    Imagen_Solicitud {
        INT id PK
        INT SolicitudServicio_id FK
    }
    OfertasTecnico {
        INT id PK
        INT SolicitudServicio_id FK
        INT Tecnico_id FK
        INT Sucursal_id FK
    }

    %% ---------- Dominio 4: comunicación, calidad y seguridad ----------
    ChatSala {
        INT id PK
        INT SolicitudServicio_id FK, UK
        INT Cliente_id FK
        INT Tecnico_id FK
        INT Sucursal_id FK
        INT Pedido_id FK, UK
    }
    MensajeChat {
        INT id PK
        INT ChatSala_id FK
        INT remitente_id FK
    }
    MensajeChatLectura {
        INT id PK
        INT MensajeChat_id FK
        INT Usuario_id FK
    }
    Resena {
        INT id PK
        INT SolicitudServicio_id FK
        INT Sucursal_id FK
        INT Producto_id FK
        INT de_usuario_id FK
        INT para_usuario_id FK
    }
    ResenaEtiqueta {
        INT id PK
        VARCHAR nombre UK
    }
    ResenaEtiquetaDetalle {
        INT Resena_id PK, FK
        INT ResenaEtiqueta_id PK, FK
    }
    PenalizacionCancelacion {
        INT id PK
        INT Usuario_id FK
        INT SolicitudServicio_id FK
    }
    ReporteIncidencia {
        INT id PK
        INT denunciante_id FK
        INT denunciado_id FK
        INT SolicitudServicio_id FK
        INT revisado_por_admin_id FK
    }

    %% ---------- Dominio 5: e-commerce y Culqi ----------
    Producto {
        INT id PK
        INT Sucursal_id FK
        INT CategoriaProducto_id FK
        VARCHAR sku UK
    }
    Pedido {
        INT id PK
        VARCHAR numero_pedido UK
        INT comprador_id FK
        INT Sucursal_id FK
    }
    payment_logs {
        INT id PK
        INT Pedido_id
    }
    DetallePedido {
        INT id PK
        INT Pedido_id FK
        INT Producto_id FK
    }
    Comprobante {
        INT id PK
        INT Pedido_id FK, UK
    }

    %% ---------- Dominio 6: billetera, retiros y notificaciones ----------
    Notificacion {
        INT id PK
        INT Usuario_id FK
    }
    MovimientoBilletera {
        INT id PK
        INT Tecnico_id FK
        INT SolicitudServicio_id FK
        INT Pedido_id FK
    }
    SolicitudRetiro {
        INT id PK
        INT Tecnico_id FK
        INT revisado_por_admin_id FK
    }

    %% ===== 60 relaciones declaradas en el DDL =====
    %% Usuarios
    Usuario |o--o{ Usuario : "revisa como admin"
    Usuario ||--o| Cliente : "se registra como"
    Usuario ||--o{ CodigoValidacion : "recibe código"
    Usuario |o--o{ Sucursal : "administra"
    Usuario |o--o{ Sucursal : "revisa aprobación"
    Usuario ||--o| Tecnico : "se registra como"
    Usuario |o--o{ CertificadoTecnico : "revisa certificado"
    Sucursal |o--o{ Tecnico : "adscribe empleado"

    %% Acreditación y algoritmo
    Tecnico ||--o{ CertificadoTecnico : "acredita con"
    Categoria ||--o{ Especialidad : "agrupa"
    Tecnico ||--o{ TarifaTecnicoServicio : "declara tarifa"
    Especialidad ||--o{ TarifaTecnicoServicio : "es tarifada en"
    Especialidad ||--o{ ReferenciaPrecioMercado : "tiene benchmark"

    %% Solicitudes de servicio
    Cliente ||--o{ Ubicaciones : "guarda dirección"
    Cliente ||--o{ SolicitudServicio : "publica"
    Categoria ||--o{ SolicitudServicio : "clasifica"
    Especialidad |o--o{ SolicitudServicio : "detalla"
    Sucursal |o--o{ SolicitudServicio : "recibe / asigna"
    Tecnico |o--o{ SolicitudServicio : "atiende"
    Ubicaciones |o--o{ SolicitudServicio : "usa como domicilio"
    Usuario |o--o{ SolicitudServicio : "cancela"
    SolicitudServicio ||--o{ Imagen_Solicitud : "adjunta"
    SolicitudServicio ||--o{ OfertasTecnico : "recibe"
    Tecnico |o--o{ OfertasTecnico : "oferta como técnico"
    Sucursal |o--o{ OfertasTecnico : "oferta como tienda"

    %% Chat, reseñas y seguridad
    SolicitudServicio |o--o| ChatSala : "abre sala"
    Pedido |o--o| ChatSala : "abre sala"
    Cliente ||--o{ ChatSala : "participa"
    Tecnico |o--o{ ChatSala : "participa"
    Sucursal |o--o{ ChatSala : "atiende"
    ChatSala ||--o{ MensajeChat : "contiene"
    Usuario ||--o{ MensajeChat : "envía"
    MensajeChat ||--o{ MensajeChatLectura : "registra lectura"
    Usuario ||--o{ MensajeChatLectura : "lee"
    SolicitudServicio |o--o{ Resena : "es calificada"
    Sucursal |o--o{ Resena : "es calificada"
    Producto |o--o{ Resena : "es calificado"
    Usuario ||--o{ Resena : "emite"
    Usuario |o--o{ Resena : "recibe"
    Resena ||--o{ ResenaEtiquetaDetalle : "tiene etiqueta"
    ResenaEtiqueta ||--o{ ResenaEtiquetaDetalle : "se aplica en"
    Usuario ||--o{ PenalizacionCancelacion : "recibe sanción"
    SolicitudServicio ||--o{ PenalizacionCancelacion : "origina sanción"
    Usuario ||--o{ ReporteIncidencia : "denuncia"
    Usuario ||--o{ ReporteIncidencia : "es denunciado"
    Usuario |o--o{ ReporteIncidencia : "resuelve"
    SolicitudServicio |o--o{ ReporteIncidencia : "contextualiza"

    %% E-commerce
    Sucursal ||--o{ Producto : "vende"
    CategoriaProducto |o--o{ Producto : "clasifica"
    Usuario ||--o{ Pedido : "realiza compra"
    Sucursal ||--o{ Pedido : "expende"
    Pedido ||--o{ DetallePedido : "incluye"
    Producto ||--o{ DetallePedido : "aparece en"
    Pedido ||--o| Comprobante : "emite"
    Pedido |o..o{ payment_logs : "audita respuestas (sin FK)"

    %% Billetera y notificaciones
    Usuario ||--o{ Notificacion : "recibe"
    Tecnico ||--o{ MovimientoBilletera : "registra movimiento"
    SolicitudServicio |o--o{ MovimientoBilletera : "genera ingreso"
    Pedido |o--o{ MovimientoBilletera : "genera ingreso"
    Tecnico ||--o{ SolicitudRetiro : "solicita retiro"
    Usuario |o--o{ SolicitudRetiro : "aprueba retiro"
```

**Fuente editable para exportar a PNG/SVG:** [`diagrama_er.mmd`](./diagrama_er.mmd)

---

## 3. Diagramas físicos por dominio (todos los atributos)

### 3.1 Usuarios, roles, sucursales y acreditación

```mermaid
erDiagram
    Usuario {
        INT id PK
        VARCHAR correo UK
        VARCHAR clave
        ENUM rol
        VARCHAR nombre_completo
        DATE f_nacimiento
        VARCHAR telefono
        VARCHAR direccion "nullable"
        VARCHAR distrito "nullable"
        ENUM tipo_di
        VARCHAR documento_entidad
        VARCHAR foto_di_frontal_url "nullable"
        VARCHAR foto_di_dorsal_url "nullable"
        VARCHAR avatar_url "nullable"
        TINYINT modo_oscuro
        DECIMAL calificacion_promedio
        INT total_calificaciones
        INT total_cancelaciones
        DECIMAL puntos_penalizacion
        DECIMAL calificacion_efectiva "GENERATED - promedio menos penalización"
        DECIMAL latitud "nullable"
        DECIMAL longitud "nullable"
        TINYINT es_verificado
        ENUM estado_revision_admin
        TEXT motivo_rechazo_admin "nullable"
        INT revisado_por_admin_id FK "nullable - autorreferencia"
        TINYINT estado
        TIMESTAMP creado_en
    }
    Cliente {
        INT id PK
        INT Usuario_id FK, UK
    }
    CodigoValidacion {
        INT id PK
        INT Usuario_id FK
        VARCHAR codigo
        ENUM tipo
        DATETIME expiracion
        TINYINT es_valido
        INT intentos
        DATETIME reenviado_en "nullable"
        TIMESTAMP creado_en
    }
    Sucursal {
        INT id PK
        INT Usuario_id FK "nullable"
        VARCHAR nombre
        ENUM tipo_sucursal
        VARCHAR ruc "nullable"
        VARCHAR direccion
        VARCHAR distrito
        VARCHAR telefono
        VARCHAR horario_atencion
        DECIMAL latitud
        DECIMAL longitud
        DECIMAL calificacion
        VARCHAR imagen_url "nullable"
        VARCHAR foto_fachada_url "nullable"
        VARCHAR licencia_funcionamiento_url "nullable"
        ENUM estado_aprobacion
        INT revisado_por_admin_id FK "nullable"
        TEXT motivo_rechazo "nullable"
        TINYINT acepta_culqi_online
        TINYINT acepta_contraentrega
        TINYINT acepta_recojo_tienda
        DECIMAL costo_envio_base
        VARCHAR culqi_public_key "nullable"
        VARCHAR culqi_merchant_code "nullable"
        TINYINT culqi_habilitado
        VARCHAR qr_url "nullable"
        INT total_resenas
        TINYINT esta_abierta
        TIMESTAMP creado_en
    }
    Tecnico {
        INT id PK
        INT Usuario_id FK, UK
        INT Sucursal_id FK "nullable"
        ENUM tipo_vinculo
        ENUM nivel_prestigio_academico
        MEDIUMTEXT explicacion_experiencia "nullable"
        TINYINT disponible
        INT radio_cobertura_km
        DECIMAL saldo_billetera
        DECIMAL comision_pendiente
        DECIMAL ganancias_totales
        INT total_servicios_completados
        INT total_ofertas_enviadas
        INT total_ofertas_aceptadas
        INT total_entregas_a_tiempo
        TIMESTAMP creado_en
    }
    CertificadoTecnico {
        INT id PK
        INT Tecnico_id FK
        VARCHAR titulo
        VARCHAR institucion
        ENUM nivel_prestigio
        TINYINT es_institucion_reconocida
        VARCHAR documento_url
        DATE fecha_emision "nullable"
        ENUM estado_revision
        INT revisado_por_admin_id FK "nullable"
        TEXT motivo_rechazo "nullable"
        TIMESTAMP creado_en
    }
    Usuario |o--o{ Usuario : "revisa como admin"
    Usuario ||--o| Cliente : "1:1"
    Usuario ||--o{ CodigoValidacion : "emite"
    Usuario |o--o{ Sucursal : "administra"
    Usuario |o--o{ Sucursal : "revisa"
    Usuario ||--o| Tecnico : "1:1"
    Sucursal |o--o{ Tecnico : "adscribe"
    Tecnico ||--o{ CertificadoTecnico : "acredita"
    Usuario |o--o{ CertificadoTecnico : "revisa"
```

### 3.2 Catálogo técnico y algoritmo de cotización

```mermaid
erDiagram
    Categoria {
        INT id PK
        VARCHAR nombre
        VARCHAR descripcion "nullable"
        DECIMAL precio_base
        VARCHAR icono "nullable"
        TINYINT estado
    }
    Especialidad {
        INT id PK
        INT Categoria_id FK
        VARCHAR nombre
        VARCHAR descripcion "nullable"
        DECIMAL precio_referencial_mercado
        INT tiempo_estimado_minutos
        TINYINT estado
    }
    TarifaTecnicoServicio {
        INT id PK
        INT Tecnico_id FK
        INT Especialidad_id FK
        DECIMAL precio_base_tecnico
        INT tiempo_estimado_minutos
        INT anios_experiencia
        TINYINT activo
    }
    ReferenciaPrecioMercado {
        INT id PK
        INT Especialidad_id FK
        DECIMAL precio_promedio_mercado
        VARCHAR fuente_referencia
        TIMESTAMP fecha_actualizacion
    }
    Categoria ||--o{ Especialidad : "agrupa"
    Tecnico ||--o{ TarifaTecnicoServicio : "declara (UK por par)"
    Especialidad ||--o{ TarifaTecnicoServicio : "tarifa por"
    Especialidad ||--o{ ReferenciaPrecioMercado : "benchmark"
```

### 3.3 Solicitudes de servicio (flujo inDrive)

```mermaid
erDiagram
    Ubicaciones {
        INT id PK
        INT Cliente_id FK
        VARCHAR etiqueta
        VARCHAR direccion
        VARCHAR distrito "nullable"
        VARCHAR referencia "nullable"
        DECIMAL latitud "nullable"
        DECIMAL longitud "nullable"
        TINYINT es_principal
    }
    SolicitudServicio {
        INT id PK
        INT Cliente_id FK
        INT Categoria_id FK
        INT Especialidad_id FK "nullable"
        ENUM tipo_solicitud
        INT Sucursal_id FK "nullable"
        INT Tecnico_id FK "nullable"
        INT Ubicacion_id FK "nullable"
        VARCHAR titulo
        MEDIUMTEXT descripcion
        VARCHAR dispositivo_tipo "nullable"
        VARCHAR dispositivo_marca_modelo "nullable"
        ENUM prioridad
        DECIMAL latitud "nullable"
        DECIMAL longitud "nullable"
        VARCHAR direccion_texto "nullable"
        VARCHAR distrito "nullable"
        ENUM modalidad
        VARCHAR franja_horaria "nullable"
        TEXT notas_tecnicas "nullable"
        DECIMAL precio_estimado_sistema
        DECIMAL precio_minimo_permitido
        DECIMAL precio_maximo_permitido
        DECIMAL presupuesto_inicial_cliente
        DECIMAL precio_final_acordado "nullable"
        ENUM estado
        DATE fecha_solicitud
        ENUM turno_hora_solicitud
        DATETIME fecha_programada "nullable"
        DATETIME hora_en_camino "nullable"
        DATETIME hora_llegada_punto "nullable"
        INT tiempo_espera_minutos
        DATETIME hora_inicio_trabajo "nullable"
        JSON confirmaciones_inicio "nullable"
        TINYINT recordatorio_enviado
        TINYINT recordatorio_24h_enviado
        DATETIME fecha_completada "nullable"
        INT duracion_real_min "nullable"
        TINYINT chat_habilitado
        ENUM metodo_pago_servicio
        MEDIUMTEXT motivo_cancelacion "nullable"
        ENUM motivo_cancelacion_codigo "nullable"
        VARCHAR cancelado_por_rol "nullable"
        INT cancelado_por_usuario_id FK "nullable"
        TIMESTAMP creado_en
    }
    Imagen_Solicitud {
        INT id PK
        INT SolicitudServicio_id FK
        VARCHAR url_imagen
    }
    OfertasTecnico {
        INT id PK
        INT SolicitudServicio_id FK
        ENUM ofertado_por_tipo
        INT Tecnico_id FK "nullable - XOR con Sucursal_id"
        INT Sucursal_id FK "nullable - XOR con Tecnico_id"
        MEDIUMTEXT descripcion_oferta
        DECIMAL precio_oferta
        TINYINT es_contrapropuesta
        VARCHAR tiempo_estimado_llegada "nullable"
        ENUM estado
        TIMESTAMP creado_en
    }
    Cliente ||--o{ Ubicaciones : "guarda"
    Cliente ||--o{ SolicitudServicio : "publica"
    Categoria ||--o{ SolicitudServicio : "clasifica"
    Especialidad |o--o{ SolicitudServicio : "detalla"
    Sucursal |o--o{ SolicitudServicio : "recibe"
    Tecnico |o--o{ SolicitudServicio : "atiende"
    Ubicaciones |o--o{ SolicitudServicio : "domicilio"
    Usuario |o--o{ SolicitudServicio : "cancela"
    SolicitudServicio ||--o{ Imagen_Solicitud : "adjunta"
    SolicitudServicio ||--o{ OfertasTecnico : "recibe"
    Tecnico |o--o{ OfertasTecnico : "oferta"
    Sucursal |o--o{ OfertasTecnico : "oferta"
```

### 3.4 Chat, reseñas, penalizaciones e incidencias

```mermaid
erDiagram
    ChatSala {
        INT id PK
        INT SolicitudServicio_id FK, UK "nullable - UK"
        INT Cliente_id FK
        INT Tecnico_id FK "nullable"
        INT Sucursal_id FK "nullable"
        INT Pedido_id FK, UK "nullable - UK"
        TINYINT esta_activa
        TIMESTAMP creado_en
    }
    MensajeChat {
        INT id PK
        INT ChatSala_id FK
        INT remitente_id FK
        TEXT contenido
        VARCHAR adjunto_url "nullable"
        DECIMAL latitud "nullable"
        DECIMAL longitud "nullable"
        ENUM tipo
        TINYINT leido
        TIMESTAMP creado_en
    }
    MensajeChatLectura {
        INT id PK
        INT MensajeChat_id FK, UK
        INT Usuario_id FK
        DATETIME leido_en
    }
    Resena {
        INT id PK
        ENUM tipo_resena
        INT SolicitudServicio_id FK "nullable - según tipo"
        INT Sucursal_id FK "nullable - según tipo"
        INT Producto_id FK "nullable - según tipo"
        INT de_usuario_id FK
        INT para_usuario_id FK "nullable"
        INT puntuacion "CHECK 1..5"
        TEXT comentario "nullable"
        TIMESTAMP creado_en
    }
    ResenaEtiqueta {
        INT id PK
        VARCHAR nombre UK
        TINYINT estado
    }
    ResenaEtiquetaDetalle {
        INT Resena_id PK, FK
        INT ResenaEtiqueta_id PK, FK
    }
    PenalizacionCancelacion {
        INT id PK
        INT Usuario_id FK
        INT SolicitudServicio_id FK
        TEXT motivo
        DECIMAL penalizacion_puntos
        TIMESTAMP creado_en
    }
    ReporteIncidencia {
        INT id PK
        INT denunciante_id FK
        INT denunciado_id FK
        INT SolicitudServicio_id FK "nullable"
        ENUM tipo_incidencia
        MEDIUMTEXT descripcion
        VARCHAR evidencia_url "nullable"
        ENUM estado_resolucion
        TEXT resolucion_admin "nullable"
        INT revisado_por_admin_id FK "nullable"
        TIMESTAMP creado_en
    }
    SolicitudServicio |o--o| ChatSala : "abre"
    Pedido |o--o| ChatSala : "abre"
    Cliente ||--o{ ChatSala : "participa"
    Tecnico |o--o{ ChatSala : "participa"
    Sucursal |o--o{ ChatSala : "atiende"
    ChatSala ||--o{ MensajeChat : "contiene"
    Usuario ||--o{ MensajeChat : "envía"
    MensajeChat ||--o{ MensajeChatLectura : "lectura por usuario"
    Usuario ||--o{ MensajeChatLectura : "lee"
    SolicitudServicio |o--o{ Resena : "servicio"
    Sucursal |o--o{ Resena : "sucursal"
    Producto |o--o{ Resena : "producto"
    Usuario ||--o{ Resena : "autor"
    Usuario |o--o{ Resena : "destinatario"
    Resena ||--o{ ResenaEtiquetaDetalle : "N:M"
    ResenaEtiqueta ||--o{ ResenaEtiquetaDetalle : "N:M"
    Usuario ||--o{ PenalizacionCancelacion : "sancionado"
    SolicitudServicio ||--o{ PenalizacionCancelacion : "origina"
    Usuario ||--o{ ReporteIncidencia : "denunciante"
    Usuario ||--o{ ReporteIncidencia : "denunciado"
    Usuario |o--o{ ReporteIncidencia : "revisor"
    SolicitudServicio |o--o{ ReporteIncidencia : "contexto"
```

### 3.5 E-commerce y pasarela Culqi

```mermaid
erDiagram
    CategoriaProducto {
        INT id PK
        VARCHAR codigo UK
        VARCHAR nombre
        VARCHAR icono "nullable"
        TINYINT estado
    }
    Producto {
        INT id PK
        INT Sucursal_id FK
        INT CategoriaProducto_id FK "nullable"
        VARCHAR nombre
        VARCHAR categoria
        DECIMAL precio
        DECIMAL precio_original "nullable"
        DECIMAL precio_costo
        INT stock
        INT alerta_stock_min
        VARCHAR sku UK "compuesto con Sucursal_id"
        VARCHAR imagen_url "nullable"
        TEXT descripcion "nullable"
        JSON especificaciones "nullable"
        VARCHAR marca "nullable"
        INT garantia_meses
        TINYINT destacado
        DECIMAL calificacion_promedio
        INT total_valoraciones
        TINYINT estado
        TIMESTAMP creado_en
    }
    Pedido {
        INT id PK
        VARCHAR numero_pedido UK
        INT comprador_id FK
        INT Sucursal_id FK
        DECIMAL subtotal
        DECIMAL igv
        DECIMAL costo_envio
        DECIMAL descuento
        DECIMAL total
        CHAR moneda
        ENUM tipo_entrega
        VARCHAR direccion_entrega "nullable"
        VARCHAR distrito_entrega "nullable"
        VARCHAR referencia_entrega "nullable"
        DECIMAL latitud_entrega "nullable"
        DECIMAL longitud_entrega "nullable"
        ENUM metodo_pago
        VARCHAR culqi_charge_id "nullable"
        VARCHAR culqi_status "nullable"
        TEXT qr_data "nullable"
        ENUM estado
        DATETIME hora_pago "nullable"
        DATETIME hora_preparacion "nullable"
        DATETIME hora_listo_recojo "nullable"
        DATETIME hora_despacho_camino "nullable"
        DATETIME hora_llegada_punto_entrega "nullable"
        DATETIME hora_confirmacion_entrega "nullable"
        TEXT motivo_cancelacion "nullable"
        TIMESTAMP creado_en
    }
    payment_logs {
        INT id PK
        INT Pedido_id "SIN FK - solo índice"
        VARCHAR numero_pedido "nullable - SIN FK"
        VARCHAR payment_method
        VARCHAR culqi_charge_id "nullable"
        DECIMAL amount
        CHAR currency
        VARCHAR status
        TEXT error_message "nullable"
        JSON raw_response "nullable"
        TIMESTAMP creado_en
    }
    DetallePedido {
        INT id PK
        INT Pedido_id FK
        INT Producto_id FK
        INT cantidad
        DECIMAL precio_unitario
        DECIMAL subtotal
    }
    Comprobante {
        INT id PK
        INT Pedido_id FK, UK
        ENUM tipo
        VARCHAR serie
        VARCHAR numero
        VARCHAR ruc_cliente "nullable"
        VARCHAR razon_social "nullable"
        DECIMAL monto_total
        DECIMAL igv
        CHAR moneda
        VARCHAR url_pdf "nullable"
        VARCHAR url_xml "nullable"
        ENUM estado_sunat
        TIMESTAMP creado_en
    }
    CategoriaProducto |o--o{ Producto : "clasifica"
    Sucursal ||--o{ Producto : "vende"
    Usuario ||--o{ Pedido : "compra"
    Sucursal ||--o{ Pedido : "expende"
    Pedido ||--o{ DetallePedido : "incluye"
    Producto ||--o{ DetallePedido : "detallado en"
    Pedido ||--o| Comprobante : "emite"
    Pedido |o..o{ payment_logs : "auditoría lógica"
```

### 3.6 Billetera del técnico, retiros y notificaciones

```mermaid
erDiagram
    Notificacion {
        INT id PK
        INT Usuario_id FK
        VARCHAR titulo
        TEXT mensaje
        ENUM tipo
        ENUM referencia_tipo "nullable - polimórfica"
        INT referencia_id "nullable - SIN FK"
        VARCHAR url_accion "nullable"
        TINYINT leido
        DATETIME leido_en "nullable"
        TIMESTAMP creado_en
    }
    MovimientoBilletera {
        INT id PK
        INT Tecnico_id FK
        INT SolicitudServicio_id FK "nullable"
        INT Pedido_id FK "nullable"
        ENUM tipo_movimiento
        DECIMAL monto "negativo para débitos"
        DECIMAL saldo_resultante
        ENUM metodo_pago "nullable"
        ENUM estado
        VARCHAR descripcion
        TIMESTAMP creado_en
    }
    SolicitudRetiro {
        INT id PK
        INT Tecnico_id FK
        DECIMAL monto
        ENUM metodo_retiro
        VARCHAR cuenta_destino
        VARCHAR titular_cuenta
        ENUM estado
        TEXT motivo_rechazo "nullable"
        INT revisado_por_admin_id FK "nullable"
        TIMESTAMP creado_en
        DATETIME procesado_en "nullable"
    }
    Usuario ||--o{ Notificacion : "recibe"
    Tecnico ||--o{ MovimientoBilletera : "registra"
    SolicitudServicio |o--o{ MovimientoBilletera : "genera"
    Pedido |o--o{ MovimientoBilletera : "genera"
    Tecnico ||--o{ SolicitudRetiro : "solicita"
    Usuario |o--o{ SolicitudRetiro : "aprueba"
```

---

## 4. Matriz de relaciones (claves foráneas)

`Hijo.columna → Padre.columna` · **C** = cardinalidad padre→hijo · **On delete** según DDL.
Todas usan `ON UPDATE CASCADE` salvo las marcadas con `RESTRICT`.

| # | Hijo → Padre | C | On delete | Flag |
| ---: | :--- | :---: | :--- | :--- |
| 1 | `Usuario.revisado_por_admin_id → Usuario.id` | 0:N | `SET NULL` | Autorreferencia |
| 2 | `Cliente.Usuario_id → Usuario.id` | 1:1 | `CASCADE` | UK |
| 3 | `CodigoValidacion.Usuario_id → Usuario.id` | 1:N | `CASCADE` | — |
| 4 | `Sucursal.Usuario_id → Usuario.id` | 0:N | `SET NULL` | — |
| 5 | `Sucursal.revisado_por_admin_id → Usuario.id` | 0:N | `SET NULL` | Revisor admin |
| 6 | `Tecnico.Usuario_id → Usuario.id` | 1:1 | `CASCADE` | UK |
| 7 | `Tecnico.Sucursal_id → Sucursal.id` | 0:N | `SET NULL` | Empleado de tienda |
| 8 | `CertificadoTecnico.Tecnico_id → Tecnico.id` | 1:N | `CASCADE` | — |
| 9 | `CertificadoTecnico.revisado_por_admin_id → Usuario.id` | 0:N | `SET NULL` | Revisor admin |
| 10 | `Especialidad.Categoria_id → Categoria.id` | 1:N | `CASCADE` | — |
| 11 | `TarifaTecnicoServicio.Tecnico_id → Tecnico.id` | 1:N | `CASCADE` | UK compuesto (11,12) |
| 12 | `TarifaTecnicoServicio.Especialidad_id → Especialidad.id` | 1:N | `CASCADE` | UK compuesto (11,12) |
| 13 | `ReferenciaPrecioMercado.Especialidad_id → Especialidad.id` | 1:N | `CASCADE` | — |
| 14 | `Ubicaciones.Cliente_id → Cliente.id` | 1:N | `CASCADE` | — |
| 15 | `SolicitudServicio.Cliente_id → Cliente.id` | 1:N | `RESTRICT` | — |
| 16 | `SolicitudServicio.Categoria_id → Categoria.id` | 1:N | `RESTRICT` | — |
| 17 | `SolicitudServicio.Especialidad_id → Especialidad.id` | 0:N | `SET NULL` | — |
| 18 | `SolicitudServicio.Sucursal_id → Sucursal.id` | 0:N | `SET NULL` | — |
| 19 | `SolicitudServicio.Tecnico_id → Tecnico.id` | 0:N | `SET NULL` | — |
| 20 | `SolicitudServicio.Ubicacion_id → Ubicaciones.id` | 0:N | `SET NULL` | — |
| 21 | `SolicitudServicio.cancelado_por_usuario_id → Usuario.id` | 0:N | `SET NULL` | — |
| 22 | `Imagen_Solicitud.SolicitudServicio_id → SolicitudServicio.id` | 1:N | `CASCADE` | — |
| 23 | `OfertasTecnico.SolicitudServicio_id → SolicitudServicio.id` | 1:N | `CASCADE` | — |
| 24 | `OfertasTecnico.Tecnico_id → Tecnico.id` | 0:N | `CASCADE` | `ON UPDATE RESTRICT` · XOR |
| 25 | `OfertasTecnico.Sucursal_id → Sucursal.id` | 0:N | `CASCADE` | `ON UPDATE RESTRICT` · XOR |
| 26 | `ChatSala.SolicitudServicio_id → SolicitudServicio.id` | 0:1 | `CASCADE` | `ON UPDATE RESTRICT` · UK |
| 27 | `ChatSala.Cliente_id → Cliente.id` | 1:N | `CASCADE` | — |
| 28 | `ChatSala.Tecnico_id → Tecnico.id` | 0:N | `CASCADE` | — |
| 29 | `ChatSala.Sucursal_id → Sucursal.id` | 0:N | `CASCADE` | — |
| 30 | `ChatSala.Pedido_id → Pedido.id` | 0:1 | `CASCADE` | `ON UPDATE RESTRICT` · UK · **diferida** |
| 31 | `MensajeChat.ChatSala_id → ChatSala.id` | 1:N | `CASCADE` | — |
| 32 | `MensajeChat.remitente_id → Usuario.id` | 1:N | `CASCADE` | — |
| 33 | `MensajeChatLectura.MensajeChat_id → MensajeChat.id` | 1:N | `CASCADE` | UK compuesto (33,34) |
| 34 | `MensajeChatLectura.Usuario_id → Usuario.id` | 1:N | `CASCADE` | UK compuesto (33,34) |
| 35 | `Resena.SolicitudServicio_id → SolicitudServicio.id` | 0:N | `CASCADE` | `ON UPDATE RESTRICT` · UK por autor |
| 36 | `Resena.de_usuario_id → Usuario.id` | 1:N | `CASCADE` | — |
| 37 | `Resena.para_usuario_id → Usuario.id` | 0:N | `CASCADE` | — |
| 38 | `Resena.Sucursal_id → Sucursal.id` | 0:N | `CASCADE` | `ON UPDATE RESTRICT` · UK por autor |
| 39 | `Resena.Producto_id → Producto.id` | 0:N | `CASCADE` | `ON UPDATE RESTRICT` · UK · **diferida** |
| 40 | `PenalizacionCancelacion.Usuario_id → Usuario.id` | 1:N | `CASCADE` | — |
| 41 | `PenalizacionCancelacion.SolicitudServicio_id → SolicitudServicio.id` | 1:N | `CASCADE` | — |
| 42 | `ReporteIncidencia.denunciante_id → Usuario.id` | 1:N | `CASCADE` | — |
| 43 | `ReporteIncidencia.denunciado_id → Usuario.id` | 1:N | `CASCADE` | — |
| 44 | `ReporteIncidencia.SolicitudServicio_id → SolicitudServicio.id` | 0:N | `SET NULL` | — |
| 45 | `ReporteIncidencia.revisado_por_admin_id → Usuario.id` | 0:N | `SET NULL` | Revisor admin |
| 46 | `Producto.Sucursal_id → Sucursal.id` | 1:N | `CASCADE` | — |
| 47 | `Producto.CategoriaProducto_id → CategoriaProducto.id` | 0:N | `SET NULL` | **Diferida** |
| 48 | `Pedido.comprador_id → Usuario.id` | 1:N | `CASCADE` | — |
| 49 | `Pedido.Sucursal_id → Sucursal.id` | 1:N | `CASCADE` | — |
| 50 | `DetallePedido.Pedido_id → Pedido.id` | 1:N | `CASCADE` | — |
| 51 | `DetallePedido.Producto_id → Producto.id` | 1:N | `RESTRICT` | — |
| 52 | `Notificacion.Usuario_id → Usuario.id` | 1:N | `CASCADE` | — |
| 53 | `MovimientoBilletera.Tecnico_id → Tecnico.id` | 1:N | `CASCADE` | — |
| 54 | `MovimientoBilletera.SolicitudServicio_id → SolicitudServicio.id` | 0:N | `SET NULL` | — |
| 55 | `MovimientoBilletera.Pedido_id → Pedido.id` | 0:N | `SET NULL` | — |
| 56 | `SolicitudRetiro.Tecnico_id → Tecnico.id` | 1:N | `CASCADE` | — |
| 57 | `SolicitudRetiro.revisado_por_admin_id → Usuario.id` | 0:N | `SET NULL` | Revisor admin |
| 58 | `Comprobante.Pedido_id → Pedido.id` | 1:1 | `CASCADE` | UK (único por pedido) |
| 59 | `ResenaEtiquetaDetalle.Resena_id → Resena.id` | N:M | `CASCADE` | PK compuesta |
| 60 | `ResenaEtiquetaDetalle.ResenaEtiqueta_id → ResenaEtiqueta.id` | N:M | `CASCADE` | PK compuesta |

---

## 5. Particularidades del modelo

1. **Autorreferencia de aprobación.** `Usuario.revisado_por_admin_id` apunta a otro
   `Usuario` con `ON DELETE SET NULL`. El mismo patrón se repite en `Sucursal`,
   `CertificadoTecnico`, `ReporteIncidencia` y `SolicitudRetiro`, todas hacia el
   administrador web (`rol = 'admin'`).

2. **FK diferidas.** Tres relaciones se declaran al final del script porque su destino
   se crea después: `ChatSala.Pedido_id`, `Producto.CategoriaProducto_id` y
   `Resena.Producto_id`. Deben respetarse al recrear el esquema en otro orden.

3. **Integridad condicional (`CHECK`).**
   - `OfertasTecnico`: exactamente uno de `Tecnico_id` / `Sucursal_id` debe ser `NOT NULL`.
   - `ChatSala`: `SolicitudServicio_id` o `Pedido_id` (origen de la sala).
   - `Resena`: el destino debe coincidir con `tipo_resena` (`SERVICIO` / `SUCURSAL` / `PRODUCTO`).
   - `Resena.puntuacion` entre 1 y 5.

4. **References polimórficas sin FK real.**
   - `Notificacion.referencia_tipo` + `referencia_id` apuntan a `SolicitudServicio`,
     `Pedido`, `ChatSala` o `Usuario` según el tipo. No se puede declarar FK; se dibuja punteada.
   - `payment_logs.Pedido_id` / `numero_pedido` solo tienen índice, no FK: es una tabla de
     auditoría que debe sobrevivir incluso si el pedido se elimina. Relación lógica punteada.

5. **Entidades débiles / tablas de puente.** `ResenaEtiquetaDetalle` no tiene `id` propio:
   su PK es compuesta `(Resena_id, ResenaEtiqueta_id)` y materializa la relación N:M.

6. **Unicidad que cambia la cardinalidad.**
   `Cliente.Usuario_id` y `Tecnico.Usuario_id` son `UNIQUE` → relación 1:1 (un usuario
   solo puede tener un perfil de ese rol). `ChatSala.SolicitudServicio_id`,
   `ChatSala.Pedido_id` y `Comprobante.Pedido_id` también son `UNIQUE` → una sala por
   solicitud/pedido y un comprobante por pedido.

7. **Atributo derivado.** `Usuario.calificacion_efectiva` es `STORED GENERATED`:
   `GREATEST(1.00, calificacion_promedio - puntos_penalizacion)`. No es una entidad ni FK.

8. **Borrado en cascada vs. conservación.**
   `SolicitudServicio.Cliente_id` y `Categoria_id` usan `RESTRICT` (histórico intacto),
   mientras que las tablas dependientes (imágenes, ofertas, mensajes, reseñas, sanciones,
   movimientos) usan `CASCADE`. Los revisores y el usuario que cancela usan `SET NULL`.

---

## 6. Vistas analíticas (no son entidades)

| Vista | Entidades que consume |
| :--- | :--- |
| `vw_admin_resumen_tecnicos` | `Tecnico`, `Usuario`, `Sucursal`, `CertificadoTecnico` |
| `vw_admin_metricas_servicios` | `Categoria`, `SolicitudServicio` |
| `vw_tecnico_stats` | `Tecnico`, `Usuario`, `SolicitudServicio`, `Resena`, `OfertasTecnico` |
| `vw_sucursal_resumen` | `Sucursal`, `Tecnico` |
| `vw_admin_demanda_distrito` | `SolicitudServicio` |
| `vw_wallet_resumen` | `Tecnico`, `Usuario`, `MovimientoBilletera` |

---

## 7. Exportar el diagrama

El archivo [`diagrama_er.mmd`](./diagrama_er.mmd) contiene el diagrama global listo para
renderizarlo con [Mermaid CLI](https://github.com/mermaid-js/mermaid-cli):

```bash
npx @mermaid-js/mermaid-cli -i docs/database/diagrama_er.mmd -o docs/database/diagrama_er.svg
npx @mermaid-js/mermaid-cli -i docs/database/diagrama_er.mmd -o docs/database/diagrama_er.png -w 2400
```

También se puede pegar el bloque `mermaid` en <https://mermaid.live> o en el editor de
GitHub para visualizarlo sin instalar nada.
