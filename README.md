# J&P Technical Service — Documentación del Proyecto

> Última actualización: 2026-10-12 | Estado: En desarrollo activo

## Índice de Documentación

| Documento | Descripción |
|-----------|-------------|
| [FLUJOS.md](./docs/FLUJOS.md) | Flujo completo del negocio (cliente → técnico → pago) |
| [ESTADO.md](./docs/ESTADO.md) | Gestión de estado por plataforma (Riverpod / React) |
| [ARQUITECTURA.md](./docs/ARQUITECTURA.md) | Clean Architecture + DDD: capas, reglas, convenciones |
| [SOCKET_IO.md](./docs/SOCKET_IO.md) | Eventos en tiempo real y dónde se conectan |
| [DATOS_MOCK.md](./docs/DATOS_MOCK.md) | Cómo funciona el MockDatabase en web y mobile |

## Estructura General del Monorepo

```
JyP-Technical-Service/
├── jyp_technical_service_mobile/   # Flutter (Riverpod + GoRouter)
├── jyp_technical_service_web/      # React + TypeScript
├── jyp_technical_service_backend/  # Node.js + Express + Socket.IO
├── docs/                           # Documentación técnica centralizada
└── README.md                       # Este archivo
```

## Tecnologías

| Capa | Tecnología |
|------|-----------|
| Mobile | Flutter, Riverpod, GoRouter, flutter_animate |
| Web | React, TypeScript, Vite |
| Backend | Node.js, Express, Socket.IO, Sequelize |
| Base de datos | MySQL (`Servicio_tecnico.sql`) |
| Pagos | Culqi |
| Mapas | Google Maps (mobile) |
