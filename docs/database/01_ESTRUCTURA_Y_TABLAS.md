# 01. Estructura y Tablas de la Base de Datos
> [← Volver al Índice de Base de Datos](./README.md) | [Siguiente: Diccionario de Datos →](./02_DICCIONARIO_DE_DATOS.md)

---

## 📋 Resumen Cuantitativo del Esquema
- **Total de Tablas DDL:** 30 tablas normalizadas en 3FN (22 base + 8 incorporadas en la **v2**).
- **Total de Vistas Analíticas:** 6 vistas optimizadas para el Dashboard Web.
- **Motor de Almacenamiento:** `InnoDB` con integridad referencial estricta (`ON DELETE CASCADE / SET NULL / RESTRICT`).
- **Codificación:** `utf8mb4` con collation `utf8mb4_unicode_ci` (soporte completo de caracteres latinos y emojis en chats).

> **Novedades v2 (Oct 2026):** se incorporaron `Notificacion`, `MovimientoBilletera`, `SolicitudRetiro`, `Comprobante`, `MensajeChatLectura`, `CategoriaProducto`, `ResenaEtiqueta` y `ResenaEtiquetaDetalle`, además de los campos de agenda, chat, catálogo, Culqi y reputación que consume la UI. El detalle de cada cambio está en [04. Auditoría UI ↔ BD](./04_AUDITORIA_UI_VS_BD.md#8-propuesta-de-modelo-v2-ddl-listo-para-adaptar) y la fuente de verdad ejecutable es `base_de_datos/Servicio_tecnico.sql`.

---

## 1. Dominio de Identidad, Usuarios y Acreditación

### 1.1 `Usuario`
- **Propósito:** Entidad raíz de autenticación y datos comunes para los 4 roles del sistema: `cliente`, `tecnico`, `sucursal` y `admin`.
- **Campos Clave:** `correo`, `clave` (hash bcrypt), `rol`, `nombre_completo`, `f_nacimiento`, `telefono`, `tipo_di`, `documento_entidad`, `foto_di_frontal_url`, `foto_di_dorsal_url`, `avatar_url`, `modo_oscuro`, `calificacion_promedio`, `total_calificaciones`, `total_cancelaciones`, `latitud`, `longitud`, `es_verificado`, `estado_revision_admin`, `motivo_rechazo_admin`, `revisado_por_admin_id`, `estado`.
- **Consumo Mobile:** `screens/auth/login_screen.dart`, `register_client_screen.dart`, `profile_screen.dart`.
- **Consumo Web:** `views/auth/LoginView.tsx`, `views/admin/TechnicianManagementView.tsx`.

### 1.2 `Cliente`
- **Propósito:** Perfil especializado del usuario consumidor de servicios y productos. Relación 1:1 con `Usuario`.
- **Campos:** `id`, `Usuario_id`.
- **Consumo Mobile:** `screens/client/client_home_screen.dart`.

### 1.3 `CodigoValidacion`
- **Propósito:** Registro y expiración de códigos OTP de 6 dígitos enviados por correo Gmail para verificación de cuenta o restablecimiento de contraseña.
- **Campos:** `id`, `Usuario_id`, `codigo`, `tipo` (`REGISTRO`, `RECUPERAR_CLAVE`), `expiracion`, `es_valido`.
- **Consumo Mobile:** `screens/auth/verify_code_screen.dart`.

### 1.4 `Tecnico`
- **Propósito:** Extensión del perfil para técnicos independientes y de sucursal.
- **Campos Clave:** `Usuario_id`, `Sucursal_id` (NULL si es independiente), `tipo_vinculo` (`INDEPENDIENTE`, `EMPLEADO_SUCURSAL`), `nivel_prestigio_academico` (`ALTO_PRESTIGIO`, `OTRO_INSTITUTO`, `EMPIRICO_SIN_CERTIFICADO`), `explicacion_experiencia`, `disponible` (switch online/offline), `radio_cobertura_km` (default 15 km), `saldo_billetera`, `comision_pendiente`.
- **Consumo Mobile:** `screens/technician/technician_home_screen.dart`, `tech_profile_screen.dart`, `tech_wallet_screen.dart`.
- **Consumo Web:** `views/admin/TechnicianManagementView.tsx`, `views/technician/TechnicianHomeView.tsx`.

### 1.5 `CertificadoTecnico`
- **Propósito:** Almacén de acreditaciones académicas del técnico para auditoría en el panel Web del Administrador.
- **Campos Clave:** `Tecnico_id`, `titulo`, `institucion`, `nivel_prestigio`, `es_institucion_reconocida`, `documento_url`, `fecha_emision`, `estado_revision` (`PENDIENTE`, `APROBADO`, `RECHAZADO`), `revisado_por_admin_id`, `motivo_rechazo`.
- **Consumo Mobile:** `screens/auth/register_technician_screen.dart`, `screens/technician/tech_profile_screen.dart`.
- **Consumo Web:** `views/admin/TechnicianManagementView.tsx` (visor de documentos y botones Aprobar/Rechazar).

---

## 2. Dominio de Sucursales y Tiendas Físicas

### 2.1 `Sucursal`
- **Propósito:** Centros de operaciones físicas tanto propios de Servicio Técnico J&P como tiendas y talleres externos autorizados.
- **Campos Clave:** `Usuario_id`, `nombre`, `tipo_sucursal` (`PROPIA_JYP`, `EXTERNA`), `ruc`, `direccion`, `distrito`, `telefono`, `horario_atencion`, `latitud`, `longitud`, `calificacion`, `foto_fachada_url`, `licencia_funcionamiento_url`, `estado_aprobacion`, `revisado_por_admin_id`, `motivo_rechazo`, `acepta_culqi_online`, `acepta_contraentrega`, `acepta_recojo_tienda`, `esta_abierta`.
- **Consumo Mobile:** `screens/client/branch_list_screen.dart`, `branch_catalog_screen.dart`, `screens/branch/branch_home_screen.dart`.
- **Consumo Web:** `views/admin/BranchManagementView.tsx`, `views/branch/BranchDashboardView.tsx`, `BranchSettingsView.tsx`.

---

## 3. Dominio de Catálogo Técnico y Cotizador Algorítmico

### 3.1 `Categoria`
- **Propósito:** Rubros principales de soporte IT con su precio base referencial.
- **Campos:** `id`, `nombre`, `descripcion`, `precio_base`, `icono`, `estado`.
- **Consumo Mobile:** `client_home_screen.dart`, `service_request_screen.dart`.
- **Consumo Web:** `CategoryManagementView.tsx`.

### 3.2 `Especialidad`
- **Propósito:** Servicios específicos adscritos a una categoría (ej. Reballing, Limpieza con pasta térmica, Ponchado de red).
- **Campos:** `Categoria_id`, `nombre`, `descripcion`, `precio_referencial_mercado`, `tiempo_estimado_minutos`, `estado`.

### 3.3 `TarifaTecnicoServicio`
- **Propósito:** Tarifas base declaradas por cada técnico para cada especialidad. Alimenta el cálculo del promedio zonal ($\bar{P}_{\text{técnicos}}$) del algoritmo.
- **Campos:** `Tecnico_id`, `Especialidad_id`, `precio_base_tecnico`, `tiempo_estimado_minutos`, `anios_experiencia`, `activo`.

### 3.4 `ReferenciaPrecioMercado`
- **Propósito:** Precios promedio de mercado obtenidos por estudio comercial para equilibrar la fórmula algorítmica.
- **Campos:** `Especialidad_id`, `precio_promedio_mercado`, `fuente_referencia`, `fecha_actualizacion`.

---

## 4. Dominio de Servicios, Cotizaciones y Flujo inDrive

### 4.1 `Ubicaciones`
- **Propósito:** Direcciones pregrabadas de clientes con coordenadas GPS y referencias precisas.
- **Campos:** `Cliente_id`, `etiqueta`, `direccion`, `distrito`, `referencia`, `latitud`, `longitud`, `es_principal`.
- **Consumo Mobile:** `screens/client/delivery_addresses_screen.dart`.

### 4.2 `SolicitudServicio` (Tabla Central del Core Operativo)
- **Propósito:** Representa el ciclo de vida completo de una solicitud de soporte a domicilio bajo el modelo inDrive.
- **Campos Clave:**
  - *Identificadores y Vínculos:* `Cliente_id`, `Categoria_id`, `Especialidad_id`, `tipo_solicitud` (`MARKETPLACE_ABIERTO`, `DIRECTA_SUCURSAL`), `Sucursal_id`, `Tecnico_id`, `Ubicacion_id`.
  - *Problema y Equipo:* `titulo`, `descripcion`, `dispositivo_tipo`, `dispositivo_marca_modelo`, `prioridad` (`BAJA`, `NORMAL`, `ALTA`, `URGENTE`).
  - *Geolocalización:* `latitud`, `longitud`, `direccion_texto`.
  - *Precios Algorítmicos:* `precio_estimado_sistema`, `precio_minimo_permitido` (-25%), `precio_maximo_permitido` (+40%), `presupuesto_inicial_cliente`, `precio_final_acordado`.
  - *Ciclo de Estados:* `estado` (`PENDIENTE` $\rightarrow$ `OFERTADO` $\rightarrow$ `ASIGNADO` $\rightarrow$ `EN_CAMINO` $\rightarrow$ `EN_PUNTO` $\rightarrow$ `EN_PROGRESO` $\rightarrow$ `CONFIRMADO` $\rightarrow$ `COMPLETADO` / `CANCELADO`).
  - *Tiempos y Control:* `fecha_solicitud`, `turno_hora_solicitud`, `fecha_programada`, `hora_en_camino`, `hora_llegada_punto`, `tiempo_espera_minutos` (cuenta regresiva de 10 min), `hora_inicio_trabajo`, `fecha_completada`.
  - *Seguridad y Finanzas:* `chat_habilitado` (0 hasta aceptar oferta), `metodo_pago_servicio` (`EFECTIVO_DIRECTO`, `YAPE_PLIN_DIRECTO`, `TRANSFERENCIA_DIRECTA` — sin Culqi), `motivo_cancelacion`, `cancelado_por_rol`, `cancelado_por_usuario_id`.
- **Consumo Mobile:** `service_request_screen.dart`, `searching_technician_screen.dart`, `appointment_detail_screen.dart`.
- **Consumo Web:** `ClientRequestServiceView.tsx`, `ClientTrackingView.tsx`, `LiveDispatchView.tsx`.

### 4.3 `Imagen_Solicitud`
- **Propósito:** Fotos adjuntas por el cliente para evidencia del fallo técnico.
- **Campos:** `SolicitudServicio_id`, `url_imagen`.

### 4.4 `OfertasTecnico`
- **Propósito:** Propuestas y contrapropuestas enviadas por técnicos o sucursales dentro de los márgenes regulados.
- **Campos:** `SolicitudServicio_id`, `ofertado_por_tipo` (`TECNICO_INDEPENDIENTE`, `SUCURSAL`), `Tecnico_id`, `Sucursal_id`, `descripcion_oferta`, `precio_oferta`, `es_contrapropuesta`, `tiempo_estimado_llegada`, `estado` (`PENDIENTE`, `ACEPTADA`, `RECHAZADA`).
- **Consumo Mobile:** `searching_technician_screen.dart`, `client_requests_screen.dart`.
- **Consumo Web:** `ClientTrackingView.tsx`, `BranchMarketplaceView.tsx`.

---

## 5. Dominio de Comunicación, Calidad y Seguridad Comunitaria

### 5.1 `ChatSala`
- **Propósito:** Control de acceso a salas de mensajería protegidas. Solo se activa cuando `SolicitudServicio.chat_habilitado = 1`.
- **Campos:** `SolicitudServicio_id`, `Cliente_id`, `Tecnico_id`, `esta_activa`, `creado_en`.

### 5.2 `MensajeChat`
- **Propósito:** Historial persistente de mensajes de chat en tiempo real.
- **Campos:** `ChatSala_id`, `remitente_id`, `contenido`, `tipo` (`TEXTO`, `IMAGEN`, `UBICACION`, `SISTEMA`), `leido`.

### 5.3 `Resena`
- **Propósito:** Calificación mutua obligatoria al completar el servicio (Cliente $\leftrightarrow$ Especialista).
- **Campos:** `SolicitudServicio_id`, `de_usuario_id`, `para_usuario_id`, `puntuacion` (1-5), `comentario`.

### 5.4 `PenalizacionCancelacion`
- **Propósito:** Registro inmutable de cancelaciones abusivas con descuento de reputación (-0.20★ en `Usuario.calificacion_promedio`).
- **Campos:** `Usuario_id`, `SolicitudServicio_id`, `motivo` (mínimo 10 caracteres), `penalizacion_puntos`.

### 5.5 `ReporteIncidencia`
- **Propósito:** Gestión de denuncias por cobros abusivos, acoso, incumplimiento o daños para arbitraje del Administrador.
- **Campos:** `denunciante_id`, `denunciado_id`, `SolicitudServicio_id`, `tipo_incidencia`, `descripcion`, `evidencia_url`, `estado_resolucion` (`PENDIENTE`, `EN_REVISION`, `RESUELTO`, `SANCIONADO`, `DESESTIMADO`), `resolucion_admin`, `revisado_por_admin_id`.
- **Consumo Web:** `views/admin/IncidentsReportsView.tsx`.

---

## 6. Dominio de E-Commerce y Pasarela Culqi

### 6.1 `Producto`
- **Propósito:** Catálogo de hardware, piezas y repuestos comercializados exclusivamente por tienda física.
- **Campos:** `Sucursal_id`, `nombre`, `categoria`, `precio`, `precio_costo`, `stock`, `alerta_stock_min`, `sku`, `imagen_url`, `descripcion`, `marca`, `garantia_meses`, `estado`.
- **Consumo Mobile:** `branch_catalog_screen.dart`, `screens/branch/branch_catalog_mgmt_screen.dart`.
- **Consumo Web:** `views/branch/InventoryManagementView.tsx`, `views/client/ClientStoreView.tsx`.

### 6.2 `Pedido`
- **Propósito:** Órdenes de compra e-commerce cobradas a través de Culqi o contraentrega, asociadas estrictamente a una sucursal física.
- **Campos Clave:** `numero_pedido`, `comprador_id`, `Sucursal_id`, `subtotal`, `igv`, `costo_envio`, `total`, `tipo_entrega` (`RECOJO_TIENDA`, `DELIVERY_EXPRESS`), `direccion_entrega`, `metodo_pago` (`CULQI_ONLINE`, `CULQI_QR`, `CONTRAENTREGA_EFECTIVO`, `CONTRAENTREGA_POS`), `culqi_charge_id`, `culqi_status`, `estado` (`PENDIENTE_PAGO`, `PAGADO`, `EN_PREPARACION`, `EN_CAMINO`, `EN_PUNTO_ENTREGA`, `ENTREGADO`, `CANCELADO`), `hora_despacho_camino`, `hora_llegada_punto_entrega`, `hora_confirmacion_entrega`, `motivo_cancelacion`.
- **Consumo Mobile:** `cart_screen.dart`, `checkout_screen.dart`, `order_detail_screen.dart`, `branch_orders_screen.dart`.
- **Consumo Web:** `views/client/ClientOrdersView.tsx`, `views/branch/BranchOrdersView.tsx`.

### 6.3 `DetallePedido`
- **Propósito:** Renglones del pedido con snapshot del precio unitario y cantidad al momento de la compra.
- **Campos:** `Pedido_id`, `Producto_id`, `cantidad`, `precio_unitario`, `subtotal`.

---

## 7. Vistas Analíticas para el Panel Web

### 7.1 `vw_admin_resumen_tecnicos`
Consolida métricas de desempeño de técnicos para la vista `TechnicianManagementView.tsx`: total de certificados aprobados vs pendientes, cancelaciones acumuladas, reputación, billetera y tienda adscrita.

### 7.2 `vw_admin_metricas_servicios`
Agrupa demanda histórica por categoría, cálculo de tasa de completitud, solicitudes canceladas y precio promedio acordado para `AdminOverviewView.tsx`.

---

[← Volver al Índice](./README.md) | [Siguiente: Diccionario de Datos →](./02_DICCIONARIO_DE_DATOS.md)
