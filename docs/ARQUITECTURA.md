# Arquitectura del Proyecto — J&P Technical Service

## Patrón: Clean Architecture + Modular por Feature (DDD-lite)

Cada feature (services, appointments, auth, chat, etc.) tiene sus propias capas:

```
feature/
├── domain/         ← Entidades, interfaces de repositorio, enums
│   ├── models/     ← Clases puras de datos
│   └── repositories/ ← Interfaces (contratos)
├── data/           ← Implementaciones de repositorio
│   ├── repositories/ ← Impl concreta (llama al API o MockDatabase)
│   └── mock/       ← Datos de prueba (UNA sola fuente)
└── application/    ← Controllers (StateNotifier), Providers
```

---

## Mobile — Capas

### 1. Domain (Reglas de negocio puras)

```
lib/domain/
├── auth/models/user_model.dart
├── services/
│   ├── models/service_models.dart     ← ServiceRequest, TechnicianOffer, enums
│   └── repositories/service_repository.dart  ← IServiceRepository (interfaz)
├── appointments/models/appointment_models.dart
├── store/models/store_models.dart
├── chat/models/chat_models.dart
└── technician/models/technician_models.dart
```

> **Regla:** El domain NO importa nada de Flutter (sin `BuildContext`, sin `Provider`).

### 2. Data (Acceso a datos)

```
lib/data/
├── mock/
│   └── mock_database.dart    ← Única fuente de datos estáticos/simulados
└── repositories/
    ├── service_repository_impl.dart   ← Implementa IServiceRepository
    ├── appointment_repository_impl.dart
    └── ...
```

> **Regla:** Los datos estáticos (IDs, nombres, precios) SOLO van en `mock_database.dart`, nunca en las pantallas.

### 3. Application (Lógica de presentación)

```
lib/application/
├── providers.dart              ← BARREL: todos los providers declarados aquí
└── services/
    ├── service_request_controller.dart
    ├── appointment_controller.dart
    └── technician_controller.dart
```

> **Regla:** Los controllers reciben el repositorio por inyección de dependencias, no lo crean ellos mismos.

### 4. Presentation (UI)

```
lib/
├── screens/
│   ├── auth/       ← splash, login, register
│   ├── client/     ← home, service request, searching, tracking
│   ├── technician/ ← home, requests, appointment detail
│   ├── branch/     ← gestión de sucursal
│   └── shared/     ← marketplace, services available
├── widgets/
│   └── common_widgets.dart   ← BARREL: re-exports todos los widgets compartidos
└── theme/app_theme.dart      ← Colores, tipografía, ThemeData
```

> **Regla:** Un solo widget público por archivo. Los privados (`_NombreWidget`) van en el mismo archivo que los usa.

---

## Web — Capas

```
src/
├── domain/
│   └── types.ts              ← Todas las interfaces TypeScript (mirror del mobile)
├── data/
│   └── mock/
│       └── mockDatabase.ts   ← MockDatabaseService con observer + métodos de mutación
├── presentation/
│   ├── views/
│   │   ├── auth/
│   │   ├── client/
│   │   ├── technician/
│   │   ├── branch/
│   │   ├── admin/
│   │   ├── chat/
│   │   └── profile/
│   └── components/           ← Componentes compartidos (Sidebar, Topbar, Modals)
└── App.tsx                   ← Shell principal + routing + inyección de props
```

> **Regla:** `App.tsx` solo hace inyección de props. La lógica de mutación va en `mockDb`.

---

## Convenciones Generales

| Convención | Regla |
|-----------|-------|
| IDs de datos | Solo en `MockDatabase` / `mockDatabase.ts` |
| Nombres hardcodeados | Prohibidos en pantallas — usar `ref.read(authProvider).user?.fullName` |
| Navegación con ID | Usar ID del provider: `context.push('/ruta/${provider.data.first.id}')` |
| Mutaciones web | Siempre via `mockDb.metodo()` que internamente llama `notify()` |
| Widgets compartidos | Importar via barrel `common_widgets.dart` |
| Un archivo = un propósito | No mezclar domain con presentación |
