# QA Web — Registro de Errores

**Fecha de levantamiento:** 09/11/2026
**Alcance:** Web (Cliente, Técnico y Sucursal)
**Estado general:** Abierto

## Resumen

| # | Rol | Módulo | Error | Severidad |
|---|-----|--------|-------|-----------|
| 1 | Cliente | Tiendas y Productos | No se lista el catálogo de productos de la sucursal | Alta |
| 2 | Cliente | Mi perfil de Usuario | Quitar campo "Sede Asignada" | Baja |
| 3 | Técnico | Mercado de Solicitudes | No se puede cambiar el estado de la cita | Crítica |
| 4 | Técnico | Mercado de Solicitudes / Trabajo Activo y Billetera | Ambas vistas comparten la misma pantalla | Alta |
| 5 | Sucursal | Despacho en Vivo | Solo se muestra el título de la solicitud, falta la descripción | Media |
| 6 | Sucursal | Catálogo y Stock | Falta campo obligatorio "Imagen del producto" en el formulario de registro | Media |
| 7 | Sucursal | Catálogo y Stock | Falta botón para quitar producto | Alta |

---

## Cliente UI

### 1. Tiendas y Productos — No se lista el catálogo

- **Módulo:** Tiendas y Productos
- **Severidad:** Alta
- **Estado:** Abierto

**Descripción:**
No se lista el catálogo de productos de la sucursal.

**Resultado esperado:**
Al ingresar a una sucursal, debe mostrarse el catálogo de productos asociados a esa sucursal.

**Resultado actual:**
El catálogo de productos de la sucursal no se muestra.

---

### 2. Mi perfil de Usuario — Campo "Sede Asignada"

- **Módulo:** Mi perfil de Usuario
- **Severidad:** Baja
- **Estado:** Abierto

**Descripción:**
Quitar el campo "Sede Asignada" del perfil de usuario.

**Resultado esperado:**
El campo "Sede Asignada" no debe mostrarse en la vista de perfil.

**Resultado actual:**
El campo "Sede Asignada" se muestra en el perfil.

---

## Técnico UI

### 3. Mercado de Solicitudes — No se puede cambiar el estado de la cita

- **Módulo:** Mercado de Solicitudes
- **Severidad:** Crítica
- **Estado:** Abierto

**Descripción:**
No se puede cambiar el estado de la cita. Los estados que no permiten el cambio son:

1. En camino
2. Diagnóstico
3. Reparando
4. Finalizar

**Resultado esperado:**
El técnico debe poder avanzar el estado de la cita a través de las etapas: En camino → Diagnóstico → Reparando → Finalizar.

**Resultado actual:**
El estado no puede cambiarse desde esta pantalla para ninguna de las etapas indicadas.

---

### 4. Conflicto UI — "Mercado de Solicitudes" y "Trabajo Activo y Billetera"

- **Módulo:** Mercado de Solicitudes / Trabajo Activo y Billetera
- **Severidad:** Alta
- **Estado:** Abierto

**Descripción:**
Las vistas "Mercado de Solicitudes" y "Trabajo Activo y Billetera" comparten la misma pantalla.

**Resultado esperado:**
Cada opción del menú debe mostrar su propia pantalla, con contenido y funcionalidad independientes.

**Resultado actual:**
Ambas opciones muestran la misma pantalla.

---

## Sucursal UI

### 5. Despacho en Vivo — Falta la descripción de la solicitud

- **Módulo:** Despacho en Vivo
- **Severidad:** Media
- **Estado:** Abierto

**Descripción:**
Solo se muestra el título de la solicitud; falta añadir la descripción.

**Resultado esperado:**
Cada solicitud debe mostrar su título y su descripción.

**Resultado actual:**
Solo se muestra el título de la solicitud.

---

### 6. Catálogo y Stock — Campo obligatorio "Imagen del producto"

- **Módulo:** Catálogo y Stock
- **Severidad:** Media
- **Estado:** Abierto

**Descripción:**
En el formulario para registrar producto, añadir el campo obligatorio "Imagen del producto".

**Resultado esperado:**
El formulario de registro de producto debe incluir la imagen del producto como campo obligatorio y validar su presencia antes de guardar.

**Resultado actual:**
El formulario no incluye el campo "Imagen del producto".

---

### 7. Catálogo y Stock — Falta botón para quitar producto

- **Módulo:** Catálogo y Stock
- **Severidad:** Alta
- **Estado:** Abierto

**Descripción:**
Añadir un botón para quitar producto.

**Resultado esperado:**
Debe existir una acción visible para eliminar/quitar un producto del catálogo.

**Resultado actual:**
No existe botón para quitar producto.
