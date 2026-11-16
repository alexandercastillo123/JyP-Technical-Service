import '../models/user_model.dart';

/// Datos de verificación de identidad que se envían en multipart al backend.
class IdentityDocuments {
  final String? dniFrontPath;
  final String? dniBackPath;

  const IdentityDocuments({this.dniFrontPath, this.dniBackPath});

  bool get isComplete => (dniFrontPath?.isNotEmpty ?? false) && (dniBackPath?.isNotEmpty ?? false);
}

abstract class IAuthRepository {
  Future<UserEntity> login(String email, String password);
  Future<UserEntity> registerClient({
    required String fullName,
    required String email,
    required String phone,
    required String password,
    required String address,
    required String birthDate,
    required String dni,
    required IdentityDocuments documents,
  });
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
  });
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
  });
  Future<bool> verifyCode(String email, String code);
  Future<bool> forgotPassword(String email);
  Future<bool> resetPasswordWithCode(String email, String code, String newPassword);
  Future<UserEntity?> getCurrentUser();
  Future<void> logout();
  Future<UserEntity> updateProfile(UserEntity user);
}
