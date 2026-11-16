# Gestión de Estado — J&P Technical Service

## Mobile (Flutter + Riverpod)

### Providers centralizados

Todos los providers se declaran en `lib/application/providers.dart` como única fuente de verdad.

```dart
// Acceso de solo lectura
final state = ref.watch(serviceRequestProvider);

// Acceso al notifier para mutaciones
ref.read(serviceRequestProvider.notifier).cancelRequest(id: 'x', reason: '...');
```

### Mapa de Providers

| Provider | Tipo | Fuente de datos | Descripción |
|----------|------|----------------|-------------|
| `authProvider` | `StateNotifier<AuthState>` | `IAuthRepository` | Usuario actual, login/logout |
| `serviceRequestProvider` | `StateNotifier<ServiceRequestState>` | `IServiceRepository` | Solicitudes del cliente + marketplace del técnico |
| `appointmentProvider` | `StateNotifier<AppointmentState>` | `IAppointmentRepository` | Citas programadas y en curso |
| `technicianProvider` | `StateNotifier<TechnicianState>` | `ITechnicianRepository` | Perfil, wallet, stats del técnico |
| `chatProvider` | `StateNotifier<ChatState>` | `IChatRepository` | Conversaciones y mensajes |

### Regla de oro: datos en MockDatabase, no en pantallas

```dart
// ✅ CORRECTO: leer del provider
final userId = ref.read(authProvider).user?.id ?? 'usr_tech_01';
final apts = ref.read(appointmentProvider).appointments
    .where((a) => a.technicianId == userId).toList();
context.push('/technician/appointment/${apts.first.id}');

// ❌ INCORRECTO: hardcodear IDs o nombres en pantallas
context.push('/technician/appointment/apt_01'); // NUNCA
final name = 'Carlos Mendoza'; // NUNCA en una pantalla
```

### Hooks Socket.IO (preparados, pendientes de conexión)

Los métodos siguientes en `ServiceRequestController` son los puntos de entrada para Socket.IO:

```dart
// Llamado cuando el backend emite 'service:new_offer'
controller.onNewOffer(requestId, offer);

// Llamado cuando el backend emite 'service:status_update'
controller.onStatusUpdate(requestId, ServiceStatus.assigned);

// Llamado cuando el backend emite 'service:new_request' (para técnicos)
controller.onNewMarketplaceRequest(serviceRequest);
```

---

## Web (React + MockDatabase)

### Patrón de estado

El web usa un **MockDatabase reactivo** (`src/data/mock/mockDatabase.ts`) con patrón Observer:

```typescript
// App.tsx: suscripción global para re-renderizar
useEffect(() => {
  const unsub = mockDb.subscribe(() => setTick(t => t + 1));
  return unsub;
}, []);
```

Cuando cualquier método de `mockDb` llama a `this.notify()`, React re-renderiza automáticamente.

### Regla: toda mutación va en mockDb

```typescript
// ✅ CORRECTO: delegar al mockDb
mockDb.updateServiceStatus(requestId, 'assigned');
mockDb.acceptOffer(serviceId, offer);
mockDb.sendOffer(requestId, price, message, techId, isCounter);

// ❌ INCORRECTO: mutar directamente el array
const req = mockDb.serviceRequests.find(r => r.id === id);
req.status = 'assigned'; // Sin llamar notify() — NO hace re-render
```

### Métodos disponibles en mockDb

| Método | Descripción |
|--------|-------------|
| `updateServiceStatus(id, status)` | Cambia estado + activa chatEnabled si aplica |
| `assignTechnician(requestId, techId)` | Asigna técnico + activa chat |
| `acceptOffer(serviceId, offer)` | Cliente acepta oferta → estado ASIGNADO |
| `sendOffer(requestId, price, msg, techId, isCounter)` | Técnico envía propuesta |
| `toggleTechAvailability(techId, isOnline)` | Cambia estado online/offline |
| `getOpenMarketplaceRequests()` | Solicitudes abiertas para técnicos |
| `createServiceRequest(data)` | Nueva solicitud de cliente |
| `createProduct(data)` | Nuevo producto al inventario |
| `sendMessage(convId, senderId, text)` | Mensaje de chat |
| `updateUserProfile(partial)` | Actualizar perfil usuario actual |
| `resetToFactoryDefaults()` | Reiniciar toda la base de datos mock |
