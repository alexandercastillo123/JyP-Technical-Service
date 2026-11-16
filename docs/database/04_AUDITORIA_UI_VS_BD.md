# 04. Auditoría UI ↔ Base de Datos
> [← Gaps y Mejoras](./03_ANALISIS_GAPS_Y_MEJORAS.md) | [Índice de Base de Datos](./README.md)

**Fecha:** Octubre 2026  
**Alcance:** `base_de_datos/Servicio_tecnico.sql`, `base_de_datos/data_pruebas.sql`, `backend/src/modules/*`, `jyp_technical_service_mobile/lib`, `jyp_technical_service_web/src`.  
**Pregunta que responde:** ¿el modelo actual cubre todos los datos que ya consumen las pantallas móviles y web?

> ## ✅ Estado de aplicación — v2 (Oct 2026)
> La sección 8 de este documento **ya está aplicada** en `base_de_datos/Servicio_tecnico.sql`, integrada dentro de los `CREATE TABLE` (el script hace `DROP SCHEMA`, por lo que no se usan `ALTER TABLE` fragmentados), y las semillas de `data_pruebas.sql` se actualizaron con los catálogos y datos demo.
>
> | Verificación en MySQL 8.0.45 | Resultado |
> | :--- | :--- |
> | Ejecución completa del DDL | ✅ sin errores |
> | Tablas / vistas / FKs / CHECKs | 30 / 6 / 60 / 4 |
> | Ejecución de semillas | ✅ sin errores (104 filas demo) |
>
> **Ajuste técnico respecto a la propuesta:** MySQL 8 no permite `ON UPDATE CASCADE` en columnas usadas por un `CHECK`. En `fk_Ofertas_Tecnico`, `fk_Ofertas_Sucursal`, `fk_ChatSala_Solicitud`, `fk_ChatSala_Pedido`, `fk_Resena_Solicitud`, `fk_Resena_Sucursal` y `fk_Resena_Producto` se usa `ON UPDATE RESTRICT` (correcto: son PK `AUTO_INCREMENT` que nunca cambian); `ON DELETE` se mantiene.
>
> **Pendiente fuera de este alcance:** los bloqueantes P0 del backend (sección 3) y las mejoras P2 de la sección 7 (kardex, historial de estados, favoritos, cupones, auditoría admin).

---

## 1. Veredicto

**Cobertura parcial: ~75%.** El esquema auditado (v1) modela bien el núcleo transaccional (22 tablas, 2 vistas), pero hay **2 módulos sin soporte** y **13 módulos con campos faltantes**. Además existen **errores de contrato SQL ↔ backend** que hoy impiden ejecutar varias queries, independientemente de la UI.

| Estado | Módulos | Detalle |
| :--- | :---: | :--- |
| ✅ Completo | 4 | Catálogo de servicios, ofertas, aprobación de técnicos/certificados, categorías admin |
| ⚠️ Parcial | 13 | Auth, perfil, solicitudes, citas, chat, reseñas, tienda, pedidos, sucursal, incidencias, BI, penalizaciones, tracking |
| ❌ Sin soporte | 2 | **Notificaciones** y **Billetera del técnico** (historial + retiros) |

**Conclusión corta:** la base **sí soporta el flujo principal** (publicar solicitud → ofertar → asignar → chat → completar → calificar → comprar), pero **no soporta todavía** la capa de experiencia que ya está construida: notificaciones, billetera, chat con tienda, agenda con franjas, configuración Culqi por sucursal, reseñas con etiquetas y métricas del panel admin.

---

## 2. Metodología y fuentes de verdad

Se cruzaron cuatro fuentes:

1. **DDL:** `base_de_datos/Servicio_tecnico.sql` (esquema auditado v1: 22 tablas + 2 vistas).
2. **Semillas:** `base_de_datos/data_pruebas.sql`.
3. **Contratos reales del backend:** queries de `backend/src/modules/**/infrastructure/repositories/*.ts`.
4. **Datos que pinta la UI:** modelos de dominio (`lib/domain/**`), `mockDatabase.ts`, `mock_database.dart` y las vistas `presentation/views/**`.

> Regla aplicada: si la UI **muestra** un campo o el backend **lo consulta**, se considera requerido. Si solo es un valor decorativo hardcodeado en la vista, se marca como “hardcode, no requiere BD”.

---

## 3. Bloqueantes P0 — el backend no puede ejecutar sus queries

Estos no son “mejoras”: son fallos en tiempo de ejecución por nombres de columna/tabla que no existen.

| # | Archivo backend | Usa | En el esquema existe | Efecto real | Corrección recomendada |
| :-: | :--- | :--- | :--- | :--- | :--- |
| 1 | `services/service.repository.ts:92` | `precio_estimado`, `precio_final` | `precio_estimado_sistema`, `precio_final_acordado` | `INSERT SolicitudServicio` falla: *Unknown column* | Corregir el backend; el esquema y las semillas ya usan los nombres correctos |
| 2 | `services/service.repository.ts:162,229` | `row.precio_estimado`, `row.precio_final` | Idem | Precios `undefined`/`NaN` en la respuesta | Corregir el mapeo |
| 3 | `admin/admin.repository.ts:24-25` | `foto_dni_frontal_url`, `foto_dni_reverso_url` | `foto_di_frontal_url`, `foto_di_dorsal_url` | Bandeja de acreditación falla: *Unknown column* | Corregir el backend (el DDL y el Módulo 07 ya usan `foto_di_*`) |
| 4 | `admin/admin.repository.ts:305` | `s.precio_estimado` | `precio_estimado_sistema` | `GET /admin/dashboard-metrics` falla | Corregir el backend |
| 5 | `technicians/technician.repository.ts:210` | `precio_final` | `precio_final_acordado` | Aceptar oferta falla | Corregir el backend |
| 6 | `technicians/technician.repository.ts:283,304` | `ss.precio_estimado` | `precio_estimado_sistema` | Marketplace del técnico falla | Corregir el backend |
| 7 | `auth/auth.repository.ts:87` | `Tecnico_has_Especialidad` | **No existe**; la relación real es `TarifaTecnicoServicio` | Registro y perfil de técnico fallan | **No crear tabla duplicada**: refactorizar a `TarifaTecnicoServicio` (`Tecnico_id`, `Especialidad_id`, `anios_experiencia`) |
| 8 | `technicians/technician.repository.ts:234` | `INSERT ChatSala (…, Tecnico_id, …)` con `Tecnico_id NOT NULL` | `ChatSala` exige técnico | Chat cliente ↔ sucursal imposible | Aplicar el cambio de `ChatSala` de la sección 8.1 |

### 3.1 Otros bloqueantes silenciosos (no lanzan error, pero rompen la regla de negocio)

| # | Archivo | Problema | Impacto en UI/negocio |
| :-: | :--- | :--- | :--- |
| 9 | `auth/auth.repository.ts:69` | `INSERT Usuario` no envía `estado_revision_admin`; el default es `APROBADO` | **Todo técnico nuevo se autoaprueba** y salta la bandeja del admin |
| 10 | `auth/auth.repository.ts:133` | `INSERT Sucursal` no envía `tipo_sucursal` ni `estado_aprobacion` | Una tienda **externa** se guarda como `PROPIA_JYP` / `APROBADA`; se salta la validación de RUC/fachada/licencia |
| 11 | `auth/auth.repository.ts:78` | `INSERT Tecnico` no envía `tipo_vinculo` ni `nivel_prestigio_academico` | Todos quedan `INDEPENDIENTE` / `EMPIRICO_SIN_CERTIFICADO`; el filtro de prestigio del admin queda inútil |
| 12 | `auth/auth.repository.ts:87` | El registro no inserta `CertificadoTecnico` | Los certificados capturados en `register_technician_screen.dart` se pierden |
| 13 | `ratings/rating.repository.ts:21` | `de_usuario_id = cliente_id` usa `Cliente.id`, no `Usuario.id` | FK incorrecta o reseña atribuida a otro usuario |
| 14 | `store/store.repository.ts:131-132` | `total = subtotal + costo_envio`, con `igv` calculado aparte | Totales inconsistentes con las semillas (que usan precios con IGV incluido) |
| 15 | `store/store.repository.ts:89-181` | Checkout sin transacción ni `SELECT … FOR UPDATE` | Dos compras simultáneas pueden dejar stock negativo |

> **Prioridad:** los puntos 1–8 se corrigen en el backend sin tocar el esquema. Los puntos 9–11 requieren fijar explícitamente los valores en los `INSERT` (o cambiar defaults, ver 8.2).

---

## 4. Matriz de cobertura por módulo/pantalla

| Módulo | Pantallas / vistas que lo consumen | Soporte en BD | Qué falta |
| :--- | :--- | :---: | :--- |
| Autenticación y registro | `auth/*` mobile, `LoginView` web | ⚠️ | Defaults de revisión, certificados, `Tipo_has_Especialidad` (ver P0) |
| Perfil de usuario | `profile_screen`, `edit_profile_screen`, `ProfileView` | ⚠️ | `direccion`/`distrito` en `Usuario`; métricas del técnico |
| Catálogo de servicios | `service_request_screen`, `services_available_screen` | ✅ | — |
| Publicar solicitud | `service_request_screen`, `quick_service_screen` | ⚠️ | `distrito`, `modalidad`, `franja_horaria`, `notas` |
| Ofertas / contraofertas | `searching_technician_screen`, `TechnicianPortalView` | ✅ | — |
| Asignación y estados | `appointment_detail`, `LiveDispatchView` | ⚠️ | Enum de estados desalineado (sección 6) |
| Agenda / citas | `schedule_appointment_screen`, `BranchScheduleView` | ⚠️ | `timeSlot`, modalidad, notas |
| Chat | `chat_screen`, `tech_chat_screen`, `branch_chats_screen`, `ChatCenterView` | ⚠️ | Chat con sucursal, chat por pedido, adjuntos, leído por usuario |
| Reseñas | `client_rating_screen`, `ProfileView` | ⚠️ | Etiquetas, reseñas de sucursal/producto, unicidad |
| Billetera técnica | `tech_wallet_screen`, `TechnicianPortalView` | ❌ | `MovimientoBilletera`, `SolicitudRetiro`, totales |
| Notificaciones | `notifications_screen`, campana web | ❌ | Tabla `Notificacion` |
| Catálogo de tienda | `branch_catalog_screen`, `ClientStoreView` | ⚠️ | `precio_original`, `especificaciones`, `destacado`, rating |
| Carrito | `cart_screen`, `ClientStoreView` | ✅ | Vive en cliente; no requiere tabla para el alcance actual |
| Checkout / pedidos | `checkout_screen`, `order_*`, `BranchOrdersView` | ⚠️ | Estado `LISTO_PARA_RECOJO`, comprobante, horas de pago/preparación |
| Configuración de sucursal | `BranchSettingsView` | ⚠️ | Llaves Culqi, costo base de delivery, QR |
| Admin técnicos | `TechnicianManagementView` | ✅ | — |
| Admin sucursales | `BranchManagementView` | ⚠️ | `total_resenas`, gestor asignado |
| Admin categorías | `CategoryManagementView` | ✅ | — |
| Admin incidencias | `IncidentsReportsView` | ⚠️ | Catálogo de motivos, múltiples evidencias |
| BI / métricas | `AdminOverviewView` | ⚠️ | Demanda por distrito, cancelaciones por motivo |
| Penalizaciones | `appointment_cancel_screen`, admin | ⚠️ | La penalización se pierde al recalcular el promedio |
| Tracking GPS | `appointment_detail`, `ClientTrackingView` | ⚠️ | Solo posición actual; no historial (suficiente para el mapa en vivo) |

---

## 5. Gaps P1 detallados (la UI ya los necesita)

### 5.1 Notificaciones (`notifications_screen.dart`, campana del Topbar)

**Estado:** la pantalla hoy usa una lista hardcodeada; no existe tabla.

La UI necesita: título, cuerpo, tipo, fecha, estado leído, ícono/color y **ruta de navegación** (`route: '/client/appointment/apt_01'`). Además, el backend de Socket.IO ya emite eventos (`service:new_offer`, `service:status_update`, `order:status_update`) que deberían persistirse.

**Falta:** tabla `Notificacion` con `referencia_tipo` (para no confundir `SolicitudServicio.id` con `Pedido.id`) y `url_accion`.

### 5.2 Billetera del técnico (`tech_wallet_screen.dart`, `TechnicianPortalView`)

La UI muestra:

- Saldo disponible → `Tecnico.saldo_billetera` ✅
- Saldo bloqueado / comisión pendiente → `Tecnico.comision_pendiente` ✅
- **Ganancias acumuladas** (`totalEarnings`) → ❌ no existe columna ni historial
- **Historial de transacciones** con título, monto, fecha y **método de pago** (`Yape`, `Efectivo`, `Saldo Billetera`) → ❌ no existe tabla
- **Recarga de saldo** y **solicitud de retiro** → ❌ no existe tabla de retiros

**Falta:** `MovimientoBilletera` (con `metodo_pago` y `estado`) y `SolicitudRetiro` (definida en el Módulo 08 pero nunca modelada). El documento 03 solo propone `MovimientoBilletera` sin estos dos campos.

### 5.3 Chat (`chat_screen`, `branch_chats_screen`, `ChatCenterView`)

Problemas concretos del esquema actual:

1. `ChatSala.Tecnico_id INT NOT NULL` impide el chat **cliente ↔ sucursal**, que la UI ya tiene (`chat_branch`) y el Módulo 04 ya documenta con `Sucursal_id`.
2. `ChatSala.SolicitudServicio_id INT NOT NULL` impide el chat **ligado a un pedido** (`chat_branch` habla del pedido `#10892`).
3. `MensajeChat.leido TINYINT` es un solo booleano: no representa “leído por el cliente pero no por el técnico”. La UI muestra `unreadCount` por conversación.
4. No hay `adjunto_url` ni coordenadas, aunque `ChatMessage.attachmentUrl` existe y el botón “Adjuntar imagen o reporte” ya está en la UI.
5. `MensajeChat.tipo` soporta `IMAGEN`/`UBICACION`, pero no hay dónde guardar el contenido de esos tipos.

**Falta:** `ChatSala.Sucursal_id`, `ChatSala.Pedido_id` (nullable), `MensajeChat.adjunto_url`, `latitud`, `longitud` y una tabla de lecturas por usuario (o `leido_cliente`/`leido_tecnico`).

### 5.4 Agenda y citas (`schedule_appointment_screen`, `BranchScheduleView`)

La UI maneja citas con:

- `timeSlot` como texto: `'09:00 AM - 11:00 AM'`, `'11:30 AM - 01:30 PM'`, etc.
- `notes` (“Notas técnicas”)
- `locationType`: `home` | `in_branch` (la vista web muestra “A Domicilio” / “En Taller”)

La BD solo tiene `fecha_programada DATETIME` y `turno_hora_solicitud ENUM('TEMPRANO','TARDE','NOCHE')`. **No hay franja exacta, modalidad ni notas.**

**Falta:** `franja_horaria`, `modalidad` y `notas_tecnicas` en `SolicitudServicio` (o una tabla `Cita` si se decide separar el concepto).

### 5.5 Catálogo de productos (`branch_catalog_screen`, `InventoryManagementView`, `NewProductModal`)

`Product` en mobile tiene y la UI pinta:

- `originalPrice` (precio tachado) → ❌
- `specs` (`Map<String,String>`: capacidad, velocidad, garantía…) → ❌
- `isFeatured` → ❌
- `rating` → ❌
- `category` con códigos `storage`, `ram`, `gpu`, `power_supply`, `thermal_paste`, `networking`, `tools` → la BD guarda texto libre (`'Memorias RAM'`, `'Refrigeración'`, `'Redes'`, `'Fuentes'`), por lo que **el filtro por categoría de la UI no coincide**.

**Falta:** `precio_original`, `especificaciones JSON`, `destacado`, `calificacion_promedio`, `total_valoraciones` y normalizar la categoría (tabla `CategoriaProducto` o columna `categoria_codigo`).

### 5.6 Configuración de sucursal (`BranchSettingsView`)

La vista guarda y muestra:

- `culqiPublicKey`
- `culqiMerchantCode`
- `culqiEnabled`
- `acceptCard`, `acceptYapePlin`, `acceptCash` (mapean a los `acepta_*` existentes ✅)
- `deliveryBaseFee` → ❌ **no existe**
- `qrCodeUrl` → ❌ **no existe**

**Falta:** columnas de configuración Culqi y `costo_envio_base` en `Sucursal`. **No guardar la llave secreta** en la tabla; solo la pública y el merchant code.

### 5.7 Reseñas (`client_rating_screen`)

La UI captura:

- Estrellas ✅ (`Resena.puntuacion`)
- Comentario ✅
- **Etiquetas** (“Puntualidad”, “Buen Diagnóstico”, …) → ❌
- Reseña mutua ✅
- **Reseña de sucursal** (la UI muestra `reviewsCount` por sucursal) → ⚠️ `Sucursal.calificacion` existe, pero no hay reseñas de sucursal ni contador
- **Reseña de producto** (`Product.rating`) → ❌

Además, `Resena` no tiene restricción única: un usuario puede calificar varias veces el mismo servicio.

**Falta:** `etiquetas` (JSON o tabla `ResenaEtiqueta`), `Sucursal_id`/`Producto_id` en `Resena` (o tablas separadas) y una restricción única por servicio + autor + destinatario.

### 5.8 BI del administrador (`AdminOverviewView`)

La vista muestra “Demanda por categoría” (✅ con `Categoria` + `SolicitudServicio`) y el Módulo 07 pide **demanda por distrito** y **cancelaciones por motivo**.

- `SolicitudServicio` no tiene `distrito` → ❌ no se puede agrupar por distrito.
- `motivo_cancelacion` es `MEDIUMTEXT` libre → ⚠️ no se puede agrupar sin normalizar.

**Falta:** `distrito` en `SolicitudServicio` y un `motivo_cancelacion_codigo` (ENUM) además del texto libre.

### 5.9 Pedidos y comprobantes (`order_detail_screen`, `order_history_screen`)

La UI muestra el timeline de recojo y permite **descargar la boleta electrónica**. La BD tiene los timestamps de despacho/llegada/confirmación ✅, pero:

- No existe estado `LISTO_PARA_RECOJO` (mobile y web lo usan para `RECOJO_TIENDA`).
- No existe tabla de **comprobante** (boleta/factura, serie, número, RUC, PDF, estado SUNAT).
- No hay `hora_pago` ni `hora_preparacion` (solo las tres etapas logísticas).
- No hay `descuento` ni `moneda`.

### 5.10 Perfil y métricas del técnico

- `UserEntity.address` se pinta en `ProfileView`, pero `Usuario` no tiene dirección; solo los clientes tienen `Ubicaciones`. Los técnicos no tienen dónde guardarla.
- `TechStats.acceptanceRate` y `onTimeDeliveries` se muestran, pero no se persisten ni se calculan en ninguna vista.
- `TechStats.completedJobs` se puede derivar de `SolicitudServicio.estado = 'COMPLETADO'`, pero hoy no hay consulta/vista.
- `baseHourlyRate` del técnico no existe como columna; podría mapearse a `TarifaTecnicoServicio`.

---

## 6. Inconsistencias de estados y enums

Estas diferencias no siempre rompen la BD, pero **rompen la lógica de la UI** porque un estado del backend no se reconoce en el móvil/web (o viceversa).

| Concepto | BD (`Servicio_tecnico.sql`) | Mobile | Web | Riesgo |
| :--- | :--- | :--- | :--- | :--- |
| Estado de servicio | `PENDIENTE`, `OFERTADO`, `ASIGNADO`, `EN_CAMINO`, `EN_PUNTO`, `EN_PROGRESO`, `CONFIRMADO`, `COMPLETADO`, `CANCELADO`, **`ANULADO`** | `pending`, `offersReceived`, `assigned`, `onTheWay`, **`inDiagnosis`**, `inProgress`, `confirmed`, `completed`, `cancelled` | `pending`, `offersReceived`, `assigned`, `on_the_way`, **`in_diagnosis`**, `in_progress`, `confirmed`, `completed`, `cancelled` | **`EN_DIAGNOSTICO` no existe en BD**; `EN_PUNTO` y `ANULADO` no existen en los frontends |
| Estado de pedido | `PENDIENTE_PAGO`, `PAGADO`, `EN_PREPARACION`, `EN_CAMINO`, `EN_PUNTO_ENTREGA`, `ENTREGADO`, `CANCELADO` | + `confirmed`, **`readyForPickup`** | + `ready_for_pickup`, `in_delivery` | **Falta `LISTO_PARA_RECOJO`**; `in_delivery` vs `EN_CAMINO` |
| Prioridad | `BAJA`, `NORMAL`, `ALTA`, `URGENTE` | `low`, `medium`, `high`, `emergency` | `low`, `normal`, `high`, `urgent` | Mapeo manual; `medium`/`normal` y `emergency`/`urgent` deben homologarse |
| Método de pago de servicio | `EFECTIVO_DIRECTO`, `YAPE_PLIN_DIRECTO`, `TRANSFERENCIA_DIRECTA` | `cash`, `card`, `yapePlin`, `storePickup` (pedidos) | `yape`, `plin`, `card`, `cash` | Son conceptos distintos (servicio vs tienda), pero la UI comparte el enum `PaymentMethod` |
| Método de pago de pedido | `CULQI_ONLINE`, `CULQI_QR`, `CONTRAENTREGA_EFECTIVO`, `CONTRAENTREGA_POS` | `cash`, `card`, `yapePlin`, `storePickup` | `yape`, `plin`, `card`, `cash` | `storePickup` no tiene equivalente directo; `CULQI_QR` agrupa Yape/Plin |
| Categoría de producto | Texto libre (`'Memorias RAM'`, `'Refrigeración'`) | Códigos (`ram`, `thermal_paste`) | Códigos (`ram`, `thermal_paste`) | El filtro por categoría no encuentra coincidencias |
| Motivo de incidencia | `ACOSO`, `PRECIO_ABUSIVO`, `NO_SE_PRESENTO`, `DANOS_EQUIPO`, `LENGUAJE_INAPROPIADO`, `OTRO` | — | Texto libre (“Demora excesiva…”, “Cancelación sin justificación…”) | No se puede mapear sin ampliar el enum |
| Rol | `cliente`, `tecnico`, `sucursal`, `admin` | `client`, `technician`, `branch` (sin admin) | `client`, `technician`, `branch`, `admin` | Correcto por plataforma; documentar que admin es solo web |

**Recomendación:** definir un **único diccionario de estados** (tabla de referencia o enum compartido) y una capa de mapeo explícita en backend. No dejar que cada frontend invente su propio enum.

---

## 7. Problemas de integridad y modelado (relevantes para la tesis)

Aunque no bloquean pantallas, son debilidades que un jurado puede observar:

1. **La penalización se pierde.** `cancelSolicitud` resta `0.20` a `Usuario.calificacion_promedio`, pero `createRating` recalcula ese campo como `AVG(Resena.puntuacion)` y borra la penalización. Debe separarse “promedio de reseñas” de “puntos de penalización” (o usar una calificación efectiva calculada).
2. **Tres fuentes de precio.** `Categoria.precio_base`, `Especialidad.precio_referencial_mercado` y `ReferenciaPrecioMercado.precio_promedio_mercado` compiten por alimentar el algoritmo. Hay que definir precedencia y dejar una sola fuente vigente.
3. **`ReferenciaPrecioMercado` sin unicidad.** Puede haber varias filas por especialidad sin marcar cuál está vigente.
4. **Borrados en cascada destruyen historial.** `Pedido.Sucursal_id ON DELETE CASCADE`, `Pedido.comprador_id ON DELETE CASCADE` y `Resena` en cascada eliminan evidencia histórica y financiera. Usar `RESTRICT` + borrado lógico (`estado`).
5. **`Resena` sin unicidad** (ver 5.7).
6. **`OfertasTecnico` sin CHECK:** permite ofertas sin técnico y sin sucursal, o con ambos a la vez.
7. **`Resena.puntuacion` sin CHECK 1..5.**
8. **`CodigoValidacion` sin control de intentos** niFecha de creación; vulnerable a fuerza bruta.
9. **Nomenclatura mixta:** tablas `PascalCase`, columnas `Usuario_id` (Pascal + snake), tabla `Ubicaciones` en plural. No es un error, pero encarece el mantenimiento y complica el mapeo ORM.
10. **`SolicitudServicio.fecha_solicitud DATE` duplica `creado_en TIMESTAMP`.** Elegir uno como fuente de verdad.
11. **`Sucursal.Usuario_id` es 1:1 y nullable.** Una sede J&P sin gestor (como la semilla de Los Olivos) no puede iniciar sesión ni administrar su catálogo. Definir si el admin la gestiona o si se asigna un gestor.
12. **Sin bitácora de acciones admin.** Solo se guarda `revisado_por_admin_id`, no quién cambió qué ni cuándo.
13. **Sin kardex de inventario.** `Producto.stock` se ajusta desde la UI, pero no hay historial de entradas/salidas; no se puede auditar una merma.
14. **Índices faltantes para las pantallas reales:** feed de solicitudes por fecha/estado, mensajes por sala+fecha, reseñas por destinatario+fecha, pedidos por fecha.
15. **`Pedido.igv` vs `total`:** las semillas asumen precios con IGV incluido; el backend suma el IGV aparte. Definir la regla y aplicarla en un solo lugar.

---

## 8. Propuesta de modelo v2 (DDL listo para adaptar)

> **Regla del proyecto:** mantener `Servicio_tecnico.sql` como única fuente de verdad. Los bloques siguientes están pensados para insertarse como tablas 23+ y como `ALTER TABLE` dentro del mismo archivo, no como migraciones fragmentadas.

### 8.1 Nuevas tablas

```sql
-- =============================================================================
-- 23. Notificacion
-- =============================================================================
CREATE TABLE IF NOT EXISTS `servicio_tecnico`.`Notificacion` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `Usuario_id` INT NOT NULL,
  `titulo` VARCHAR(120) NOT NULL,
  `mensaje` TEXT NOT NULL,
  `tipo` ENUM(
    'SERVICIO_NUEVA_OFERTA', 'SERVICIO_OFERTA_ACEPTADA', 'SERVICIO_EN_CAMINO',
    'SERVICIO_EN_PUNTO', 'SERVICIO_EN_PROGRESO', 'SERVICIO_FINALIZADO',
    'PEDIDO_NUEVO', 'PEDIDO_ESTADO', 'CHAT_NUEVO_MENSAJE', 'SISTEMA'
  ) NOT NULL DEFAULT 'SISTEMA',
  `referencia_tipo` ENUM('SOLICITUD', 'PEDIDO', 'CHAT', 'USUARIO') NULL,
  `referencia_id` INT NULL,
  `url_accion` VARCHAR(255) NULL COMMENT 'Ruta interna: /client/appointment/12',
  `leido` TINYINT(1) NOT NULL DEFAULT 0,
  `leido_en` DATETIME NULL,
  `creado_en` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_notif_usuario_leido` (`Usuario_id` ASC, `leido` ASC, `creado_en` DESC),
  CONSTRAINT `fk_Notificacion_Usuario`
    FOREIGN KEY (`Usuario_id`) REFERENCES `servicio_tecnico`.`Usuario` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE = InnoDB DEFAULT CHARACTER SET = utf8mb4;

-- =============================================================================
-- 24. MovimientoBilletera
-- =============================================================================
CREATE TABLE IF NOT EXISTS `servicio_tecnico`.`MovimientoBilletera` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `Tecnico_id` INT NOT NULL,
  `SolicitudServicio_id` INT NULL,
  `Pedido_id` INT NULL,
  `tipo_movimiento` ENUM(
    'INGRESO_SERVICIO', 'COMISION_PLATAFORMA', 'RECARGA_SALDO',
    'RETIRO_BANCARIO', 'AJUSTE_ADMIN'
  ) NOT NULL,
  `monto` DECIMAL(10,2) NOT NULL COMMENT 'Negativo para débitos',
  `saldo_resultante` DECIMAL(10,2) NOT NULL,
  `metodo_pago` ENUM('EFECTIVO', 'YAPE', 'PLIN', 'TARJETA_CULQI', 'SALDO_BILLETERA', 'TRANSFERENCIA') NULL,
  `estado` ENUM('PENDIENTE', 'CONFIRMADO', 'RECHAZADO') NOT NULL DEFAULT 'CONFIRMADO',
  `descripcion` VARCHAR(255) NOT NULL,
  `creado_en` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_mov_tecnico_fecha` (`Tecnico_id` ASC, `creado_en` DESC),
  CONSTRAINT `fk_Movimiento_Tecnico`
    FOREIGN KEY (`Tecnico_id`) REFERENCES `servicio_tecnico`.`Tecnico` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_Movimiento_Solicitud`
    FOREIGN KEY (`SolicitudServicio_id`) REFERENCES `servicio_tecnico`.`SolicitudServicio` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_Movimiento_Pedido`
    FOREIGN KEY (`Pedido_id`) REFERENCES `servicio_tecnico`.`Pedido` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE = InnoDB DEFAULT CHARACTER SET = utf8mb4;

-- =============================================================================
-- 25. SolicitudRetiro (payout)
-- =============================================================================
CREATE TABLE IF NOT EXISTS `servicio_tecnico`.`SolicitudRetiro` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `Tecnico_id` INT NOT NULL,
  `monto` DECIMAL(10,2) NOT NULL,
  `metodo_retiro` ENUM('TRANSFERENCIA_BANCARIA', 'YAPE', 'PLIN') NOT NULL,
  `cuenta_destino` VARCHAR(60) NOT NULL,
  `titular_cuenta` VARCHAR(120) NOT NULL,
  `estado` ENUM('PENDIENTE', 'APROBADO', 'RECHAZADO', 'PAGADO') NOT NULL DEFAULT 'PENDIENTE',
  `motivo_rechazo` TEXT NULL,
  `revisado_por_admin_id` INT NULL,
  `creado_en` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `procesado_en` DATETIME NULL,
  PRIMARY KEY (`id`),
  INDEX `idx_retiro_tecnico` (`Tecnico_id` ASC, `estado` ASC),
  CONSTRAINT `fk_Retiro_Tecnico`
    FOREIGN KEY (`Tecnico_id`) REFERENCES `servicio_tecnico`.`Tecnico` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_Retiro_Admin`
    FOREIGN KEY (`revisado_por_admin_id`) REFERENCES `servicio_tecnico`.`Usuario` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE = InnoDB DEFAULT CHARACTER SET = utf8mb4;

-- =============================================================================
-- 26. Comprobante
-- =============================================================================
CREATE TABLE IF NOT EXISTS `servicio_tecnico`.`Comprobante` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `Pedido_id` INT NOT NULL,
  `tipo` ENUM('BOLETA', 'FACTURA', 'NOTA_VENTA') NOT NULL DEFAULT 'BOLETA',
  `serie` VARCHAR(10) NOT NULL,
  `numero` VARCHAR(20) NOT NULL,
  `ruc_cliente` VARCHAR(20) NULL,
  `razon_social` VARCHAR(150) NULL,
  `monto_total` DECIMAL(10,2) NOT NULL,
  `igv` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `moneda` CHAR(3) NOT NULL DEFAULT 'PEN',
  `url_pdf` VARCHAR(255) NULL,
  `url_xml` VARCHAR(255) NULL,
  `estado_sunat` ENUM('PENDIENTE', 'ACEPTADO', 'RECHAZADO', 'ANULADO') NOT NULL DEFAULT 'PENDIENTE',
  `creado_en` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE INDEX `uq_comprobante_pedido` (`Pedido_id` ASC),
  UNIQUE INDEX `uq_comprobante_serie_numero` (`serie` ASC, `numero` ASC),
  CONSTRAINT `fk_Comprobante_Pedido`
    FOREIGN KEY (`Pedido_id`) REFERENCES `servicio_tecnico`.`Pedido` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE = InnoDB DEFAULT CHARACTER SET = utf8mb4;

-- =============================================================================
-- 27. MensajeChatLectura (leído por usuario)
-- =============================================================================
CREATE TABLE IF NOT EXISTS `servicio_tecnico`.`MensajeChatLectura` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `MensajeChat_id` INT NOT NULL,
  `Usuario_id` INT NOT NULL,
  `leido_en` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE INDEX `uq_lectura_mensaje_usuario` (`MensajeChat_id` ASC, `Usuario_id` ASC),
  CONSTRAINT `fk_Lectura_Mensaje`
    FOREIGN KEY (`MensajeChat_id`) REFERENCES `servicio_tecnico`.`MensajeChat` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_Lectura_Usuario`
    FOREIGN KEY (`Usuario_id`) REFERENCES `servicio_tecnico`.`Usuario` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE = InnoDB DEFAULT CHARACTER SET = utf8mb4;

-- =============================================================================
-- 28. CategoriaProducto (normaliza el texto libre de Producto.categoria)
-- =============================================================================
CREATE TABLE IF NOT EXISTS `servicio_tecnico`.`CategoriaProducto` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `codigo` VARCHAR(30) NOT NULL COMMENT 'storage, ram, gpu, power_supply, ...',
  `nombre` VARCHAR(80) NOT NULL,
  `icono` VARCHAR(50) NULL,
  PRIMARY KEY (`id`),
  UNIQUE INDEX `uq_categoria_producto_codigo` (`codigo` ASC)
) ENGINE = InnoDB DEFAULT CHARACTER SET = utf8mb4;

-- =============================================================================
-- 29. ResenaEtiqueta (catálogo de etiquetas de la UI)
-- =============================================================================
CREATE TABLE IF NOT EXISTS `servicio_tecnico`.`ResenaEtiqueta` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `nombre` VARCHAR(60) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE INDEX `uq_resena_etiqueta_nombre` (`nombre` ASC)
) ENGINE = InnoDB DEFAULT CHARACTER SET = utf8mb4;

-- =============================================================================
-- 30. ResenaEtiquetaDetalle (N:M reseña ↔ etiqueta)
-- =============================================================================
CREATE TABLE IF NOT EXISTS `servicio_tecnico`.`ResenaEtiquetaDetalle` (
  `Resena_id` INT NOT NULL,
  `ResenaEtiqueta_id` INT NOT NULL,
  PRIMARY KEY (`Resena_id`, `ResenaEtiqueta_id`),
  CONSTRAINT `fk_Red_Resena`
    FOREIGN KEY (`Resena_id`) REFERENCES `servicio_tecnico`.`Resena` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_Red_Etiqueta`
    FOREIGN KEY (`ResenaEtiqueta_id`) REFERENCES `servicio_tecnico`.`ResenaEtiqueta` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE = InnoDB DEFAULT CHARACTER SET = utf8mb4;
```

### 8.2 `ALTER TABLE` sobre tablas existentes

```sql
-- Usuario: dirección, penalización separada y calificación efectiva
ALTER TABLE `servicio_tecnico`.`Usuario`
  ADD COLUMN `direccion` VARCHAR(255) NULL AFTER `telefono`,
  ADD COLUMN `distrito` VARCHAR(100) NULL AFTER `direccion`,
  ADD COLUMN `puntos_penalizacion` DECIMAL(5,2) NOT NULL DEFAULT 0.00
    COMMENT 'Se resta a la calificación, sin destruir el promedio de reseñas',
  ADD COLUMN `calificacion_efectiva` DECIMAL(3,2)
    AS (GREATEST(1.00, `calificacion_promedio` - `puntos_penalizacion`)) STORED;

-- SolicitudServicio: agenda, distrito, modalidad y motivo normalizado
ALTER TABLE `servicio_tecnico`.`SolicitudServicio`
  ADD COLUMN `distrito` VARCHAR(100) NULL AFTER `direccion_texto`,
  ADD COLUMN `modalidad` ENUM('DOMICILIO', 'TALLER_SUCURSAL') NOT NULL DEFAULT 'DOMICILIO'
    AFTER `tipo_solicitud`,
  ADD COLUMN `franja_horaria` VARCHAR(30) NULL
    COMMENT 'Ej: 09:00 AM - 11:00 AM',
  ADD COLUMN `notas_tecnicas` TEXT NULL,
  ADD COLUMN `motivo_cancelacion_codigo` ENUM(
    'DEMORA_TECNICO', 'CANCELACION_CLIENTE', 'PRECIO_NO_RESPETADO',
    'NO_SE_PRESENTO', 'PROBLEMA_TECNICO', 'OTRO'
  ) NULL,
  ADD COLUMN `duracion_real_min` INT NULL,
  MODIFY COLUMN `estado` ENUM(
    'PENDIENTE', 'OFERTADO', 'ASIGNADO', 'EN_CAMINO', 'EN_PUNTO',
    'EN_DIAGNOSTICO', 'EN_PROGRESO', 'CONFIRMADO', 'COMPLETADO',
    'CANCELADO', 'ANULADO'
  ) NOT NULL DEFAULT 'PENDIENTE';

-- ChatSala: soporte cliente ↔ sucursal y chat por pedido
ALTER TABLE `servicio_tecnico`.`ChatSala`
  MODIFY COLUMN `SolicitudServicio_id` INT NULL,
  MODIFY COLUMN `Tecnico_id` INT NULL,
  ADD COLUMN `Sucursal_id` INT NULL AFTER `Tecnico_id`,
  ADD COLUMN `Pedido_id` INT NULL AFTER `Sucursal_id`,
  ADD UNIQUE INDEX `uq_chat_pedido` (`Pedido_id` ASC),
  ADD INDEX `idx_chat_sucursal` (`Sucursal_id` ASC),
  ADD CONSTRAINT `fk_ChatSala_Sucursal`
    FOREIGN KEY (`Sucursal_id`) REFERENCES `servicio_tecnico`.`Sucursal` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_ChatSala_Pedido`
    FOREIGN KEY (`Pedido_id`) REFERENCES `servicio_tecnico`.`Pedido` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE;

-- MensajeChat: adjuntos y ubicación
ALTER TABLE `servicio_tecnico`.`MensajeChat`
  ADD COLUMN `adjunto_url` VARCHAR(255) NULL AFTER `contenido`,
  ADD COLUMN `latitud` DECIMAL(10,8) NULL AFTER `adjunto_url`,
  ADD COLUMN `longitud` DECIMAL(11,8) NULL AFTER `latitud`;

-- Sucursal: configuración Culqi, delivery y contador de reseñas
ALTER TABLE `servicio_tecnico`.`Sucursal`
  ADD COLUMN `culqi_public_key` VARCHAR(100) NULL,
  ADD COLUMN `culqi_merchant_code` VARCHAR(100) NULL,
  ADD COLUMN `culqi_habilitado` TINYINT(1) NOT NULL DEFAULT 0,
  ADD COLUMN `costo_envio_base` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  ADD COLUMN `qr_url` VARCHAR(255) NULL,
  ADD COLUMN `total_resenas` INT NOT NULL DEFAULT 0;

-- Producto: campos que ya pinta el catálogo
ALTER TABLE `servicio_tecnico`.`Producto`
  ADD COLUMN `precio_original` DECIMAL(10,2) NULL AFTER `precio`,
  ADD COLUMN `especificaciones` JSON NULL,
  ADD COLUMN `destacado` TINYINT(1) NOT NULL DEFAULT 0,
  ADD COLUMN `calificacion_promedio` DECIMAL(3,2) NOT NULL DEFAULT 0.00,
  ADD COLUMN `total_valoraciones` INT NOT NULL DEFAULT 0,
  ADD COLUMN `CategoriaProducto_id` INT NULL,
  ADD CONSTRAINT `fk_Producto_CategoriaProducto`
    FOREIGN KEY (`CategoriaProducto_id`) REFERENCES `servicio_tecnico`.`CategoriaProducto` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE;

-- Pedido: recojo, horas y totales
ALTER TABLE `servicio_tecnico`.`Pedido`
  MODIFY COLUMN `estado` ENUM(
    'PENDIENTE_PAGO', 'PAGADO', 'EN_PREPARACION', 'LISTO_PARA_RECOJO',
    'EN_CAMINO', 'EN_PUNTO_ENTREGA', 'ENTREGADO', 'CANCELADO'
  ) NOT NULL DEFAULT 'PENDIENTE_PAGO',
  ADD COLUMN `hora_pago` DATETIME NULL,
  ADD COLUMN `hora_preparacion` DATETIME NULL,
  ADD COLUMN `hora_listo_recojo` DATETIME NULL,
  ADD COLUMN `descuento` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  ADD COLUMN `moneda` CHAR(3) NOT NULL DEFAULT 'PEN';

-- Resena: etiquetas y reseñas de sucursal/producto
ALTER TABLE `servicio_tecnico`.`Resena`
  MODIFY COLUMN `SolicitudServicio_id` INT NULL,
  MODIFY COLUMN `para_usuario_id` INT NULL,
  ADD COLUMN `tipo_resena` ENUM('SERVICIO', 'PRODUCTO', 'SUCURSAL')
    NOT NULL DEFAULT 'SERVICIO',
  ADD COLUMN `Sucursal_id` INT NULL,
  ADD COLUMN `Producto_id` INT NULL,
  ADD UNIQUE INDEX `uq_resena_servicio_autor` (`SolicitudServicio_id` ASC, `de_usuario_id` ASC),
  ADD INDEX `idx_resena_sucursal` (`Sucursal_id` ASC),
  ADD INDEX `idx_resena_producto` (`Producto_id` ASC),
  ADD CONSTRAINT `chk_resena_puntuacion` CHECK (`puntuacion` BETWEEN 1 AND 5),
  ADD CONSTRAINT `fk_Resena_Sucursal`
    FOREIGN KEY (`Sucursal_id`) REFERENCES `servicio_tecnico`.`Sucursal` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_Resena_Producto`
    FOREIGN KEY (`Producto_id`) REFERENCES `servicio_tecnico`.`Producto` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE;

-- Tecnico: agregados para la UI (o reemplazar por vistas)
ALTER TABLE `servicio_tecnico`.`Tecnico`
  ADD COLUMN `ganancias_totales` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  ADD COLUMN `total_servicios_completados` INT NOT NULL DEFAULT 0,
  ADD COLUMN `total_ofertas_enviadas` INT NOT NULL DEFAULT 0,
  ADD COLUMN `total_ofertas_aceptadas` INT NOT NULL DEFAULT 0,
  ADD COLUMN `total_entregas_a_tiempo` INT NOT NULL DEFAULT 0;

-- CodigoValidacion: control de intentos y reenvío
ALTER TABLE `servicio_tecnico`.`CodigoValidacion`
  ADD COLUMN `intentos` INT NOT NULL DEFAULT 0,
  ADD COLUMN `creado_en` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ADD COLUMN `reenviado_en` DATETIME NULL;

-- OfertasTecnico: exactamente un oferente
ALTER TABLE `servicio_tecnico`.`OfertasTecnico`
  ADD CONSTRAINT `chk_oferta_un_oferente`
    CHECK (
      (`Tecnico_id` IS NOT NULL AND `Sucursal_id` IS NULL)
      OR (`Tecnico_id` IS NULL AND `Sucursal_id` IS NOT NULL)
    );
```

### 8.3 Índices y vistas recomendadas

```sql
CREATE INDEX `idx_solicitud_fecha` ON `servicio_tecnico`.`SolicitudServicio` (`creado_en` DESC);
CREATE INDEX `idx_solicitud_distrito_estado` ON `servicio_tecnico`.`SolicitudServicio` (`distrito` ASC, `estado` ASC);
CREATE INDEX `idx_pedido_fecha` ON `servicio_tecnico`.`Pedido` (`creado_en` DESC);
CREATE INDEX `idx_mensaje_sala_fecha` ON `servicio_tecnico`.`MensajeChat` (`ChatSala_id` ASC, `creado_en` ASC);
CREATE INDEX `idx_resena_destino_fecha` ON `servicio_tecnico`.`Resena` (`para_usuario_id` ASC, `creado_en` DESC);

-- Métricas que la UI muestra y hoy no se calculan
CREATE OR REPLACE VIEW `vw_tecnico_stats` AS
SELECT
  t.id AS tecnico_id,
  COUNT(DISTINCT CASE WHEN s.estado = 'COMPLETADO' THEN s.id END) AS servicios_completados,
  ROUND(AVG(r.puntuacion), 2) AS calificacion_promedio,
  COUNT(DISTINCT r.id) AS total_resenas,
  COUNT(DISTINCT o.id) AS ofertas_enviadas,
  COUNT(DISTINCT CASE WHEN o.estado = 'ACEPTADA' THEN o.id END) AS ofertas_aceptadas,
  ROUND(
    100 * COUNT(DISTINCT CASE WHEN o.estado = 'ACEPTADA' THEN o.id END)
    / NULLIF(COUNT(DISTINCT o.id), 0), 1
  ) AS tasa_aceptacion
FROM `Tecnico` t
LEFT JOIN `SolicitudServicio` s ON s.Tecnico_id = t.id
LEFT JOIN `Resena` r ON r.para_usuario_id = t.Usuario_id
LEFT JOIN `OfertasTecnico` o ON o.Tecnico_id = t.id
GROUP BY t.id;

CREATE OR REPLACE VIEW `vw_sucursal_resumen` AS
SELECT
  s.id AS sucursal_id,
  s.nombre,
  s.calificacion AS calificacion_promedio,
  s.total_resenas,
  COUNT(DISTINCT t.id) AS tecnicos_adscritos,
  COUNT(DISTINCT CASE WHEN t.disponible = 1 THEN t.id END) AS tecnicos_disponibles
FROM `Sucursal` s
LEFT JOIN `Tecnico` t ON t.Sucursal_id = s.id
GROUP BY s.id, s.nombre, s.calificacion, s.total_resenas;

CREATE OR REPLACE VIEW `vw_admin_demanda_distrito` AS
SELECT
  COALESCE(s.distrito, 'SIN DISTRITO') AS distrito,
  COUNT(*) AS total_solicitudes,
  SUM(CASE WHEN s.estado = 'COMPLETADO' THEN 1 ELSE 0 END) AS completadas,
  SUM(CASE WHEN s.estado = 'CANCELADO' THEN 1 ELSE 0 END) AS canceladas
FROM `SolicitudServicio` s
GROUP BY COALESCE(s.distrito, 'SIN DISTRITO');

CREATE OR REPLACE VIEW `vw_wallet_resumen` AS
SELECT
  t.id AS tecnico_id,
  t.saldo_billetera AS saldo_disponible,
  t.comision_pendiente AS comision_pendiente,
  t.ganancias_totales,
  COALESCE(SUM(CASE WHEN m.tipo_movimiento = 'INGRESO_SERVICIO' THEN m.monto ELSE 0 END), 0) AS ingresos_historicos
FROM `Tecnico` t
LEFT JOIN `MovimientoBilletera` m ON m.Tecnico_id = t.id
GROUP BY t.id, t.saldo_billetera, t.comision_pendiente, t.ganancias_totales;
```

---

## 9. Plan de ejecución sugerido

| Fase | Qué hacer | Archivos | Esfuerzo |
| :--- | :--- | :--- | :---: |
| **0. P0 backend** | Corregir nombres de columnas (`precio_estimado_sistema`, `precio_final_acordado`, `foto_di_frontal_url`, `foto_di_dorsal_url`) y reemplazar `Tecnico_has_Especialidad` por `TarifaTecnicoServicio` | `backend/src/modules/**/repositories/*.ts` | 2–4 h |
| **1. Flujo de registro** | Forzar `estado_revision_admin = 'PENDIENTE'` para técnicos, `tipo_sucursal = 'EXTERNA'` y `estado_aprobacion = 'PENDIENTE'` para tiendas externas; guardar certificados y `nivel_prestigio` | `auth.repository.ts`, `auth` use cases | 3–5 h |
| **2. P1 esquema** | Aplicar `Notificacion`, `MovimientoBilletera`, `SolicitudRetiro`, `Comprobante`, `ChatSala`/`MensajeChat`, `Sucursal`, `Producto`, `Resena`, `SolicitudServicio`, `Pedido` | `base_de_datos/Servicio_tecnico.sql` + semillas | 1–2 días |
| **3. Contratos** | Homologar estados y enums en backend + móvil + web; crear mapeadores explícitos | `domain/*`, `service_models.dart`, `types.ts` | 1 día |
| **4. Vistas y reportes** | Implementar `vw_tecnico_stats`, `vw_sucursal_resumen`, `vw_admin_demanda_distrito`, `vw_wallet_resumen` | SQL + endpoints admin | 1 día |
| **5. P2 (opcional)** | Kardex `MovimientoInventario`, `HistorialEstadoSolicitud`, `Favorito`, horarios estructurados, auditoría admin, cupones | SQL + backend | 2–3 días |

---

## 10. Checklist de aceptación con la UI

- [ ] `POST /api/services` inserta una solicitud sin error y devuelve `precio_estimado_sistema`.
- [ ] El panel admin lista técnicos con fotos DNI (`foto_di_*`) y certificados.
- [ ] Un técnico nuevo queda en `PENDIENTE` y aparece en la bandeja del admin.
- [ ] Una tienda externa queda en `PENDIENTE` y no puede publicar catálogo hasta aprobarse.
- [ ] `GET /api/technicians/wallet` devuelve saldo, ganancias y movimientos.
- [ ] El cliente puede abrir un chat con la sucursal sobre un pedido.
- [ ] El chat muestra adjuntos y el contador de no leídos por usuario.
- [ ] La agenda muestra fecha + franja + modalidad + notas.
- [ ] El catálogo filtra por `ram`, `storage`, etc. y muestra precio original, specs y rating.
- [ ] `BranchSettingsView` guarda y recupera las llaves Culqi y el costo de delivery.
- [ ] El pedido avanza a `LISTO_PARA_RECOJO` y se puede descargar la boleta.
- [ ] El admin ve demanda por distrito y cancelaciones por motivo.
- [ ] La reputación del técnico refleja reseñas **y** penalizaciones sin que una borre a la otra.

---

[← Gaps y Mejoras](./03_ANALISIS_GAPS_Y_MEJORAS.md) | [Índice de Base de Datos](./README.md)
