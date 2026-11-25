# SPEC — Correcciones QA Web (Perfil Profesional del Técnico y Navegación del Administrador)

| Campo | Valor |
|---|---|
| **Documento** | SPEC-QA-WEB-002 |
| **Versión** | 1.0 (propuesta para aprobación) |
| **Fecha** | 24/11/2026 |
| **Origen** | Levantamiento QA web entregado el 24/11/2026 (observaciones #8 y #9, numeradas a continuación del registro de `docs/QA_WEB.md`) |
| **Alcance** | Web React/Vite (`jyp_technical_service_web`) y API Node/Express (`backend`) |
| **Estado** | Propuesto — decisiones D-01 a D-06 registradas para aprobación |
| **Relación** | Complementa `docs/SPEC_QA_WEB.md` (SPEC-QA-WEB-001); no modifica sus requerimientos |

---

## 1. Objetivo

Corregir las dos observaciones del nuevo levantamiento QA sin introducir dependencias ni migraciones:

1. **Técnico:** sustituir la información hardcodeada de la pantalla de inicio por la información
   profesional real del técnico autenticado, exponiéndola en una vista de perfil profesional.
2. **Administrador:** limitar la barra lateral a los módulos que le corresponden, conservando
   únicamente **Dirección Central** y **Comunicación y Cuenta** (además de *Cerrar Sesión*).

---

## 2. Observaciones de origen

### QA #8 — UI Técnico / Pantalla inicio

| Ítem | Detalle |
|---|---|
| **Observación** | Información hardcodeada en la cabecera. |
| **Objetivo** | Exponer la información profesional del técnico autenticado y quitar los datos hardcodeados. |
| **Solución solicitada** | Frontend: desarrollar Perfil Profesional. Backend: desarrollar caso de uso para mostrar la información profesional del técnico autenticado. |
| **Severidad propuesta** | Media (afecta la veracidad de la información mostrada). |

### QA #9 — UI Administrador / Barra lateral de navegación

| Ítem | Detalle |
|---|---|
| **Observación** | Se listan todas las pantallas de todos los módulos dentro de administrador. |
| **Objetivo** | Quitar las pantallas que no corresponden al módulo administrador. |
| **Entregable** | Conservar **Dirección Central** y **Comunicación y Cuenta**, que corresponden a las funciones del administrador. |
| **Severidad propuesta** | Alta (confusión funcional y exposición de accesos de otros roles). |

---

## 3. Alcance

### 3.1 Incluido
- Nuevo caso de uso y endpoint para consultar el perfil profesional del técnico autenticado.
- Modelo, mapper y carga del perfil profesional en la fachada reactiva `mockDatabase`.
- Cabecera y KPIs de `TechnicianHomeView` alimentados por datos reales (sin valores fijos).
- Vista **Mi Perfil Profesional** para el técnico, con especialidades, certificados y métricas.
- Filtrado por rol de la navegación del administrador y guard defensivo en el shell `App.tsx`.

### 3.2 Excluido
- Cambios en el perfil de cuenta (`ProfileView`, `PUT /auth/profile`) ni en el registro de técnicos.
- Migraciones o nuevas columnas en base de datos (se usan columnas existentes, ver D-04).
- Rediseño visual, temas, tipografías ni textos de botones de acción del técnico.
- Los fallbacks hardcodeados de `TechnicianPortalView` (`485.50`, `4,210.00`) y del modal de retiro:
  quedan como observación derivada para un QA posterior (D-02).
- Modificación de los permisos de los endpoints existentes; el nuevo endpoint es el único agregado.

---

## 4. Estado actual y causa raíz

### 4.1 Técnico — `jyp_technical_service_web/src/presentation/views/technician/TechnicianHomeView.tsx`

| Dato mostrado | Origen actual | Referencia |
|---|---|---|
| Avatar, nombre, DNI | Reales (`currentUser`) | L122-135 |
| Chip `TÉCNICO VERIFICADO` | **Literal en JSX** | L130-132 |
| `Base: Sucursal Miraflores` | **Literal en JSX** | L135 |
| `Especialidad: Hardware, Redes & Servidores` | **Literal en JSX** | L135 |
| `S/. 185.00` y `+18% vs jornada anterior` | **Literales en JSX** | L169-171 |
| Fallback de saldo `485.50` | **Literal en JSX** | L182 |
| `4.92 ★` y `98 valoraciones verificadas` | **Literales en JSX** | L195-197 |
| `completedJobs.length + 42` | Dato real con **offset fijo de 42** | L208 |
| `98.4% Tasa de cumplimiento` | **Literal en JSX** | L210 |
| `★★★★★ (5.0)` por trabajo completado | **Literal en JSX** | L368 |

**Causa raíz:** no existe fuente de datos para la información profesional. `UserEntity`
(`src/domain/types.ts:21-44`) no modela especialidades ni tarifas; `mapUser`
(`src/data/api/apiMappers.ts:59-102`) ignora `tecnico.especialidades`, aunque el backend lo
devuelve en `GET /auth/profile`. `TechStats` ya existe (`types.ts:276-283`) pero
`TechnicianHomeView` no lo recibe como prop, y su mapper aplica valores por defecto fijos
(`rating = 5`, `onTimeRate = 98` en `apiMappers.ts:532-540`).

**Backend:** el módulo es `backend/src/modules/technicians` (plural) y el prefijo es
`/api/technicians` (`backend/src/app.ts:54`). Hoy existen `GET /tarifas`, `GET /stats`,
`GET /auth/profile` y `GET /ratings/tecnico/:id`, pero **no** un endpoint que agregue el perfil
profesional del técnico autenticado.

### 4.2 Administrador — `jyp_technical_service_web/src/presentation/components/Sidebar.tsx`

El menú está escrito en JSX (sin arreglo de configuración) y tres secciones incluyen al admin:

| Sección | Condición actual | Ítems | Módulo real | Referencia |
|---|---|---|---|---|
| Operaciones de Sucursal | `branch \|\| admin` | 7 | Sucursal | L63-128 |
| Dirección Central | `admin` | 5 | Administrador | L133-172 |
| Terminal del Técnico | `technician \|\| admin` | 3 | Técnico | L175-201 |
| Portal de Cliente | `client \|\| admin` | 5 | Cliente | L206-246 |
| Comunicación y Cuenta | sin condición | 2 | Compartido | L250-269 |

Resultado: el Administrador ve **15 ítems de otros módulos** además de los 5 propios y los 2
compartidos. Además, `App.tsx:371` pasa `setCurrentView` directamente al sidebar, por lo que el
rol solo oculta enlaces: no impide que un `onNavigate` interno renderice una vista ajena.

---

## 5. Actores y permisos

| Actor | Permisos relevantes |
|---|---|
| Técnico | `GET /api/technicians/profile` con su propio JWT; ve su cabecera, sus KPIs y **Mi Perfil Profesional**. No consulta el perfil de otros técnicos por este endpoint. |
| Administrador | Sólo secciones **Dirección Central** y **Comunicación y Cuenta**. No ve menús de sucursal, técnico ni cliente. |
| Sucursal / Cliente | Sin cambios funcionales; conservan sus menús actuales. |

---

## 6. Requerimientos funcionales

### RF-01 — Caso de uso y endpoint del perfil profesional (QA #8, Media)

**Descripción.** El backend debe exponer, en una sola respuesta, la información profesional del
técnico identificado por el JWT, reutilizando columnas existentes.

**Requerimientos**
- RF-01.1 Agregar `getProfessionalProfile(usuarioId)` a `ITechnicianRepository`
  (`modules/technicians/domain/interfaces/technician-repository.interface.ts`) e implementarlo en
  `modules/technicians/infrastructure/repositories/technician.repository.ts` con consultas
  parametrizadas sobre `Tecnico`, `Usuario`, `Sucursal`, `TarifaTecnicoServicio`, `Especialidad`
  y `CertificadoTecnico`.
- RF-01.2 Resolver `tecnico_id` con el patrón existente `getTechnicianIdByUserId` o
  `getTecnicoVinculo`; si el usuario no tiene perfil de técnico, responder `403` con
  `El usuario no tiene perfil de técnico registrado.`
- RF-01.3 Crear `GetProfessionalProfileUseCase` con `execute(usuarioId: number)`, siguiendo el
  patrón de `technician-profile.usecases.ts` (misma convención: `constructor(private repository)`).
- RF-01.4 Agregar el handler `getProfessionalProfile` en `technician.controller.ts`, tomando
  `req.user!.id` y envuelto en `asyncHandler`.
- RF-01.5 Registrar `GET /api/technicians/profile` con `requireAuth, requireRole('tecnico')` y
  bloque `@openapi`, junto a `/tarifas` y `/stats` en `technician.routes.ts`.
- RF-01.6 Nunca devolver la columna `clave` ni datos de otros usuarios. `rating` y
  `total_calificaciones` se toman de `Usuario.calificacion_promedio` y
  `Usuario.total_calificaciones` **sin default ficticio** (0/null si no hay reseñas).
- RF-01.7 `on_time_rate` se calcula como `total_entregas_a_tiempo / total_servicios_completados`
  con `Tecnico` (null si el denominador es 0). `tasa_aceptacion` se toma de `vw_tecnico_stats`
  cuando esté disponible; si la vista no responde, responder null sin fallar la petición.

**Criterios de aceptación**
- CA-01.1 Un técnico autenticado obtiene `200` con todos los bloques del contrato (sección 8).
- CA-01.2 Un cliente, sucursal o admin recibe `403`; una petición sin token recibe `401`.
- CA-01.3 Un usuario sin fila en `Tecnico` recibe `403`, no `500`.
- CA-01.4 La respuesta no contiene `clave` ni información de otro técnico.

---

### RF-02 — Modelo y carga del perfil en la fachada web (QA #8, Media)

**Descripción.** La web debe modelar, mapear y precargar el perfil profesional junto al resto de
datos de la sesión del técnico, manteniendo el patrón de caché reactiva.

**Requerimientos**
- RF-02.1 Agregar en `src/domain/types.ts` las interfaces `TechProfessionalProfile`,
  `TechProfessionalSpecialty` y `TechProfessionalCertificate` (detalle en sección 8).
- RF-02.2 Agregar `mapTechnicianProfessionalProfile` en `src/data/api/apiMappers.ts`, usando
  `absoluteUrl` para `avatar_url` y `documento_url` (los archivos de `/uploads` requieren token),
  y `str`/`num` con valores neutros, nunca con datos inventados.
- RF-02.3 Agregar `public technicianProfile: TechProfessionalProfile | null = null` a `AppStore`
  en `src/data/mock/mockDatabase.ts` y un método `loadTechnicianProfile()` que llame a
  `GET /technicians/profile`.
- RF-02.4 Invocar `loadTechnicianProfile()` desde `loadTechnicianData()` (L430) en paralelo con
  las cargas existentes. Si falla, publicar el error en `lastInfoMessage` y dejar
  `technicianProfile = null` **sin bloquear** solicitudes, billetera ni estadísticas.
- RF-02.5 La propiedad queda disponible de forma síncrona para las vistas; el observer existente
  (`notify()` / `subscribe()`) se encarga del repintado.

**Criterios de aceptación**
- CA-02.1 Tras iniciar sesión como técnico, `mockDb.technicianProfile` contiene los datos del
  técnico autenticado.
- CA-02.2 Si el endpoint falla, la consola técnica sigue funcionando y el error se muestra en el
  toast global.

---

### RF-03 — Cabecera y KPIs reales en el inicio del técnico (QA #8, Media)

**Descripción.** `TechnicianHomeView` debe mostrar la información profesional del técnico
autenticado y eliminar todos los valores fijos de la cabecera y de los KPIs.

**Requerimientos**
- RF-03.1 Chip de credencial: mostrar `TÉCNICO VERIFICADO` sólo si
  `profile.verification_status === 'APROBADO'`; en otro caso mostrar `VERIFICACIÓN PENDIENTE`
  o `VERIFICACIÓN RECHAZADA` según corresponda.
- RF-03.2 Línea de cabecera:
  - Base: `profile.sucursal_nombre` si existe; si `tipo_vinculo === 'INDEPENDIENTE'`, mostrar
    `Técnico independiente`. Nunca `Sucursal Miraflores` literal.
  - Especialidad: `profile.especialidades.map(e => e.nombre).join(', ')`; si está vacío,
    `Sin especialidades registradas`.
  - DNI: se mantiene desde `currentUser.dniRuc` (dato real ya existente).
- RF-03.3 KPIs, todos derivados de datos reales:
  | KPI | Fuente |
  |---|---|
  | Ganancias de Hoy | Suma de `wallet.transactions` con `type === 'earning'` y fecha de hoy; sin movimientos, `S/. 0.00` con nota `Sin ingresos registrados hoy`. |
  | Saldo en Billetera | `wallet.balance`; sin billetera, `—` (sin fallback `485.50`). |
  | Calificación de Clientes | `profile.rating` y `profile.total_calificaciones`; sin reseñas, `Sin valoraciones`. |
  | Servicios Completados | `profile.total_servicios_completados` (sin `+ 42`). |
  | Tasa de cumplimiento | `profile.on_time_rate` (null → `—`). |
  | Tendencia `+18%` | Se elimina: no existe dato que la sustente. |
- RF-03.4 Las estrellas por trabajo completado (L368) se derivan de la reseña del servicio
  cuando esté disponible; si no hay reseña, no se renderiza el bloque de calificación.
- RF-03.5 El botón de disponibilidad y los textos de estado operativo se conservan (ya usan
  `isOnline` real). Se agrega un enlace `Ver perfil profesional` que navega a `tech-profile`.

**Criterios de aceptación**
- CA-03.1 La búsqueda de `Miraflores`, `Hardware, Redes & Servidores`, `4.92`, `+ 42`, `+18%`,
  `98.4%` y `485.50` en `TechnicianHomeView.tsx` no devuelve coincidencias como datos mostrados.
- CA-03.2 Dos técnicos distintos ven nombres de sucursal/especialidades y KPIs distintos.
- CA-03.3 Con el endpoint caído, la cabecera muestra estados neutros (`—`, `Sin información`)
  y nunca valores inventados.

---

### RF-04 — Vista "Mi Perfil Profesional" (QA #8, Media)

**Descripción.** Nueva pantalla del técnico que presenta de forma completa su perfil profesional,
reutilizando la misma fuente de datos de la cabecera.

**Requerimientos**
- RF-04.1 Crear `src/presentation/views/technician/TechnicianProfessionalProfileView.tsx` con
  export nombrado y props `profile: TechProfessionalProfile | null`, `wallet?: TechWallet` y
  `onBack: () => void`, siguiendo la convención `<Nombre>ViewProps`.
- RF-04.2 La vista muestra: identificación (nombre,avatar, DNI, verificación), vinculación
  (tipo de vínculo, sucursal), experiencia (`experiencia_descripcion`), especialidades con
  tarifa/años de experiencia, certificados (sólo aprobados, con enlace al documento) y métricas
  (rating, reseñas, servicios completados, tasa de aceptación, disponibilidad y radio de cobertura).
- RF-04.3 Estados vacíos explícitos por bloque (`Sin especialidades registradas`,
  `Sin certificados aprobados`, `Sin valoraciones`), sin placeholders numéricos.
- RF-04.4 Registrar el id `tech-profile` en `App.tsx` y un ítem `Mi Perfil Profesional` en la
  sección **Terminal del Técnico** del sidebar, visible **sólo** para `technician` (no para admin).
- RF-04.5 El enlace de RF-03.5 y el ítem del menú navegan a `tech-profile`; el botón de la vista
  regresa a `tech-home`.

**Criterios de aceptación**
- CA-04.1 Un técnico abre la vista desde el inicio y desde el menú y ve sus datos reales.
- CA-04.2 Un administrador no ve el ítem `Mi Perfil Profesional` en su menú.
- CA-04.3 No se agrega esta vista a `ProfileView` ni se mezcla con los datos de cuenta.

---

### RF-05 — Navegación del administrador por módulo (QA #9, Alta)

**Descripción.** La barra lateral del administrador debe contener únicamente sus dos secciones.

**Requerimientos**
- RF-05.1 En `Sidebar.tsx`, cambiar las condiciones de las secciones ajenas:
  - Operaciones de Sucursal: `currentRole === 'branch'` (antes `branch || admin`).
  - Terminal del Técnico: `currentRole === 'technician'` (antes `technician || admin`).
  - Portal de Cliente: `currentRole === 'client'` (antes `client || admin`).
- RF-05.2 Mantener sin cambios **Dirección Central** (`admin`) y **Comunicación y Cuenta**
  (sin condición), con sus 5 y 2 ítems respectivamente, más `Cerrar Sesión`.
- RF-05.3 Resultado esperado para admin: 7 ítems navegables —
  `admin-overview`, `admin-technicians`, `admin-branches`, `admin-categories`,
  `admin-incidents`, `chat-center`, `profile`.
- RF-05.4 No eliminar vistas de `App.tsx`: otros roles siguen usándolas; sólo se ocultan del
  menú administrador (D-05).

**Criterios de aceptación**
- CA-05.1 Con rol admin no aparecen los textos `Operaciones de Sucursal`,
  `Terminal del Técnico` ni `Portal de Cliente`.
- CA-05.2 Con rol admin aparecen exactamente `Dirección Central` y `Comunicación y Cuenta`.
- CA-05.3 Los roles sucursal, técnico y cliente conservan su menú actual (salvo el nuevo ítem
  de RF-04.4 para técnico).

---

### RF-06 — Guard de rol en el shell (QA #9, Alta)

**Descripción.** Evitar que navegaciones internas rendericen vistas de otros módulos para el
administrador, más allá del ocultamiento visual del sidebar.

**Requerimientos**
- RF-06.1 Crear `src/domain/navigation.ts` con `ROLE_VIEWS: Record<UserRole, string[]>` y
  `isViewAllowedForRole(view: string, role: UserRole): boolean`. Las listas incluyen las vistas
  propias de cada rol más `chat-center` y `profile`, y en técnico también `tech-profile`.
- RF-06.2 En `App.tsx`, reemplazar el `onSelectView={setCurrentView}` pasado al sidebar por un
  `selectView` que sólo llame a `setCurrentView` si `isViewAllowedForRole(view, currentRole)`.
- RF-06.3 Aplicar el mismo guard a los callbacks internos que cambian de vista
  (`onNavigate`, `onNavigateToMarketplace`, `onOpenChat`, `onOpenProfile`, etc.).
- RF-06.4 Si al restaurar sesión o cambiar de rol la vista actual no es permitida, redirigir a la
  vista inicial del rol (`admin-overview` para admin, según `enterApp`, L87-99).

**Criterios de aceptación**
- CA-06.1 Intentando abrir una vista de otro rol desde un callback interno, la pantalla no cambia.
- CA-06.2 El flujo legítimo chat/perfil sigue funcionando para los cuatro roles.

---

## 7. Requerimientos no funcionales

| ID | Requerimiento |
|---|---|
| RNF-01 | Seguridad: el nuevo endpoint exige JWT y rol `tecnico`; sólo devuelve datos del `usuario_id` del token. |
| RNF-02 | Sin dependencias nuevas: se reutilizan `mysql2`, `fetch` (`apiClient`) y `lucide-react`. |
| RNF-03 | Sin migraciones SQL: todas las columnas ya existen (D-04). |
| RNF-04 | Tipado estricto: `npm run lint` en backend (`tsc --noEmit`) y en web (`tsc -b`) sin errores nuevos. |
| RNF-05 | Convención web: un export nombrado por archivo, sufijo `View`, props `<Nombre>ViewProps`. |
| RNF-06 | Convención backend: capas `domain` → `application` → `infrastructure` → `presentation`, inyección manual del repositorio y `asyncHandler`. |
| RNF-07 | Idioma de la UI: español (es-PE). |
| RNF-08 | URLs de archivos: pasar siempre por `absoluteUrl` para conservar el token de `/uploads`. |
| RNF-09 | Ausencia de datos no se traduce en datos inventados: usar `—`, `Sin información` o `0.00` calculado. |

---

## 8. Contrato de API y modelo web

### 8.1 `GET /api/technicians/profile` — *nuevo*

- Auth: `requireAuth, requireRole('tecnico')`. Sin body ni query params.
- Respuesta `200` (snake_case, coherente con el backend):

```json
{
  "tecnico_id": 2,
  "usuario_id": 8,
  "nombre_completo": "Carlos Mendoza",
  "avatar_url": "/uploads/avatars/carlos.jpg",
  "documento_entidad": "45892014",
  "correo": "carlos.senati@gmail.com",
  "telefono": "+51 912 345 678",
  "distrito": "Miraflores",
  "verification_status": "APROBADO",
  "tipo_vinculo": "INDEPENDIENTE",
  "sucursal_id": null,
  "sucursal_nombre": null,
  "academic_prestige": "ALTO_PRESTIGIO",
  "experiencia_descripcion": "12 años en soporte corporativo...",
  "disponible": true,
  "radio_cobertura_km": 15,
  "rating": 4.9,
  "total_calificaciones": 98,
  "total_servicios_completados": 42,
  "on_time_rate": 98.4,
  "tasa_aceptacion": 71.2,
  "especialidades": [
    {
      "especialidad_id": 5,
      "nombre": "Hardware & Microelectrónica",
      "categoria_id": 2,
      "precio_base_tecnico": 65.00,
      "tiempo_estimado_minutos": 60,
      "anios_experiencia": 8
    }
  ],
  "certificados": [
    {
      "id": 14,
      "titulo": "Técnico en Soporte y Mantenimiento de Equipos de Cómputo",
      "institucion": "SENATI",
      "nivel_prestigio": "ALTO_PRESTIGIO",
      "documento_url": "/uploads/certificados/carlos_senati.pdf",
      "fecha_emision": "2019-12-20",
      "estado_revision": "APROBADO"
    }
  ]
}
```

- Errores: `401` sin token, `403` rol no técnico o sin fila en `Tecnico`, `404` usuario inexistente,
  `500` error de base de datos (serializado por `error.handler.ts`).
- Nota: `verification_status` se deriva de `Usuario.estado_revision_admin`
  (`PENDIENTE`/`APROBADO`/`RECHAZADO`). `rating = null` y `total_calificaciones = 0` son valores
  válidos cuando no hay reseñas.

### 8.2 Modelo web (`src/domain/types.ts`)

```ts
export interface TechProfessionalSpecialty {
  especialidadId: string;
  nombre: string;
  categoriaId?: string;
  precioBase: number;
  tiempoEstimadoMinutos?: number;
  aniosExperiencia?: number;
}

export interface TechProfessionalCertificate {
  id: string;
  titulo: string;
  institucion: string;
  nivelPrestigio?: string;
  documentoUrl?: string;
  fechaEmision?: string;
  estadoRevision: 'PENDIENTE' | 'APROBADO' | 'RECHAZADO';
}

export interface TechProfessionalProfile {
  tecnicoId: string;
  usuarioId: string;
  fullName: string;
  avatarUrl?: string;
  dniRuc?: string;
  email?: string;
  phone?: string;
  district?: string;
  verificationStatus: 'pending' | 'approved' | 'rejected';
  tipoVinculo?: 'INDEPENDIENTE' | 'EMPLEADO_SUCURSAL';
  branchId?: string;
  branchName?: string;
  academicPrestige?: AcademicPrestige;
  experienciaDescripcion?: string;
  disponible: boolean;
  radioCoberturaKm: number;
  rating: number | null;
  reviewsCount: number;
  totalCompleted: number;
  onTimeRate: number | null;
  tasaAceptacion: number | null;
  especialidades: TechProfessionalSpecialty[];
  certificados: TechProfessionalCertificate[];
}
```

### 8.3 Origen de cada campo (sin migración, D-04)

| Campo del profile | Origen en BD |
|---|---|
| `nombre_completo`, `avatar_url`, `documento_entidad`, `correo`, `telefono`, `distrito`, `calificacion_promedio`, `total_calificaciones`, `estado_revision_admin` | `Usuario` |
| `tipo_vinculo`, `nivel_prestigio_academico`, `explicacion_experiencia`, `disponible`, `radio_cobertura_km`, `total_servicios_completados`, `total_entregas_a_tiempo` | `Tecnico` |
| `sucursal_nombre` | `Sucursal.nombre` por `Tecnico.Sucursal_id` |
| `especialidades[]` | `TarifaTecnicoServicio` JOIN `Especialidad` |
| `certificados[]` | `CertificadoTecnico` |
| `tasa_aceptacion` | `vw_tecnico_stats` (opcional) |

> No existen columnas de biografía ni redes sociales: `explicacion_experiencia` cumple el rol de
> biografía profesional y las redes quedan fuera de alcance (D-04).

---

## 9. Plan de tareas

### 9.1 Backend

| ID | Tarea | Archivos | Depende de |
|---|---|---|---|
| BE-01 | Interface `getProfessionalProfile` y DTO de respuesta | `modules/technicians/domain/interfaces/technician-repository.interface.ts`, `domain/entities/technician.entity.ts` | — |
| BE-02 | Implementación del repositorio (JOINs + stats + sin `clave`) | `modules/technicians/infrastructure/repositories/technician.repository.ts` | BE-01 |
| BE-03 | `GetProfessionalProfileUseCase.execute(usuarioId)` | `modules/technicians/application/use-cases/technician-profile.usecases.ts` | BE-01 |
| BE-04 | Handler del controller con `req.user!.id` | `modules/technicians/presentation/controllers/technician.controller.ts` | BE-02, BE-03 |
| BE-05 | Ruta `GET /profile` + bloque `@openapi` | `modules/technicians/presentation/routes/technician.routes.ts` | BE-04 |

### 9.2 Web

| ID | Tarea | Archivos | Depende de |
|---|---|---|---|
| WEB-01 | Nuevos tipos del perfil profesional | `src/domain/types.ts` | — |
| WEB-02 | Mapper del perfil con `absoluteUrl` | `src/data/api/apiMappers.ts` | WEB-01 |
| WEB-03 | `technicianProfile` + `loadTechnicianProfile()` en la fachada | `src/data/mock/mockDatabase.ts` | WEB-01, WEB-02, BE-05 |
| WEB-04 | Cabecera y KPIs reales + enlace a perfil | `src/presentation/views/technician/TechnicianHomeView.tsx` | WEB-03 |
| WEB-05 | Vista `TechnicianProfessionalProfileView` | `src/presentation/views/technician/TechnicianProfessionalProfileView.tsx` | WEB-01, WEB-03 |
| WEB-06 | Ruta `tech-profile`, props y callbacks en el shell | `src/App.tsx` | WEB-05 |
| WEB-07 | Filtro de secciones del sidebar + ítem de perfil técnico | `src/presentation/components/Sidebar.tsx` | WEB-06 |
| WEB-08 | `ROLE_VIEWS` / `isViewAllowedForRole` y guard en callbacks | `src/domain/navigation.ts`, `src/App.tsx` | WEB-07 |

### 9.3 Hitos

1. **H1 — Backend:** BE-01 → BE-02 → BE-03 → BE-04 → BE-05.
2. **H2 — Datos web:** WEB-01 → WEB-02 → WEB-03 (depende de H1).
3. **H3 — Técnico:** WEB-04, WEB-05, WEB-06 (pueden ejecutarse en paralelo tras H2).
4. **H4 — Administrador:** WEB-07, WEB-08 (independiente de H1–H3 salvo WEB-07 por WEB-06).
5. **H5 — Verificación integral** (sección 10).

---

## 10. Estrategia de verificación

| ID | Verificación | Comando / método |
|---|---|---|
| V-01 | Backend compila | `cd backend && npm run lint` |
| V-02 | Web compila y lintea | `cd jyp_technical_service_web && npm run lint && npm run build` |
| V-03 | Contrato de API | `GET /api/technicians/profile` con token de técnico, de admin y sin token (200/403/401) |
| V-04 | Cabecera real | Login técnico → Inicio: credencial, base, especialidad y DNI coherentes con el perfil del usuario |
| V-05 | KPIs reales | Comparar rating/completados/saldo con `/technicians/profile` y `/wallet`; sin offsets ni fallbacks |
| V-06 | Perfil profesional | Abrir desde el inicio y desde el menú; ver especialidades, certificados aprobados y métricas |
| V-07 | Menú admin | Login admin → sidebar con 7 ítems y sin secciones de otros roles |
| V-08 | Guard de rol | Forzar `onNavigate` a `tech-home` con rol admin → la vista no cambia |
| V-09 | Regresión | Login sucursal, técnico y cliente → menús y flujos previos intactos |

No se agregan tests automatizados: el repositorio no cuenta con infraestructura de pruebas web
ni backend; la verificación es de compilación y manual guiada por los criterios de aceptación.

---

## 11. Riesgos y mitigaciones

| Riesgo | Impacto | Mitigación |
|---|---|---|
| El perfil profesional agrega consultas al arranque del técnico | Medio | Una sola llamada HTTP en paralelo con las cargas actuales; si falla, no bloquea el resto (RF-02.4). |
| `rating`/`on_time_rate` nulos se muestren como `5`/`98` | Medio | El mapper usa valores neutros; se elimina el default `5` de `mapTechStats` sólo para la nueva fuente (D-06). |
| "Ganancias de Hoy" no existe como columna | Medio | Se calcula de `wallet.transactions` filtrando `earning` por fecha (RF-03.3); sin movimientos, `0.00` y nota explicativa. |
| `/uploads` exige JWT y los certificados no se vean | Medio | `absoluteUrl` añade `?token=`; mismo patrón ya usado por la web (RNF-08). |
| Quitar ítems del menú admin rompa navegación legítima (chat/perfil) | Medio | RF-05.2 conserva `Comunicación y Cuenta`; RF-06.3 mantiene los callbacks de chat y perfil. |
| El guard de rol bloquee flujos cross-rol existentes | Medio | `ROLE_VIEWS` incluye `chat-center` y `profile` para todos los roles; verificación V-08/V-09. |
| Cambios de esquema concurrentes en el script SQL | Bajo | Confirmar nombres de columnas contra `base_de_datos/Servicio_tecnico.sql` vigente antes de BE-02; no se crean columnas nuevas. |

---

## 12. Acta de decisiones

| ID | Decisión | Resolución propuesta |
|---|---|---|
| **D-01** | Endpoint del perfil profesional | **Nuevo `GET /api/technicians/profile`**, separado de `/auth/profile` (datos de cuenta). Cumple literalmente el pedido de "desarrollar caso de uso". |
| **D-02** | Alcance del hardcodeo a eliminar | **Cabecera + KPIs de `TechnicianHomeView`**. Quedan fuera los textos de botones, el modal de retiro y los fallbacks de `TechnicianPortalView` (se registran como observación derivada). |
| **D-03** | Materialización del "Perfil Profesional" en frontend | **Vista nueva `tech-profile`** accesible desde el inicio y el menú; la cabecera consume el mismo `profile` de la fachada. No se edita `ProfileView`. |
| **D-04** | Origen de los datos | **Sin migración**: `explicacion_experiencia` como biografía; especialidades desde `TarifaTecnicoServicio` + `Especialidad`; certificados desde `CertificadoTecnico`. Redes sociales fuera de alcance. |
| **D-05** | Navegación del administrador | **Sólo Dirección Central + Comunicación y Cuenta** (+ logout). Las vistas siguen existiendo en `App.tsx` para sus roles reales; se ocultan del menú y se protegen con guard. |
| **D-06** | Datos ausentes | **Estado neutro, nunca dato inventado**: `—`, `Sin valoraciones`, `Sin especialidades registradas`, `S/. 0.00` calculado. Se eliminan offsets y defaults (`+42`, `+18%`, `4.92`, `98.4%`, `485.50`). |

---

## 13. Trazabilidad

| QA | Observación | Requerimientos | Backend | Web |
|---|---|---|---|---|
| #8 | Hardcodeo en cabecera del inicio técnico / perfil profesional | RF-01, RF-02, RF-03, RF-04 | BE-01…BE-05 | WEB-01…WEB-06 |
| #9 | Menú admin con pantallas de todos los módulos | RF-05, RF-06 | — | WEB-07, WEB-08 |
