# Datos Mock — J&P Technical Service

## ¿Qué es el MockDatabase?

Es la **única fuente de verdad** para los datos de prueba durante el desarrollo.
No hay datos hardcodeados en pantallas ni componentes.

## Mobile: `lib/data/mock/mock_database.dart`

### Estructura (Singleton)

```dart
final db = MockDatabase.instance;  // Singleton

db.users          // List<UserEntity>
db.serviceRequests // List<ServiceRequest>
db.appointments   // List<Appointment>
db.branches       // List<Branch>
db.products       // List<Product>
db.cartItems      // List<CartItem>
db.orders         // List<Order>
db.chatMessages   // Map<String, List<ChatMessage>>
db.conversations  // List<ChatConversation>
db.techWallet     // TechWallet
db.techStats      // TechStats
db.currentUser    // UserEntity (sesión activa)
```

### Datos pre-cargados

| Colección | IDs de ejemplo |
|-----------|---------------|
| Usuarios | `usr_client_01`, `usr_tech_01`, `usr_branch_01` |
| Solicitudes | `req_01` (con 2 ofertas), `req_02` (pendiente) |
| Citas | `apt_01` (en camino), `apt_02` (completada) |
| Sucursales | `branch_miraflores`, `branch_san_isidro`, `branch_surco` |
| Productos | `prod_01` … `prod_06` |
| Chats | `chat_carlos`, `chat_branch` |

### Cómo acceder correctamente desde una pantalla

```dart
// ✅ Correcto: via provider
final userId = ref.read(authProvider).user?.id;
final myAppointments = ref.read(appointmentProvider).appointments
    .where((a) => a.technicianId == userId).toList();

// ❌ Incorrecto: hardcoded
final myAppointments = [MockDatabase.instance.appointments[0]]; // NUNCA
```

---

## Web: `src/data/mock/mockDatabase.ts`

### Estructura (Singleton con Observer)

```typescript
export const mockDb = new MockDatabaseService();

// Suscribirse a cambios (ya hecho en App.tsx)
const unsub = mockDb.subscribe(() => forceRerender());

// Acceder a los datos
mockDb.serviceRequests          // ServiceRequest[]
mockDb.users                    // UserEntity[]
mockDb.wallets                  // Record<string, TechWallet>
mockDb.techStats                // Record<string, TechStats>
mockDb.currentUser              // UserEntity (sesión activa)
```

### Datos pre-cargados

| Colección | Descripción |
|-----------|-------------|
| `users` | 5 usuarios (1 cliente, 2 técnicos, 1 branch, 1 admin) |
| `serviceRequests` | 6 solicitudes en diferentes estados |
| `branches` | 3 sucursales en Lima |
| `products` | Productos de inventario por sucursal |
| `wallets` | Billeteras de técnicos con transacciones |
| `appointments` | Citas programadas |
| `conversations + messages` | Chats inicializados |

### Métodos de mutación (todos llaman `notify()` internamente)

```typescript
mockDb.updateServiceStatus(id, status)
mockDb.assignTechnician(requestId, techId)
mockDb.acceptOffer(serviceId, offer)
mockDb.sendOffer(requestId, price, msg, techId, isCounter)
mockDb.toggleTechAvailability(techId, isOnline)
mockDb.createServiceRequest(data)
mockDb.createProduct(data)
mockDb.sendMessage(convId, senderId, text)
mockDb.updateUserProfile(partial)
mockDb.resetToFactoryDefaults()    // Reinicia localStorage y seed
```

### Persistencia

El mockDb guarda todo en `localStorage` bajo la clave `jyp_tech_service_web_db_v1`.
Para resetear, usa el botón "Reset DB" en el Topbar o llama `mockDb.resetToFactoryDefaults()`.
