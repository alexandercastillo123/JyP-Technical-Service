import 'dart:math';

import 'package:dio/dio.dart';

import '../../core/errors/failures.dart';

/// Tokenización de tarjeta directa contra Culqi, sin SDK ni WebView.
///
/// La app envía los datos de tarjeta SOLO a `secure.culqi.com` usando la llave
/// pública de la sucursal. El backend nunca los recibe: solo recibe el token
/// devuelto por Culqi para realizar el cargo server-to-server.
class CulqiTokenService {
  static const String _tokensUrl = 'https://secure.culqi.com/v2/tokens';

  final Dio _dio;

  CulqiTokenService({Dio? dio})
      : _dio = dio ??
            Dio(BaseOptions(
              connectTimeout: const Duration(seconds: 15),
              receiveTimeout: const Duration(seconds: 20),
              headers: const {'Content-Type': 'application/json'},
            ));

  /// Devuelve un token de tarjeta listo para enviar al checkout del backend.
  ///
  /// En modo simulado (o sin llave pública) genera un token local igual que el
  /// checkout web: no se hace ninguna llamada a Culqi.
  Future<String> tokenize({
    required String publicKey,
    required bool simulated,
    required String cardNumber,
    required String cvv,
    required String expirationMonth,
    required String expirationYear,
    required String email,
  }) async {
    final key = publicKey.trim();
    if (simulated || key.isEmpty) {
      return 'tkn_sim_${DateTime.now().millisecondsSinceEpoch}_'
          '${Random().nextInt(1 << 32).toRadixString(36)}';
    }

    final digits = cardNumber.replaceAll(RegExp(r'\D'), '');
    final month = int.tryParse(expirationMonth.replaceAll(RegExp(r'\D'), '')) ?? 0;
    final year = _parseYear(expirationYear);

    if (digits.length != 16 || month < 1 || month > 12 || year < 2024 ||
        cvv.trim().length < 3 || !email.contains('@')) {
      throw const ValidationFailure('Revisa los datos de la tarjeta.');
    }

    try {
      final response = await _dio.post<Map<String, dynamic>>(
        _tokensUrl,
        options: Options(headers: {
          'Authorization': 'Bearer $key',
          'Content-Type': 'application/json',
        }),
        data: {
          'card_number': digits,
          'cvv': cvv.trim(),
          'expiration_month': month,
          'expiration_year': year,
          'email': email.trim(),
        },
      );

      final data = response.data;
      final id = data?['id']?.toString() ?? '';
      final isToken = data?['object'] == 'token' || id.startsWith('tkn_');
      if (response.statusCode == 200 && isToken && id.isNotEmpty) return id;

      throw ServerFailure(_messageFrom(data) ?? 'No se pudo tokenizar la tarjeta.');
    } on DioException catch (e) {
      throw ServerFailure(
        _messageFrom(e.response?.data) ??
            'No se pudo conectar con Culqi. Verifica tu conexión e inténtalo de nuevo.',
        code: e.response?.statusCode?.toString(),
      );
    }
  }

  int _parseYear(String value) {
    final digits = value.replaceAll(RegExp(r'\D'), '');
    if (digits.length >= 4) return int.tryParse(digits.substring(0, 4)) ?? 0;
    return 2000 + (int.tryParse(digits) ?? 0);
  }

  String? _messageFrom(dynamic data) {
    if (data is! Map) return null;
    for (final key in ['user_message', 'merchant_message', 'message']) {
      final value = data[key]?.toString().trim();
      if (value != null && value.isNotEmpty) return value;
    }
    return null;
  }
}
