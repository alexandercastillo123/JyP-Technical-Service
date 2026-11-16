import 'package:dio/dio.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';

import '../../core/constants/app_constants.dart';
import '../../core/errors/failures.dart';

/// Cliente HTTP del backend J&P.
///
/// - Inyecta el JWT almacenado en cada petición.
/// - Normaliza los errores del backend ({ error, message, statusCode })
///   a las [Failure] del dominio.
class ApiClient {
  final Dio _dio;
  final FlutterSecureStorage _storage;

  static const String _tokenKey = 'jyp_auth_token';

  /// Token en memoria para uso síncrono (p. ej. firmar URLs de /uploads).
  static String? currentToken;

  ApiClient({Dio? dio, FlutterSecureStorage? storage})
      : _dio = dio ?? Dio(),
        _storage = storage ?? const FlutterSecureStorage() {
    _dio.options
      ..baseUrl = AppConstants.apiBaseUrl
      ..connectTimeout = const Duration(seconds: 15)
      ..receiveTimeout = const Duration(seconds: 20)
      ..headers = {'Content-Type': 'application/json'};

    _dio.interceptors.add(InterceptorsWrapper(
      onRequest: (options, handler) async {
        final token = await getToken();
        if (token != null && token.isNotEmpty) {
          options.headers['Authorization'] = 'Bearer $token';
        }
        handler.next(options);
      },
    ));
  }

  Future<String?> getToken() async {
    final token = await _storage.read(key: _tokenKey);
    currentToken = token;
    return token;
  }

  Future<void> saveToken(String token) async {
    currentToken = token;
    await _storage.write(key: _tokenKey, value: token);
  }

  Future<void> clearToken() async {
    currentToken = null;
    await _storage.delete(key: _tokenKey);
  }

  Future<Response<T>> get<T>(String path, {Map<String, dynamic>? query}) =>
      _request(() => _dio.get<T>(path, queryParameters: query));

  Future<Response<T>> post<T>(String path, {dynamic data}) =>
      _request(() => _dio.post<T>(path, data: data));

  Future<Response<T>> put<T>(String path, {dynamic data}) =>
      _request(() => _dio.put<T>(path, data: data));

  Future<Response<T>> postForm<T>(String path, FormData data) =>
      _request(() => _dio.post<T>(path, data: data));

  Future<Response<T>> _request<T>(
      Future<Response<T>> Function() call) async {
    try {
      return await call();
    } on DioException catch (e) {
      throw _mapError(e);
    }
  }

  Failure _mapError(DioException e) {
    final status = e.response?.statusCode ?? 0;
    final data = e.response?.data;

    String message = 'Error inesperado del servidor.';
    if (data is Map && data['message'] != null) {
      message = data['message'].toString();
    } else if (e.type == DioExceptionType.connectionTimeout ||
        e.type == DioExceptionType.connectionError) {
      return const NetworkFailure();
    } else if (e.message != null) {
      message = e.message!;
    }

    if (status == 401) return AuthFailure(message);
    if (status == 400 || status == 422) return ValidationFailure(message);
    if (status == 403) return AuthFailure(message);
    return ServerFailure(message, code: status > 0 ? '$status' : null);
  }
}
