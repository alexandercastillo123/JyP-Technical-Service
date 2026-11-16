# 02. Diccionario de Datos del Esquema `servicio_tecnico`
> [← Estructura y Tablas](./01_ESTRUCTURA_Y_TABLAS.md) | [Índice de Base de Datos](./README.md) | [Siguiente: Gaps y Mejoras →](./03_ANALISIS_GAPS_Y_MEJORAS.md)

---

## 1. Tabla: `Usuario`

| Columna | Tipo | Nulo | Default | Restricciones / Índices | Descripción |
| :--- | :--- | :---: | :--- | :--- | :--- |
| `id` | `INT` | NO | AUTO_INCREMENT | `PRIMARY KEY` | Identificador único del usuario. |
| `correo` | `VARCHAR(100)` | NO | - | `UNIQUE uq_usuario_correo` | Email institucional o personal para login. |
| `clave` | `VARCHAR(255)` | NO | - | - | Hash bcrypt con salt de 10 rondas. |
| `rol` | `ENUM` | NO | - | `INDEX idx_usuario_rol_estado` | `'cliente'`, `'tecnico'`, `'sucursal'`, `'admin'`. |
| `nombre_completo` | `VARCHAR(120)` | NO | - | - | Nombres y apellidos completos. |
| `f_nacimiento` | `DATE` | NO | - | - | Validación de mayoría de edad ($>18$ años). |
| `telefono` | `VARCHAR(20)` | NO | - | - | Teléfono móvil de contacto. |
| `tipo_di` | `ENUM` | NO | `'DNI'` | - | `'DNI'`, `'CE'`, `'PASAPORTE'`, `'RUC'`. |
| `documento_entidad` | `VARCHAR(20)` | NO | - | - | Número oficial de documento de identidad. |
| `foto_di_frontal_url` | `VARCHAR(255)`| SÍ | NULL | - | URL de foto frontal del documento. |
| `foto_di_dorsal_url` | `VARCHAR(255)` | SÍ | NULL | - | URL de foto dorsal del documento. |
| `avatar_url` | `VARCHAR(255)` | SÍ | NULL | - | Foto de perfil pública. |
| `modo_oscuro` | `TINYINT(1)` | NO | `0` | - | `1` = Modo oscuro activado; `0` = Claro. |
| `calificacion_promedio` | `DECIMAL(3,2)` | NO | `5.00` | - | Reputación acumulada (1.00 a 5.00). |
| `total_calificaciones` | `INT` | NO | `0` | - | Total de reseñas recibidas. |
| `total_cancelaciones` | `INT` | NO | `0` | - | Auditoría de cancelaciones injustificadas. |
| `latitud` | `DECIMAL(10,8)`| SÍ | NULL | - | Latitud GPS de última ubicación. |
| `longitud` | `DECIMAL(11,8)`| SÍ | NULL | - | Longitud GPS de última ubicación. |
| `es_verificado` | `TINYINT(1)` | NO | `0` | - | `1` = Validó código de 6 dígitos Gmail. |
| `estado_revision_admin`| `ENUM` | NO | `'APROBADO'` | - | `'PENDIENTE'`, `'APROBADO'`, `'RECHAZADO'`. |
| `motivo_rechazo_admin` | `TEXT` | SÍ | NULL | - | Justificación de rechazo por el admin. |
| `revisado_por_admin_id`| `INT` | SÍ | NULL | `FK -> Usuario(id)` | Administrador que auditó el perfil. |
| `estado` | `TINYINT(1)` | NO | `1` | `INDEX idx_usuario_rol_estado` | `1` = Activo; `0` = Inactivo / Bloqueado. |
| `creado_en` | `TIMESTAMP` | NO | `CURRENT_TIMESTAMP` | - | Fecha de registro en el sistema. |

---

## 2. Tabla: `Sucursal`

| Columna | Tipo | Nulo | Default | Restricciones / Índices | Descripción |
| :--- | :--- | :---: | :--- | :--- | :--- |
| `id` | `INT` | NO | AUTO_INCREMENT | `PRIMARY KEY` | Identificador único de la tienda. |
| `Usuario_id` | `INT` | SÍ | NULL | `FK -> Usuario(id)` | Encargado o administrador de la tienda. |
| `nombre` | `VARCHAR(120)` | NO | - | - | Nombre comercial de la sede. |
| `tipo_sucursal` | `ENUM` | NO | `'PROPIA_JYP'` | - | `'PROPIA_JYP'` (directa) o `'EXTERNA'`. |
| `ruc` | `VARCHAR(20)` | SÍ | NULL | - | RUC de 11 dígitos. |
| `direccion` | `VARCHAR(255)` | NO | - | - | Dirección física del local. |
| `distrito` | `VARCHAR(100)` | NO | - | - | Distrito municipal en Lima. |
| `telefono` | `VARCHAR(25)` | NO | - | - | Teléfono fijo o móvil de atención. |
| `horario_atencion` | `VARCHAR(120)` | NO | `'Lun - Sáb: 8:00 AM - 7:00 PM'` | - | Rango horario de atención. |
| `latitud` / `longitud` | `DECIMAL(10,8)` | NO | - | - | Coordenadas geográficas exactas. |
| `calificacion` | `DECIMAL(3,2)` | NO | `5.00` | - | Calificación promedio de la tienda. |
| `foto_fachada_url` | `VARCHAR(255)` | SÍ | NULL | - | Evidencia fotográfica del local físico. |
| `licencia_funcionamiento_url`| `VARCHAR(255)` | SÍ | NULL | - | Licencia municipal escaneada. |
| `estado_aprobacion` | `ENUM` | NO | `'APROBADO'` | - | `'PENDIENTE'`, `'APROBADO'`, `'RECHAZADO'`. |
| `acepta_culqi_online` | `TINYINT(1)` | NO | `1` | - | Acepta cobros con tarjeta vía Culqi. |
| `acepta_contraentrega` | `TINYINT(1)` | NO | `1` | - | Acepta pago en efectivo o POS local. |
| `esta_abierta` | `TINYINT(1)` | NO | `1` | - | `1` = Abierta; `0` = Cerrada. |

---

## 3. Tabla: `Tecnico`

| Columna | Tipo | Nulo | Default | Restricciones / Índices | Descripción |
| :--- | :--- | :---: | :--- | :--- | :--- |
| `id` | `INT` | NO | AUTO_INCREMENT | `PRIMARY KEY` | Identificador de técnico. |
| `Usuario_id` | `INT` | NO | - | `UNIQUE uq_tecnico_usuario`, `FK -> Usuario(id)` | Usuario vinculado. |
| `Sucursal_id` | `INT` | SÍ | NULL | `FK -> Sucursal(id)` | Tienda a la que pertenece (si aplica). |
| `tipo_vinculo` | `ENUM` | NO | `'INDEPENDIENTE'` | - | `'INDEPENDIENTE'`, `'EMPLEADO_SUCURSAL'`. |
| `nivel_prestigio_academico` | `ENUM` | NO | `'EMPIRICO_SIN_CERTIFICADO'` | - | `'ALTO_PRESTIGIO'`, `'OTRO_INSTITUTO'`, `'EMPIRICO_SIN_CERTIFICADO'`. |
| `explicacion_experiencia` | `MEDIUMTEXT` | SÍ | NULL | - | Descripción obligatoria si es empírico. |
| `disponible` | `TINYINT(1)` | NO | `1` | - | Switch para recibir solicitudes en radar. |
| `radio_cobertura_km` | `INT` | NO | `15` | - | Radio de cobertura geográfica (km). |
| `saldo_billetera` | `DECIMAL(10,2)`| NO | `0.00` | - | Saldo neto acumulado en S/. |
| `comision_pendiente` | `DECIMAL(10,2)`| NO | `0.00` | - | Comisión adeudada a la plataforma. |

---

## 4. Tabla: `CertificadoTecnico`

| Columna | Tipo | Nulo | Default | Restricciones / Índices | Descripción |
| :--- | :--- | :---: | :--- | :--- | :--- |
| `id` | `INT` | NO | AUTO_INCREMENT | `PRIMARY KEY` | Identificador del certificado. |
| `Tecnico_id` | `INT` | NO | - | `FK -> Tecnico(id)` | Técnico titular. |
| `titulo` | `VARCHAR(150)` | NO | - | - | Nombre del título o curso. |
| `institucion` | `VARCHAR(150)` | NO | - | - | Entidad emisora (SENATI, UNMSM, UNI, etc.). |
| `nivel_prestigio` | `ENUM` | NO | `'ALTO_PRESTIGIO'` | - | `'ALTO_PRESTIGIO'`, `'OTRO_INSTITUTO'`. |
| `documento_url` | `VARCHAR(255)` | NO | - | - | Enlace a PDF o imagen del certificado. |
| `estado_revision` | `ENUM` | NO | `'PENDIENTE'` | `INDEX idx_certificado_revisor_admin` | `'PENDIENTE'`, `'APROBADO'`, `'RECHAZADO'`. |
| `revisado_por_admin_id`| `INT` | SÍ | NULL | `FK -> Usuario(id)` | Admin evaluador. |
| `motivo_rechazo` | `TEXT` | SÍ | NULL | - | Motivo justificado si fue rechazado. |

---

## 5. Tabla: `SolicitudServicio` (Ciclo inDrive)

| Columna | Tipo | Nulo | Default | Restricciones / Índices | Descripción |
| :--- | :--- | :---: | :--- | :--- | :--- |
| `id` | `INT` | NO | AUTO_INCREMENT | `PRIMARY KEY` | Número de solicitud. |
| `Cliente_id` | `INT` | NO | - | `FK -> Cliente(id)` | Cliente solicitante. |
| `Categoria_id` | `INT` | NO | - | `FK -> Categoria(id)` | Categoría técnica. |
| `Especialidad_id` | `INT` | SÍ | NULL | `FK -> Especialidad(id)` | Especialidad específica. |
| `tipo_solicitud` | `ENUM` | NO | `'MARKETPLACE_ABIERTO'` | - | `'MARKETPLACE_ABIERTO'` o `'DIRECTA_SUCURSAL'`. |
| `Sucursal_id` | `INT` | SÍ | NULL | `FK -> Sucursal(id)` | Tienda asignada o receptora. |
| `Tecnico_id` | `INT` | SÍ | NULL | `FK -> Tecnico(id)` | Técnico ganador de la negociación. |
| `titulo` | `VARCHAR(150)` | NO | - | - | Título descriptivo de la avería. |
| `descripcion` | `MEDIUMTEXT` | NO | - | - | Detalle técnico del problema. |
| `prioridad` | `ENUM` | NO | `'NORMAL'` | - | `'BAJA'`, `'NORMAL'`, `'ALTA'`, `'URGENTE'`. |
| `latitud` / `longitud` | `DECIMAL(10,8)` | SÍ | NULL | - | Coordenadas GPS del servicio. |
| `precio_estimado_sistema` | `DECIMAL(10,2)`| NO | `50.00` | - | Precio calculado por el algoritmo. |
| `precio_minimo_permitido` | `DECIMAL(10,2)`| NO | `35.00` | - | Límite inferior (-25% anti-1 sol). |
| `precio_maximo_permitido` | `DECIMAL(10,2)`| NO | `100.00`| - | Límite superior (+40%). |
| `presupuesto_inicial_cliente` | `DECIMAL(10,2)`| NO | `50.00` | - | Oferta inicial del cliente. |
| `precio_final_acordado` | `DECIMAL(10,2)`| SÍ | NULL | - | Monto convenido tras aceptar oferta. |
| `estado` | `ENUM` | NO | `'PENDIENTE'` | `INDEX idx_solicitud_estado` | `'PENDIENTE'`, `'OFERTADO'`, `'ASIGNADO'`, `'EN_CAMINO'`, `'EN_PUNTO'`, `'EN_PROGRESO'`, `'CONFIRMADO'`, `'COMPLETADO'`, `'CANCELADO'`, `'ANULADO'`. |
| `tiempo_espera_minutos`| `INT` | NO | `10` | - | Cuenta regresiva al llegar al punto. |
| `chat_habilitado` | `TINYINT(1)` | NO | `0` | - | Candado estricto: `1` solo tras aceptar oferta. |
| `metodo_pago_servicio`| `ENUM` | NO | `'EFECTIVO_DIRECTO'` | - | `'EFECTIVO_DIRECTO'`, `'YAPE_PLIN_DIRECTO'`, `'TRANSFERENCIA_DIRECTA'`. |
| `motivo_cancelacion` | `MEDIUMTEXT` | SÍ | NULL | - | Motivo obligatorio ($\ge 10$ car.). |
| `cancelado_por_usuario_id`| `INT` | SÍ | NULL | `FK -> Usuario(id)` | Usuario responsable de la cancelación. |

---

## 6. Tabla: `OfertasTecnico`

| Columna | Tipo | Nulo | Default | Restricciones / Índices | Descripción |
| :--- | :--- | :---: | :--- | :--- | :--- |
| `id` | `INT` | NO | AUTO_INCREMENT | `PRIMARY KEY` | Identificador de la propuesta. |
| `SolicitudServicio_id` | `INT` | NO | - | `FK -> SolicitudServicio(id)` | Solicitud a la que postula. |
| `ofertado_por_tipo` | `ENUM` | NO | `'TECNICO_INDEPENDIENTE'`| - | `'TECNICO_INDEPENDIENTE'` o `'SUCURSAL'`. |
| `Tecnico_id` | `INT` | SÍ | NULL | `FK -> Tecnico(id)` | Técnico postulante. |
| `Sucursal_id` | `INT` | SÍ | NULL | `FK -> Sucursal(id)` | Tienda postulante. |
| `descripcion_oferta` | `MEDIUMTEXT` | NO | - | - | Herramientas y diagnóstico ofrecido. |
| `precio_oferta` | `DECIMAL(10,2)`| NO | - | - | Monto propuesto (dentro de márgenes). |
| `es_contrapropuesta` | `TINYINT(1)` | NO | `0` | - | `1` si varió del presupuesto del cliente. |
| `tiempo_estimado_llegada`| `VARCHAR(60)` | SÍ | NULL | - | Ej: "En 25 minutos". |
| `estado` | `ENUM` | NO | `'PENDIENTE'` | - | `'PENDIENTE'`, `'ACEPTADA'`, `'RECHAZADA'`. |

---

## 7. Tabla: `Producto`

| Columna | Tipo | Nulo | Default | Restricciones / Índices | Descripción |
| :--- | :--- | :---: | :--- | :--- | :--- |
| `id` | `INT` | NO | AUTO_INCREMENT | `PRIMARY KEY` | Identificador de producto. |
| `Sucursal_id` | `INT` | NO | - | `FK -> Sucursal(id)` | Tienda dueña del stock. |
| `nombre` | `VARCHAR(150)` | NO | - | - | Nombre comercial del artículo. |
| `categoria` | `VARCHAR(60)` | NO | - | - | Categoría (RAM, SSD, GPU, etc.). |
| `precio` | `DECIMAL(10,2)`| NO | - | - | Precio de venta al público en S/. |
| `precio_costo` | `DECIMAL(10,2)`| NO | `0.00` | - | Costo de adquisición (para margen). |
| `stock` | `INT` | NO | `0` | - | Unidades físicas disponibles. |
| `alerta_stock_min` | `INT` | NO | `5` | - | Umbral de alerta de reposición. |
| `sku` | `VARCHAR(60)` | NO | - | `UNIQUE uq_producto_sku_sucursal` | Código SKU único por sucursal. |
| `garantia_meses` | `INT` | NO | `12` | - | Meses de garantía oficial de tienda. |
| `estado` | `TINYINT(1)` | NO | `1` | - | `1` = Activo; `0` = Desactivado. |

---

## 8. Tabla: `Pedido` (E-Commerce Culqi)

| Columna | Tipo | Nulo | Default | Restricciones / Índices | Descripción |
| :--- | :--- | :---: | :--- | :--- | :--- |
| `id` | `INT` | NO | AUTO_INCREMENT | `PRIMARY KEY` | Identificador interno de orden. |
| `numero_pedido` | `VARCHAR(50)` | NO | - | `UNIQUE uq_pedido_numero` | Código alfanumérico visible (ej. `PED-2026-001`). |
| `comprador_id` | `INT` | NO | - | `FK -> Usuario(id)` | Usuario que realizó la compra. |
| `Sucursal_id` | `INT` | NO | - | `FK -> Sucursal(id)` | Sucursal donde se compró. |
| `subtotal` / `igv` | `DECIMAL(10,2)`| NO | - | - | Desglose contable (18% IGV). |
| `costo_envio` | `DECIMAL(10,2)`| NO | `0.00` | - | Costo delivery (S/ 0 si es recojo). |
| `total` | `DECIMAL(10,2)`| NO | - | - | Monto final cobrado. |
| `tipo_entrega` | `ENUM` | NO | `'RECOJO_TIENDA'` | - | `'RECOJO_TIENDA'`, `'DELIVERY_EXPRESS'`. |
| `metodo_pago` | `ENUM` | NO | `'CULQI_ONLINE'` | - | `'CULQI_ONLINE'`, `'CULQI_QR'`, `'CONTRAENTREGA_EFECTIVO'`, `'CONTRAENTREGA_POS'`. |
| `culqi_charge_id` | `VARCHAR(100)`| SÍ | NULL | - | ID del cargo retornado por Culqi API (`chr_live_...`). |
| `culqi_status` | `VARCHAR(50)` | SÍ | NULL | - | Estado devuelto por pasarela Culqi (`successful`). |
| `estado` | `ENUM` | NO | `'PENDIENTE_PAGO'` | `INDEX idx_pedido_estado` | `'PENDIENTE_PAGO'`, `'PAGADO'`, `'EN_PREPARACION'`, `'EN_CAMINO'`, `'EN_PUNTO_ENTREGA'`, `'ENTREGADO'`, `'CANCELADO'`. |

---

[← Estructura y Tablas](./01_ESTRUCTURA_Y_TABLAS.md) | [Índice de Base de Datos](./README.md) | [Siguiente: Gaps y Mejoras →](./03_ANALISIS_GAPS_Y_MEJORAS.md)
