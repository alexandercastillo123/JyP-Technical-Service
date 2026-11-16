# J&P Technical Service - Flutter App

Sistema movil geolocalizado para el despacho dinamico y la intermediacion segura de soporte tecnico.

## Informacion del Proyecto

- **Nombre**: J&P Technical Service  
- **Prototipo Stitch**: [Ver en Stitch](https://stitch.withgoogle.com/projects/17306360017266627042)
- **Plataforma**: Flutter (Android & iOS)
- **Tema**: Modo oscuro con acento verde #13EC13
- **Tipografia**: Manrope (Google Fonts)
- **Esquinas**: Redondeadas (Round Full)

## Roles de Usuario

| Rol | Descripcion | Color |
|-----|-------------|-------|
| Cliente | Solicita servicios IT y compra componentes | `#00B8D9` |
| Tecnico | Ofrece servicios de soporte tecnico | `#13EC13` |
| Sucursal | Gestiona tienda, catalogo y pedidos | `#7C4DFF` |

## Estructura del Proyecto

```
jyp_technical_service/
|- lib/
|  |- main.dart                    # Punto de entrada
|  |- theme/
|  |  \- app_theme.dart            # Tema oscuro con paleta verde
|  |- routes/
|  |  \- app_router.dart           # Rutas con GoRouter
|  |- widgets/
|  |  \- common_widgets.dart       # Widgets reutilizables
|  \- screens/
|     |- auth/                     # Pantallas de autenticacion
|     |  |- splash_screen.dart
|     |  |- account_type_screen.dart
|     |  |- login_screen.dart
|     |  |- register_client_screen.dart
|     |  |- register_technician_screen.dart
|     |  |- register_branch_screen.dart
|     |  |- verify_code_screen.dart
|     |  |- forgot_password_screen.dart
|     |  \- reset_password_screen.dart
|     |- client/                   # Pantallas del cliente
|     |  |- client_home_screen.dart
|     |  |- branch_list_screen.dart
|     |  |- branch_catalog_screen.dart
|     |  |- cart_screen.dart
|     |  |- checkout_screen.dart
|     |  |- order_confirmed_screen.dart
|     |  |- order_detail_screen.dart
|     |  |- order_history_screen.dart
|     |  |- service_request_screen.dart
|     |  |- service_summary_screen.dart
|     |  |- searching_technician_screen.dart
|     |  |- appointment_detail_screen.dart
|     |  |- appointment_cancel_screen.dart
|     |  |- appointment_cancelled_screen.dart
|     |  |- schedule_appointment_screen.dart
|     |  |- chat_screen.dart
|     |  |- profile_screen.dart
|     |  |- edit_profile_screen.dart
|     |  |- delivery_addresses_screen.dart
|     |  |- help_center_screen.dart
|     |  \- quick_service_screen.dart
|     |- technician/               # Pantallas del tecnico
|     |  |- technician_home_screen.dart
|     |  |- client_requests_screen.dart
|     |  |- tech_appointment_detail_screen.dart
|     |  |- tech_chat_screen.dart
|     |  \- tech_cancel_appointment_screen.dart
|     |- branch/                   # Pantallas de sucursal
|     |  |- branch_home_screen.dart
|     |  |- branch_catalog_mgmt_screen.dart
|     |  |- branch_orders_screen.dart
|     |  |- branch_schedule_screen.dart
|     |  |- branch_chats_screen.dart
|     |  |- branch_profile_screen.dart
|     |  \- add_product_screen.dart
|     \- shared/                   # Pantallas compartidas
|        |- services_available_screen.dart
|        \- it_marketplace_screen.dart
|- android/                        # Configuracion Android
\- pubspec.yaml                    # Dependencias Flutter
```

## Dependencias Principales

### UI y Navegacion
- `go_router` - Navegacion declarativa
- `google_fonts` - Tipografia Manrope
- `flutter_animate` - Animaciones fluidas
- `shimmer` - Efectos de carga
- `cached_network_image` - Imagenes con cache

### Estado
- `flutter_riverpod` - Gestion de estado

### Mapas y Geolocalizacion
- `google_maps_flutter` - Mapas de Google
- `geolocator` - Ubicacion GPS
- `geocoding` - Geocodificacion

### Backend
- `firebase_core` + `firebase_auth` - Autenticacion
- `cloud_firestore` - Base de datos en tiempo real
- `firebase_messaging` - Notificaciones push
- `firebase_storage` - Almacenamiento de archivos

### Utilidades
- `dio` - Cliente HTTP
- `flutter_secure_storage` - Almacenamiento seguro
- `image_picker` - Seleccion de imagenes
- `pinput` - Campo OTP
- `intl` - Internacionalizacion

## Configuracion Inicial

### 1. Instalar Flutter
```bash
# Descargar Flutter SDK
# https://flutter.dev/docs/get-started/install/windows

# Verificar instalacion
flutter doctor
```

### 2. Instalar dependencias
```bash
cd jyp_technical_service
flutter pub get
```

### 3. Configurar Firebase
1. Crear proyecto en Firebase Console
2. Descargar `google-services.json` para Android
3. Colocar en `android/app/google-services.json`
4. Configurar `GoogleService-Info.plist` para iOS

### 4. Configurar Google Maps
1. Obtener API Key en Google Cloud Console
2. Habilitar: Maps SDK for Android, Maps SDK for iOS
3. Reemplazar `YOUR_GOOGLE_MAPS_API_KEY` en `AndroidManifest.xml`

### 5. Configurar fuentes Manrope
Descargar las fuentes de Google Fonts y colocarlas en `assets/fonts/`:
- Manrope-Regular.ttf
- Manrope-Medium.ttf
- Manrope-SemiBold.ttf
- Manrope-Bold.ttf
- Manrope-ExtraBold.ttf

### 6. Ejecutar la app
```bash
flutter run
```

## Paleta de Colores

```dart
// Primario
static const primary = Color(0xFF13EC13);      // Verde J&P

// Fondos
static const bgDark = Color(0xFF080D08);        // Fondo principal
static const bgCard = Color(0xFF0F180F);        // Tarjetas

// Texto
static const textPrimary = Color(0xFFF0FFF0);  // Texto principal
static const textSecondary = Color(0xFFB0CCB0); // Texto secundario
```

## Caracteristicas Implementadas

### Autenticacion
- [x] Pantalla de bienvenida (Splash)
- [x] Seleccion de tipo de cuenta
- [x] Login con email/password
- [x] Registro de cliente, tecnico y sucursal
- [x] Verificacion de codigo OTP
- [x] Recuperar contrasena

### Cliente
- [x] Dashboard con acciones rapidas
- [x] Lista de sucursales cercanas
- [x] Catalogo de productos
- [x] Carrito de compras
- [x] Proceso de checkout
- [x] Historial de pedidos
- [x] Solicitud de servicio IT
- [x] Chat con tecnico
- [x] Perfil de usuario
- [x] Direcciones de entrega

### Tecnico
- [x] Vista de solicitudes de clientes
- [x] Detalle de cita
- [x] Chat con cliente
- [x] Cancelacion de cita

### Sucursal
- [x] Dashboard de sucursal
- [x] Gestion de catalogo
- [x] Pedidos pendientes
- [x] Agenda de servicios
- [x] Chats con clientes
- [x] Perfil de sucursal
- [x] Agregar productos

## Arquitectura

La aplicacion sigue una arquitectura limpia con:
- **GoRouter** para navegacion declarativa basada en rutas
- **Riverpod** para gestion de estado reactivo
- **Separacion por roles**: Cliente / Tecnico / Sucursal
- **Tema centralizado** en `AppTheme` y `AppColors`
- **Widgets reutilizables** en `common_widgets.dart`
