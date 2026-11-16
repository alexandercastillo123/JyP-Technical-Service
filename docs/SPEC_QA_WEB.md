# SPEC — Correcciones QA Web (Cliente, Técnico y Sucursal)

| Campo | Valor |
|---|---|
| **Documento** | SPEC-QA-WEB-001 |
| **Versión** | 1.1 (decisiones cerradas) |
| **Fecha** | 10/11/2026 |
| **Origen** | `docs/QA_WEB.md` — levantamiento del 09/11/2026 |
| **Alcance** | Web React/Vite (`jyp_technical_service_web`), API Node/Express (`backend`) y ajuste puntual en móvil (`jyp_technical_service_mobile`) |
| **Estado** | Aprobado — decisiones D-01 a D-04 cerradas |

---

## 1. Objetivo

Corregir las 7 observaciones registradas en el QA web, respetando la arquitectura existente
(fachada reactiva `mockDatabase` sobre la API real y protección JWT de `/uploads`), sin
introducir dependencias nuevas ni migraciones de base de datos.

## 2. Alcance

### 2.1 Incluido
- Carga del catálogo de productos para el rol cliente.
- Eliminación del campo "Sede Asignada" del perfil.
- Corrección del avance de estado de la cita para el técnico, incluyendo la relajación de la
  regla de doble confirmación en el backend.
- Separación de las pantallas "Mercado de Solicitudes" y "Trabajo Activo & Billetera".
- Descripción de la solicitud en "Despacho en Vivo".
- Imagen obligatoria en el alta de producto: web, API y **actualización del móvil** para que
  siga pudiendo crear productos.
- Acción de quitar producto (borrado lógico) con endpoint y permisos.

### 2.2 Excluido
- Rediseño visual general, temas o tipografías.
- Otros cambios en la app móvil distintos del alta de producto con imagen.
- Nuevas notificaciones push, correos o eventos Socket.IO derivados de estas correcciones.
- Migraciones de base de datos (todas las columnas necesarias ya existen).

## 3. Actores y permisos

| Actor | Puede |
|---|---|
| Cliente | Ver catálogo por sucursal. |
| Técnico | Avanzar `ASIGNADO → EN_CAMINO → EN_PUNTO → EN_DIAGNOSTICO → EN_PROGRESO → COMPLETADO`. |
| Sucursal | Ver solicitudes con descripción; crear/editar/eliminar productos de **su** sucursal. |
| Admin | Crear/editar productos; **no** elimina productos (D-04). |

## 4. Glosario de estados del servicio

```
PENDIENTE → OFERTADO → ASIGNADO → EN_CAMINO → EN_PUNTO → EN_DIAGNOSTICO → EN_PROGRESO → COMPLETADO
```

- `EN_PROGRESO` se habilita con la **confirmación del técnico asignado** (D-01). La sucursal dueña
  y el admin también pueden ejecutar la transición. El campo `confirmado_por` pasa a ser opcional
  y se conserva únicamente con fines de auditoría/compatibilidad con el móvil.
- `CANCELADO` / `ANULADO` son terminales.
- El dominio web mapea `EN_PUNTO` a un nuevo valor `on_site`.

---

## 5. Requerimientos funcionales

### RF-01 — Catálogo de productos visible para el cliente (QA #1, Alta)

**Descripción.** Al ingresar a una sucursal, el cliente debe ver el catálogo de productos
asociados a esa sucursal, y los contadores de stock por tienda deben ser correctos.

**Causa raíz.** `loadClientData()` no carga `GET /store/productos`; `mockDb.products` queda vacío
para el rol cliente y `App.tsx` filtra ese array por sucursal.

**Requerimientos**
- RF-01.1 Al inicializar sesión de cliente, cargar `GET /api/store/productos` y mapear cada
  producto incluyendo `Sucursal_id ?? sucursal_id`.
- RF-01.2 Si la llamada falla, dejar `products = []` sin bloquear el resto de la carga.
- RF-01.3 No modificar el backend: el endpoint ya existe y es público.

**Criterios de aceptación**
- CA-01.1 El cliente entra a "Tiendas y Productos", selecciona una sucursal y ve sus productos.
- CA-01.2 El contador "componentes en stock" de cada tarjeta coincide con los productos de esa sucursal.
- CA-01.3 Si la sucursal no tiene productos, se mantiene el estado vacío actual.

---

### RF-02 — Quitar "Sede Asignada" del perfil (QA #2, Baja)

**Descripción.** El perfil de usuario no debe mostrar el campo "Sede Asignada".

**Causa raíz.** `ProfileView.tsx` renderiza un input deshabilitado con el valor fijo
`"J&P Sucursal Miraflores"`.

**Requerimientos**
- RF-02.1 Eliminar el bloque del campo y su etiqueta.
- RF-02.2 Reacomodar el grid para que "Documento DNI / RUC" no quede en una celda vacía.
- RF-02.3 No alterar los datos enviados por `onUpdateProfile`.

**Criterios de aceptación**
- CA-02.1 La vista de perfil no contiene el texto "Sede Asignada".
- CA-02.2 Guardar cambios sigue funcionando.

---

### RF-03 — Avance de estado de la cita (QA #3, Crítica)

**Descripción.** El técnico debe poder avanzar la cita por las etapas
En camino → Diagnóstico → Reparando → Finalizar, con persistencia y feedback visible.

**Causa raíz (múltiple)**
1. `App.handleUpdateStatus` sólo registra el error en consola; la UI no informa nada.
2. Se envía `EN_CAMINO → EN_DIAGNOSTICO` sin el paso obligatorio `EN_PUNTO`.
3. Se envía `EN_PROGRESO` sin `confirmado_por`, exigido por el backend.
4. `COMPLETADO` sólo es válido desde `EN_PROGRESO`.
5. `mapStatus` no contempla `EN_PUNTO` y lo muestra como `pending`.

**Requerimientos**
- RF-03.1 Agregar el estado `on_site` al dominio web y mapear `EN_PUNTO ↔ on_site`.
- RF-03.2 La fachada debe encadenar `EN_PUNTO` cuando se solicite `in_diagnosis` desde `on_the_way`.
- RF-03.3 La fachada debe enviar `confirmado_por = 'tecnico'` (auditoría) y publicar en
  `lastInfoMessage` los errores `400/403/409` del backend.
- RF-03.4 Botones del técnico, habilitados según el estado actual:
  - En Camino → `EN_CAMINO`
  - Diagnóstico → `EN_DIAGNOSTICO` (encadenado)
  - Reparando → `EN_PROGRESO` con `confirmado_por = 'tecnico'`
  - Finalizar → `COMPLETADO` (sólo si el estado es `EN_PROGRESO`)
  - No permitir reenviar el estado actual.
- RF-03.5 **Backend:** eliminar la exigencia de doble confirmación en `EN_PROGRESO`
  (`advance-state.usecase.ts` y `service.repository.ts`): la transición se permite al técnico
  asignado, la sucursal dueña y el admin, sin bloquear por `confirmaciones_inicio`.
  `confirmado_por` se mantiene opcional y, si viene, se registra en `confirmaciones_inicio`
  sin condicionar el avance.
- RF-03.6 El avance debe reflejarse en las vistas de cliente, técnico y sucursal (Socket.IO ya existente).

**Criterios de aceptación**
- CA-03.1 Un técnico avanza las cuatro etapas sin errores desde la web.
- CA-03.2 "Reparando" pasa la solicitud a `EN_PROGRESO` de inmediato, sin esperar confirmación del cliente.
- CA-03.3 Con el servicio en `EN_PROGRESO`, "Finalizar" lo marca `COMPLETADO`.
- CA-03.4 Ningún clic falla en silencio: todo error se muestra en el toast global.

---

### RF-04 — Pantallas independientes del técnico (QA #4, Alta)

**Descripción.** "Mercado de Solicitudes" y "Trabajo Activo & Billetera" deben mostrar pantallas
distintas, con contenido y funcionalidad propios.

**Causa raíz.** `App.tsx` renderiza `TechnicianPortalView` para ambas rutas y la vista alterna tabs.

**Requerimientos**
- RF-04.1 Crear `TechnicianMarketplaceView.tsx` con la lista de solicitudes abiertas, estados
  vacíos, modal de oferta/contraoferta, validación de `priceMin`/`priceMax`, `hasOffered` y
  aviso para técnicos internos de sucursal.
- RF-04.2 `TechnicianPortalView` conserva únicamente trabajos activos, billetera, disponibilidad
  y tarjeta de progresión de estado; se eliminan tabs y modal de oferta.
- RF-04.3 `App.tsx` enruta `tech-marketplace` y `tech-portal` a componentes distintos.
- RF-04.4 Mantener una clase pública por archivo y los nombres `*View` existentes.

**Criterios de aceptación**
- CA-04.1 El menú "Mercado de Solicitudes" no muestra billetera ni trabajos activos.
- CA-04.2 El menú "Trabajo Activo & Billetera" no muestra el listado del marketplace.
- CA-04.3 Enviar una oferta sigue funcionando igual que antes.

---

### RF-05 — Descripción en Despacho en Vivo (QA #5, Media)

**Descripción.** Cada tarjeta del tablero debe mostrar título **y** descripción de la solicitud.

**Causa raíz.** `LiveDispatchView` pinta título, dispositivo, dirección y técnico, pero no
`item.description`, que ya viene en el payload.

**Requerimientos**
- RF-05.1 Mostrar `item.description` bajo el título, con truncado visual a 2 líneas y texto
  completo accesible vía `title`.
- RF-05.2 No alterar el layout de columnas ni las acciones existentes.

**Criterios de aceptación**
- CA-05.1 Toda tarjeta con descripción la muestra; sin descripción no se renderiza un bloque vacío.

---

### RF-06 — Imagen obligatoria del producto (QA #6, Media)

**Descripción.** El formulario de alta de producto debe incluir "Imagen del producto" como
campo obligatorio y validarlo antes de guardar. La obligatoriedad se aplica también en la API
(D-03), por lo que el móvil debe actualizarse para seguir creando productos.

**Causa raíz.** `NewProductModal` no tiene selector de archivo y asigna siempre `PLACEHOLDER_IMAGE`;
`POST /store/products` sólo acepta JSON.

**Requerimientos**
- RF-06.1 Web: reutilizar `FilePickerField` con validación JPG/PNG/WEBP y máximo 5 MB.
- RF-06.2 Web: impedir el submit sin imagen, mostrando un mensaje de validación.
- RF-06.3 Web: enviar el formulario como `multipart/form-data` mediante `api.postForm`.
- RF-06.4 API: nuevo perfil `uploadProducto` en la carpeta `productos` y middleware
  `uploadProducto.single('imagen')` en `POST /store/products`.
- RF-06.5 API: **rechazar con `400`** el alta si no llega archivo `imagen` ni un `imagen_url`
  no vacío en el body.
- RF-06.6 API: si existe archivo, almacenar `fileUrl('productos', filename)` en `Producto.imagen_url`;
  normalizar a número los campos que llegan como texto en multipart.
- RF-06.7 Móvil: reemplazar el recuadro simulado de foto por `image_picker` real con vista previa
  y validación obligatoria; enviar el alta como multipart con el campo `imagen`.
- RF-06.8 La imagen debe visualizarse en inventario y catálogo del cliente (la web ya firma
  `/uploads` con `?token=`).

**Criterios de aceptación**
- CA-06.1 No se puede guardar un producto sin imagen desde la web.
- CA-06.2 La API responde `400` si se intenta crear un producto sin imagen ni URL.
- CA-06.3 La imagen subida se muestra en la tabla de inventario y en el catálogo del cliente.
- CA-06.4 El alta de producto desde el móvil funciona con imagen y `flutter analyze` pasa.

---

### RF-07 — Quitar producto del catálogo (QA #7, Alta)

**Descripción.** Debe existir una acción visible para eliminar un producto del catálogo.

**Causa raíz.** No hay acción en la UI ni endpoint de borrado; además
`DetallePedido.Producto_id` tiene FK `ON DELETE RESTRICT`, por lo que el borrado físico no es viable.

**Requerimientos**
- RF-07.1 API: `DELETE /api/store/products/:id` con `requireAuth` y `requireRole('sucursal')`.
- RF-07.2 API: verificar que el producto pertenece a la sucursal del usuario; `404` si no existe
  o no es suyo. El admin no tiene acceso a esta acción (D-04).
- RF-07.3 API: **borrado lógico** (`estado = 0`), conservando historial y FK.
- RF-07.4 API: el checkout debe rechazar productos con `estado = 0`.
- RF-07.5 Web: acción "Eliminar" en cada fila del inventario, con confirmación previa.
- RF-07.6 Web: tras eliminar, refrescar la tabla y el catálogo del cliente.

**Criterios de aceptación**
- CA-07.1 El producto desaparece del inventario de la sucursal y del catálogo del cliente.
- CA-07.2 Los pedidos históricos que lo contienen se siguen visualizando.
- CA-07.3 Un intento de compra con el ID de un producto eliminado responde con error controlado.

---

## 6. Requerimientos no funcionales

| ID | Requerimiento |
|---|---|
| RNF-01 | Seguridad: todo endpoint de escritura valida JWT y propiedad del recurso. |
| RNF-02 | Compatibilidad: `POST /store/products` sigue aceptando JSON con `imagen_url` para clientes existentes, pero exige imagen o URL. |
| RNF-03 | Sin dependencias nuevas: `image_picker` ya está en el móvil; la web no agrega paquetes. |
| RNF-04 | Tipado estricto: `tsc --noEmit` (backend) y `tsc -b` (web) sin errores; `flutter analyze` sin errores nuevos. |
| RNF-05 | UX: toda mutación fallida debe ser visible al usuario (toast `lastInfoMessage`). |
| RNF-06 | Convenciones: una clase pública por archivo, nombres `<Vista>View`. |
| RNF-07 | Idioma de la UI: español (es-PE), igual que el resto de la aplicación. |

---

## 7. Contratos de API

### 7.1 `GET /api/store/productos` — *existente, sin cambios*
- Query opcional: `sucursal_id`, `categoria`.
- Respuesta: `{ productos: Producto[] }` con `id`, `sucursal_id`, `nombre`, `precio`, `stock`,
  `sku`, `imagen_url`, `estado`, etc.

### 7.2 `POST /api/store/products` — *modificado*
- Auth: `sucursal` | `admin`.
- Content-Type: `multipart/form-data` (nuevo) o `application/json` (compatibilidad).
- Campos: `nombre` (req), `categoria`, `precio` (req), `stock` (req), `sku` (req), `descripcion`,
  `marca`, `garantia_meses`, `imagen` (archivo, req), `imagen_url` (alternativa en JSON).
- Regla: debe existir archivo `imagen` **o** `imagen_url` no vacío; si no, `400`.
- Respuesta `201`: `{ message: string, producto: Producto }`.
- Errores: `400` validación / imagen ausente / archivo inválido, `401`, `403`.

### 7.3 `DELETE /api/store/products/:id` — *nuevo*
- Auth: `sucursal` (dueña del producto). Admin sin acceso.
- Efecto: `estado = 0`; `404` si no pertenece a la sucursal.
- Respuesta `200`: `{ message: string, producto: Producto }`.
- Errores: `401`, `403`, `404`.

### 7.4 `PUT /api/services/:id/estado` — *modificado*
- Body: `{ nuevo_estado, confirmado_por?, ... }`.
- Reglas: transiciones de la sección 4. `EN_PROGRESO` ya **no** exige doble confirmación;
  lo habilita el técnico asignado, la sucursal dueña o el admin.
- `confirmado_por` es opcional; si viene, se registra en `confirmaciones_inicio` con fines de auditoría.
- Errores: `400` transición inválida, `403` permisos, `404`, `409` estado desactualizado.
- Respuesta: solicitud con detalle (sin el bloqueo por confirmación pendiente).

---

## 8. Plan de tareas

### 8.1 Backend

| ID | Tarea | Archivos | Depende de |
|---|---|---|---|
| BE-01 | Crear perfil `uploadProducto` (`productos`, imagen, 5 MB) | `shared/presentation/middlewares/upload.middleware.ts` | — |
| BE-02 | Aplicar multer a `POST /products` | `modules/store/presentation/routes/store.routes.ts` | BE-01 |
| BE-03 | `createProduct`: multipart, normalizar numéricos, resolver `imagen_url` y exigir imagen o URL | `modules/store/presentation/controllers/store.controller.ts` | BE-02 |
| BE-04 | Rechazar productos inactivos en checkout | `modules/store/infrastructure/repositories/store.repository.ts` | — |
| BE-05 | Agregar `deleteProduct` a la interfaz y repositorio (borrado lógico + ownership) | `store-repository.interface.ts`, `store.repository.ts` | — |
| BE-06 | Handler y ruta `DELETE /products/:id` (sólo sucursal) | `store.controller.ts`, `store.routes.ts` | BE-05 |
| BE-07 | Relajar `EN_PROGRESO`: permisos técnico/sucursal/admin y sin doble confirmación | `modules/services/application/use-cases/advance-state.usecase.ts` | — |
| BE-08 | Quitar el gate de doble confirmación y registrar confirmación opcional | `modules/services/infrastructure/repositories/service.repository.ts` | BE-07 |

### 8.2 Web

| ID | Tarea | Archivos | Depende de |
|---|---|---|---|
| WEB-01 | Agregar `on_site` al dominio y mapear `EN_PUNTO` en ambas direcciones | `domain/types.ts`, `data/api/apiMappers.ts` | — |
| WEB-02 | `updateServiceStatus`: `confirmadoPor`, encadenado `EN_PUNTO`, mensajes y errores | `data/mock/mockDatabase.ts` | WEB-01 |
| WEB-03 | `handleUpdateStatus` con `confirmadoPor` | `App.tsx` | WEB-02 |
| WEB-04 | Tarjeta del técnico: 4 etapas con habilitación por estado | `views/technician/TechnicianPortalView.tsx` | WEB-02 |
| WEB-05 | Cargar catálogo en sesión de cliente | `data/mock/mockDatabase.ts` | — |
| WEB-06 | Eliminar campo "Sede Asignada" | `views/profile/ProfileView.tsx` | — |
| WEB-07 | Mostrar descripción en el tablero de despacho | `views/branch/LiveDispatchView.tsx` | — |
| WEB-08 | Extraer `TechnicianMarketplaceView` y limpiar `TechnicianPortalView` | `views/technician/*` | — |
| WEB-09 | Enrutar ambas vistas de técnico por separado | `App.tsx` | WEB-08 |
| WEB-10 | Imagen obligatoria en el modal de producto | `components/NewProductModal.tsx` | BE-01..03 |
| WEB-11 | `createProduct` con `FormData` y manejo de errores | `data/mock/mockDatabase.ts`, `App.tsx` | WEB-10 |
| WEB-12 | Botón eliminar en inventario + handler + `deleteProduct` | `views/branch/InventoryManagementView.tsx`, `App.tsx`, `data/mock/mockDatabase.ts` | BE-06 |

### 8.3 Móvil (derivado de D-03)

| ID | Tarea | Archivos | Depende de |
|---|---|---|---|
| MOB-01 | `image_picker` real, vista previa y validación obligatoria en el alta de producto | `screens/branch/add_product_screen.dart` | — |
| MOB-02 | `addProduct` multipart con `imagen` (conservar `imagen_url` si aplica) y ajustar la firma del provider | `data/repositories/store_repository_impl.dart`, provider de tienda | BE-01..03, MOB-01 |

### 8.4 Orden de ejecución (hitos)

1. **H1 — Backend:** BE-01 → BE-02 → BE-03 → BE-04 → BE-05 → BE-06 → BE-07 → BE-08.
2. **H2 — Fachada y correcciones simples:** WEB-01, WEB-02, WEB-05, WEB-06, WEB-07.
3. **H3 — Flujo de estados:** WEB-03, WEB-04.
4. **H4 — Pantallas del técnico:** WEB-08, WEB-09.
5. **H5 — Catálogo (imagen y borrado):** WEB-10, WEB-11, WEB-12, MOB-01, MOB-02.
6. **H6 — Verificación integral.**

> H2, H4 y H5 pueden ejecutarse en paralelo una vez cerrado H1.

---

## 9. Estrategia de verificación

| ID | Verificación | Comando / método |
|---|---|---|
| V-01 | Backend compila | `cd backend && npm run lint` (`tsc --noEmit`) |
| V-02 | Web compila y lintea | `cd jyp_technical_service_web && npm run lint && npm run build` |
| V-03 | Móvil compila | `cd jyp_technical_service_mobile && flutter analyze` |
| V-04 | Catálogo del cliente | Login cliente → Tiendas → entrar a sucursal → ver productos y stock |
| V-05 | Perfil | Abrir perfil → ausencia de "Sede Asignada" |
| V-06 | Estados | Técnico recorre las 4 etapas hasta `COMPLETADO`; verificar en sucursal y cliente |
| V-07 | Pantallas del técnico | Navegar ambas opciones del menú y comprobar contenidos distintos |
| V-08 | Despacho | Verificar título + descripción en cada tarjeta |
| V-09 | Producto con imagen | Alta sin imagen (bloqueada en web y `400` en API) y con imagen (visible en ambos catálogos) |
| V-10 | Borrado | Eliminar producto, verificar desaparición e historial de pedidos intacto |

No se agregan tests automatizados: el repositorio no cuenta con infraestructura de pruebas web
ni de backend; la verificación es de compilación y manual guiada por los criterios de aceptación.

---

## 10. Riesgos y mitigaciones

| Riesgo | Impacto | Mitigación |
|---|---|---|
| La relajación de `EN_PROGRESO` elimina una salvaguarda de negocio | Medio | Decisión aprobada (D-01); la transición queda restringida a técnico asignado, sucursal dueña y admin, y se conserva el registro de `confirmaciones_inicio` para auditoría. |
| La API obligatoria de imagen rompe el móvil | Alto | Incluir MOB-01/MOB-02 en el mismo cambio (D-03). |
| Borrado físico rompe `DetallePedido` (FK RESTRICT) | Alto | Borrado lógico `estado = 0` (D-02). |
| Carritos en `localStorage` con productos eliminados | Medio | Checkout rechaza productos inactivos (BE-04). |
| `/uploads` exige JWT | Bajo | `absoluteUrl` ya añade `?token=` en la web autenticada. |
| Errores silenciosos en mutaciones | Medio | RNF-05: publicar mensajes en `lastInfoMessage`. |

---

## 11. Acta de decisiones

| ID | Decisión | Resolución aprobada |
|---|---|---|
| **D-01** | Alcance de `EN_PROGRESO` | **Solo técnico (relajar backend):** se elimina la doble confirmación; el técnico asignado, la sucursal dueña o el admin avanzan a "Reparando". `confirmado_por` queda opcional. |
| **D-02** | Alcance de "quitar producto" | **Borrado lógico siempre** (`estado = 0`), conservando historial y FK. |
| **D-03** | Obligatoriedad de la imagen | **Web + API obligatorias**; se actualiza el móvil en el mismo cambio para enviar la imagen. |
| **D-04** | Eliminación por admin | **Sólo sucursal dueña**; el admin no elimina productos. |

---

## 12. Trazabilidad QA → requerimientos → tareas

| QA | Requerimiento | Backend | Web | Móvil |
|---|---|---|---|---|
| #1 | RF-01 | — | WEB-05 | — |
| #2 | RF-02 | — | WEB-06 | — |
| #3 | RF-03 | BE-07, BE-08 | WEB-01, WEB-02, WEB-03, WEB-04 | — |
| #4 | RF-04 | — | WEB-08, WEB-09 | — |
| #5 | RF-05 | — | WEB-07 | — |
| #6 | RF-06 | BE-01, BE-02, BE-03 | WEB-10, WEB-11 | MOB-01, MOB-02 |
| #7 | RF-07 | BE-04, BE-05, BE-06 | WEB-12 | — |
