import 'dart:io' show Platform;

class AppConstants {
  static const String appName = 'J&P Technical Service';
  static const String appVersion = '1.0.0';

  /// URL base del backend. Resolución en orden:
  /// 1. `--dart-define=API_BASE_URL=https://mi-api.com` (producción / dispositivos físicos).
  /// 2. Android emulador → 10.0.2.2 (alias del localhost del host).
  /// 3. iOS simulador / desktop → localhost.
  static String get apiBaseUrl {
    const fromEnv = String.fromEnvironment('API_BASE_URL');
    if (fromEnv.isNotEmpty) {
      return fromEnv.endsWith('/api') ? fromEnv : '$fromEnv/api';
    }
    if (Platform.isAndroid) return 'http://10.0.2.2:3000/api';
    return 'http://localhost:3000/api';
  }

  /// Origen base (sin /api) para Socket.IO y URLs de uploads.
  static String get apiOrigin {
    final url = apiBaseUrl;
    return url.substring(0, url.length - '/api'.length);
  }

  // Currency
  static const String currencySymbol = 'S/.';
  static const String currencyCode = 'PEN';

  // Support
  static const String supportPhone = '+51 987 654 321';
  static const String supportEmail = 'contacto@jyptechnicalservice.com';

  // Default coordinates (Lima, Perú)
  static const double defaultLat = -12.1215;
  static const double defaultLng = -77.0298;

  /// Catálogo fijo de franjas horarias de la agenda de servicios.
  /// Debe coincidir con FRANJAS_HORARIAS del backend (service.dto.ts).
  static const List<String> timeSlots = [
    '09:00 AM - 11:00 AM',
    '11:00 AM - 01:00 PM',
    '02:00 PM - 04:00 PM',
    '04:00 PM - 06:00 PM',
    '06:00 PM - 08:00 PM',
  ];

  /// Antelación máxima de agenda en días (igual que la validación del backend).
  static const int maxScheduleDaysAhead = 30;
}
