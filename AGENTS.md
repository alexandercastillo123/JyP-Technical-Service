# AGENTS.md — Development Guide

## Project Layout

```
jyp_technical_service_mobile/
├── lib/
│   ├── main.dart                          # App entry point, MaterialApp.router
│   ├── routes/
│   │   └── app_router.dart                # GoRouter routes (single source of truth)
│   ├── theme/
│   │   └── app_theme.dart                 # AppColors + AppTheme (ThemeData)
│   ├── widgets/
│   │   ├── common_widgets.dart            # BARREL — re-exports all shared widgets
│   │   ├── jyp_app_bar.dart               # JypAppBar (PreferredSizeWidget)
│   │   ├── jyp_button.dart                # JypButton (Elevated + Outlined)
│   │   ├── jyp_text_field.dart            # JypTextField (with toggle obscure)
│   │   ├── jyp_card.dart                  # JypCard (Material + InkWell)
│   │   ├── jyp_avatar.dart                # JypAvatar + _Initials
│   │   ├── status_badge.dart              # StatusBadge
│   │   ├── section_header.dart            # SectionHeader
│   │   ├── loading_overlay.dart           # LoadingOverlay
│   │   ├── empty_state.dart               # EmptyState
│   │   └── rating_stars.dart              # RatingStars
│   └── screens/
│       ├── auth/                          # Splash, Login, Register flows
│       │   ├── splash_screen.dart
│       │   ├── account_type_screen.dart
│       │   ├── login_screen.dart
│       │   ├── register_client_screen.dart
│       │   ├── register_technician_screen.dart
│       │   ├── register_branch_screen.dart
│       │   ├── verify_code_screen.dart
│       │   ├── forgot_password_screen.dart
│       │   └── reset_password_screen.dart
│       ├── client/                        # Client-facing screens (dashboard, orders, etc.)
│       ├── branch/                        # Branch/sucursal admin screens
│       ├── technician/                    # Technician screens
│       └── shared/                        # Cross-role shared screens
└── pubspec.yaml
```

## Key Conventions

### One Public Class Per File
Every screen file must contain **exactly one public widget class**. Private helper
classes (prefixed with `_`) are allowed in the same file as the screen that uses them.

> **Rationale:** Multiple public classes in a single file cause import-name
> collisions in `app_router.dart`. Each screen has its own dedicated file in
> `lib/screens/{role}/`.

### Widget Extraction
Shared widgets live in `lib/widgets/`, one file per widget. Import them via
the barrel file:

```dart
import '../widgets/common_widgets.dart';
```

### State Class Naming
State classes follow the `<ScreenName>State` convention, never `_S` or short names:

```dart
class _RegisterBranchScreenState extends State<RegisterBranchScreen> {
  // ...
}
```

### Form Keys
Use `GlobalKey<FormState>()` — never `GlobalKey<FormValidator>()` or `GlobalKey<FormKey>()`.

### Navigation
All routes live in `AppRouter.router` (GoRouter). Push by path:

```dart
context.push('/client/service-request');
```

## Development Commands

```bash
flutter pub get
flutter analyze
flutter run
flutter test
```

## Dependencies

| Category | Library |
|----------|---------|
| Navigation | go_router |
| State Management | flutter_riverpod |
| HTTP | dio |
| Network Image | cached_network_image |
| Maps | google_maps_flutter |
| Geolocation | geolocator, geocoding |
| Storage | shared_preferences, flutter_secure_storage |
| Auth | firebase_core, firebase_auth, cloud_firestore |
| UI | google_fonts, flutter_animate, lottie |
| Forms | pinput |
