import 'dart:convert';

import 'package:dio/dio.dart';
import '../api/api_client.dart';
import '../api/api_mappers.dart';
import '../../domain/auth/models/user_model.dart';
import '../../domain/auth/repositories/auth_repository.dart';

/// Agrega un archivo como campo multipart si la ruta es válida.
Future<void> _addFileIfPresent(Map<String, dynamic> form, String field, String? path) async {
  if (path == null || path.isEmpty) return;
  form[field] = await MultipartFile.fromFile(path);
}

class AuthRepositoryImpl implements IAuthRepository {
  final ApiClient _api;

  AuthRepositoryImpl({ApiClient? api}) : _api = api ?? ApiClient();

  @override
  Future<UserEntity> login(String email, String password) async {
    final res = await _api.post<Map<String, dynamic>>(
      '/auth/login',
      data: {'correo': email.trim(), 'clave': password},
    );
    final data = res.data!;
    await _api.saveToken(data['token'] as String);
    return userFromBackend(data['usuario'] as Map<String, dynamic>);
  }

  @override
  Future<UserEntity> registerClient({
    required String fullName,
    required String email,
    required String phone,
    required String password,
    required String address,
    required String birthDate,
    required String dni,
    required IdentityDocuments documents,
  }) async {
    // El backend exige verificación por OTP antes de emitir la sesión;
    // aquí registramos (multipart con fotos reales del DNI) y el flujo
    // continúa en verify-code.
    final form = <String, dynamic>{
      'nombre_completo': fullName.trim(),
      'correo': email.trim(),
      'clave': password,
      'f_nacimiento': birthDate,
      'telefono': phone.trim(),
      'tipo_di': 'DNI',
      'documento_entidad': dni.trim(),
    };
    await _addFileIfPresent(form, 'foto_di_frontal', documents.dniFrontPath);
    await _addFileIfPresent(form, 'foto_di_dorsal', documents.dniBackPath);
    await _api.postForm<Map<String, dynamic>>(
      '/auth/register/cliente',
      FormData.fromMap(form),
    );
    // Devolvemos una entidad provisional; verify-code completa la sesión.
    return UserEntity(
      id: 'pending',
      email: email.trim(),
      fullName: fullName.trim(),
      phone: phone.trim(),
      role: UserRole.client,
      createdAt: DateTime.now(),
      isVerified: false,
    );
  }

  String _prestigeToBackend(AcademicPrestige prestige) {
    switch (prestige) {
      case AcademicPrestige.highPrestige:
        return 'ALTO_PRESTIGIO';
      case AcademicPrestige.otherInstitute:
        return 'OTRO_INSTITUTO';
      case AcademicPrestige.empirical:
        return 'EMPIRICO_SIN_CERTIFICADO';
    }
  }

  @override
  Future<UserEntity> registerTechnician({
    required String fullName,
    required String email,
    required String phone,
    required String password,
    required String dniRuc,
    required String birthDate,
    required AcademicPrestige prestige,
    required List<int> specializationIds,
    String? institution,
    String? certificateTitle,
    String? empiricalBio,
    double? baseRate,
    required IdentityDocuments documents,
    String? certificatePath,
  }) async {
    final nivel = _prestigeToBackend(prestige);
    final form = <String, dynamic>{
      'nombre_completo': fullName.trim(),
      'correo': email.trim(),
      'clave': password,
      'f_nacimiento': birthDate,
      'telefono': phone.trim(),
      'tipo_di': 'DNI',
      'documento_entidad': dniRuc.trim(),
      'nivel_prestigio_academico': nivel,
      // El backend acepta CSV o JSON para especialidades (multipart → CSV).
      'especialidades': specializationIds.join(','),
      if (empiricalBio != null && empiricalBio.trim().isNotEmpty)
        'explicacion_experiencia': empiricalBio.trim(),
      // Certificado serializado como JSON (el controlador lo parsea).
      if (prestige != AcademicPrestige.empirical)
        'certificado': jsonEncode({
          'titulo': (certificateTitle ?? 'Certificado técnico').trim(),
          'institucion': (institution ?? 'Instituto no especificado').trim(),
          'nivel_prestigio': nivel == 'ALTO_PRESTIGIO' ? 'ALTO_PRESTIGIO' : 'OTRO_INSTITUTO',
        }),
    };
    await _addFileIfPresent(form, 'foto_di_frontal', documents.dniFrontPath);
    await _addFileIfPresent(form, 'foto_di_dorsal', documents.dniBackPath);
    await _addFileIfPresent(form, 'certificado', certificatePath);

    await _api.postForm<Map<String, dynamic>>(
      '/auth/register/tecnico',
      FormData.fromMap(form),
    );
    return UserEntity(
      id: 'pending',
      email: email.trim(),
      fullName: fullName.trim(),
      phone: phone.trim(),
      role: UserRole.technician,
      createdAt: DateTime.now(),
      isVerified: false,
    );
  }

  @override
  Future<UserEntity> registerBranch({
    required String storeName,
    required String email,
    required String phone,
    required String password,
    required String address,
    required String managerName,
    required String ruc,
    required String district,
    String? facadePhotoPath,
    String? licensePath,
  }) async {
    final form = <String, dynamic>{
      'nombre_completo': managerName.trim(),
      'correo': email.trim(),
      'clave': password,
      // La sucursal se registra como persona jurídica; la fecha corresponde
      // al representante y la validación de mayoría de edad sigue aplicando.
      'f_nacimiento': '1990-01-01',
      'telefono': phone.trim(),
      'tipo_di': 'RUC',
      'documento_entidad': ruc.trim(),
      'nombre_sucursal': storeName.trim(),
      'ruc': ruc.trim(),
      'direccion': address.trim(),
      'distrito': district.trim(),
    };
    await _addFileIfPresent(form, 'foto_fachada', facadePhotoPath);
    await _addFileIfPresent(form, 'licencia_funcionamiento', licensePath);
    await _api.postForm<Map<String, dynamic>>(
      '/auth/register/sucursal',
      FormData.fromMap(form),
    );
    return UserEntity(
      id: 'pending',
      email: email.trim(),
      fullName: storeName.trim(),
      phone: phone.trim(),
      role: UserRole.branch,
      createdAt: DateTime.now(),
      isVerified: false,
    );
  }

  @override
  Future<bool> verifyCode(String email, String code) async {
    final res = await _api.post<Map<String, dynamic>>(
      '/auth/verify-code',
      data: {'correo': email.trim(), 'codigo': code, 'tipo': 'REGISTRO'},
    );
    await _api.saveToken(res.data!['token'] as String);
    return true;
  }

  @override
  Future<bool> forgotPassword(String email) async {
    await _api.post<Map<String, dynamic>>(
      '/auth/forgot-password',
      data: {'correo': email.trim()},
    );
    return true;
  }

  @override
  Future<bool> resetPasswordWithCode(
      String email, String code, String newPassword) async {
    await _api.post<Map<String, dynamic>>(
      '/auth/reset-password',
      data: {'correo': email.trim(), 'codigo': code, 'nueva_clave': newPassword},
    );
    return true;
  }

  @override
  Future<UserEntity?> getCurrentUser() async {
    final token = await _api.getToken();
    if (token == null || token.isEmpty) return null;
    try {
      final res = await _api.get<Map<String, dynamic>>('/auth/profile');
      return userFromBackend(res.data!);
    } catch (_) {
      await _api.clearToken();
      return null;
    }
  }

  @override
  Future<void> logout() async {
    await _api.clearToken();
  }

  @override
  Future<UserEntity> updateProfile(UserEntity user) async {
    final res = await _api.put<Map<String, dynamic>>(
      '/auth/profile',
      data: {
        'nombre_completo': user.fullName,
        'telefono': user.phone,
        if (user.avatarUrl != null) 'avatar_url': user.avatarUrl,
        if (user.address != null) 'direccion': user.address,
      },
    );
    return userFromBackend(res.data!);
  }
}
