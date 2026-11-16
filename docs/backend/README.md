# Plan Maestro de Arquitectura y Módulos del Backend
> **Sistema Multiplataforma para Intermediación de Soporte IT y E-Commerce — Servicio Técnico J&P**  
> **Stack:** Node.js (v20+) | Express (v5) | TypeScript (v7) | MySQL (v8.0) | Socket.IO (v4)

---

## 🧭 Índice de Módulos del Backend

Este directorio contiene la especificación técnica modular para que los desarrolladores del equipo puedan dividirse e implementar el backend de forma paralela e independiente, sin bloqueos mutuos.

| Módulo | Nombre del Módulo | Responsabilidad Principal | Documento de Especificación |
| :---: | :--- | :--- | :--- |
| **01** | **Auth & Usuarios** | Registro multi-rol, validación DNI con fotos, OTP Gmail, JWT y perfiles. | [01_MODULO_AUTH_USUARIOS.md](./01_MODULO_AUTH_USUARIOS.md) |
| **02** | **Servicios & Cotizador** | Algoritmo cotizador multivariable, márgenes anti-1 sol, solicitudes y ciclo inDrive. | [02_MODULO_SERVICIOS_COTIZADOR.md](./02_MODULO_SERVICIOS_COTIZADOR.md) |
| **03** | **Técnicos & Negociación** | Radar geográfico (<15 km), ofertas, contrapropuestas, GPS en vivo y disponibilidad. | [03_MODULO_TECNICOS_NEGOCIACION.md](./03_MODULO_TECNICOS_NEGOCIACION.md) |
| **04** | **Chat & WebSockets** | Candado estricto de chat, salas privadas, historial y eventos Socket.IO. | [04_MODULO_CHAT_WEBSOCKETS.md](./04_MODULO_CHAT_WEBSOCKETS.md) |
| **05** | **Tienda & Pasarela Culqi**| Catálogo por sucursal, carrito independiente, cargos Culqi reales y despacho. | [05_MODULO_STORE_CULQI.md](./05_MODULO_STORE_CULQI.md) |
| **06** | **Ratings & Penalizaciones**| Calificaciones mutuas (1-5★), penalización de cancelación (-0.20★) y denuncias. | [06_MODULO_RATINGS_PENALIZACIONES.md](./06_MODULO_RATINGS_PENALIZACIONES.md) |
| **07** | **Admin Web & BI** | Acreditación por prestigio (SENATI/Uni/Empírico), gestión sedes J&P y métricas. | [07_MODULO_ADMIN_WEB_BI.md](./07_MODULO_ADMIN_WEB_BI.md) |
| **08** | **Notificaciones & Wallet** | Alertas push/in-app e historial de movimientos de billetera técnica y retiros. | [08_MODULO_NOTIFICACIONES_WALLET.md](./08_MODULO_NOTIFICACIONES_WALLET.md) |

---

## 🏗️ 1. Patrón Arquitectónico: Clean Architecture + DDD-Lite

Cada módulo en `backend/src/modules/<modulo>/` sigue estrictamente la separación de 4 capas:

```
src/modules/<nombre_modulo>/
├── domain/                    ← Reglas de negocio puras, tipos e interfaces
│   ├── entities/              ← Entidades puras TypeScript
│   └── interfaces/            ← Contratos de repositorios (I...Repository)
├── application/               ← Casos de uso y orquestación
│   └── use-cases/             ← Lógica de aplicación independiente del framework HTTP
├── infrastructure/            ← Implementación de acceso a datos y librerías externas
│   └── repositories/          ← Queries MySQL pool, llamadas a Culqi, Multer, etc.
└── presentation/              ← Capa de entrada y transporte
    ├── controllers/           ← Manejadores Express (req, res, next)
    ├── routes/                ← Definición de endpoints y Middlewares
    └── dtos/                  ← Schemas de validación de entrada
```

---

## 👥 2. Matriz de Repartición de Módulos para el Equipo

Para distribuir el desarrollo entre 2, 3, 4 o más desarrolladores sin colisiones en Git:

| Rol Asignado | Módulos a Cargo | Intersección con Frontends |
| :--- | :--- | :--- |
| **Desarrollador 1** | **Módulo 01 (Auth)** + **Módulo 07 (Admin Web)** | Conecta `screens/auth/*` en Mobile con `views/admin/*` en Web. |
| **Desarrollador 2** | **Módulo 02 (Servicios)** + **Módulo 03 (Técnicos inDrive)** | Conecta `service_request_screen` y `searching_technician` con `ClientTrackingView` y `TechnicianPortalView`. |
| **Desarrollador 3** | **Módulo 04 (Chat & Sockets)** + **Módulo 06 (Ratings)** | Conecta `chat_screen`, `tech_chat_screen`, `ChatCenterView`, `client_rating_screen` y penalizaciones. |
| **Desarrollador 4** | **Módulo 05 (Store & Culqi)** + **Módulo 08 (Notif & Wallet)** | Conecta catálogo, carrito por tienda, checkout Culqi, pedidos y billetera técnica en Mobile y Web. |

---

## 🔒 3. Estándares de Autenticación, Respuestas y Errores

### Formato Estándar de Respuesta Exitosa (`200 OK` / `201 Created`):
```json
{
  "success": true,
  "data": { ... },
  "message": "Operación realizada con éxito"
}
```

### Formato Estándar de Error (`400`, `401`, `403`, `404`, `500`):
```json
{
  "success": false,
  "error": {
    "code": "INVALID_MARGIN_PRICE",
    "message": "La oferta de S/. 20.00 está por debajo del mínimo permitido (S/. 37.50).",
    "details": null
  }
}
```

### Middleware de Autenticación (`shared/presentation/middlewares/auth.middleware.ts`):
- `authenticateToken`: Extrae y valida el JWT de la cabecera `Authorization: Bearer <token>`.
- `requireAuth`: Exige que `req.user` esté presente; si no, retorna `401 Unauthorized`.
- `requireRole('admin')`: Valida que el rol del usuario coincida con el requerido; si no, retorna `403 Forbidden`.

---

[Ir a: Módulo 01 — Auth & Usuarios →](./01_MODULO_AUTH_USUARIOS.md)
