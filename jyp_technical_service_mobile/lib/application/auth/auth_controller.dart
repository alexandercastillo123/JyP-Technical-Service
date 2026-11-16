import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../domain/auth/models/user_model.dart';
import '../../domain/auth/repositories/auth_repository.dart';

class AuthState {
  final UserEntity? user;
  final bool isLoading;
  final String? error;
  final UserRole selectedRole;

  const AuthState({
    this.user,
    this.isLoading = false,
    this.error,
    this.selectedRole = UserRole.client,
  });

  bool get isAuthenticated => user != null;

  AuthState copyWith({
    UserEntity? user,
    bool? isLoading,
    String? error,
    UserRole? selectedRole,
    bool clearUser = false,
  }) {
    return AuthState(
      user: clearUser ? null : (user ?? this.user),
      isLoading: isLoading ?? this.isLoading,
      error: error,
      selectedRole: selectedRole ?? this.selectedRole,
    );
  }
}

class AuthController extends StateNotifier<AuthState> {
  final IAuthRepository _repository;

  AuthController(this._repository) : super(const AuthState()) {
    _init();
  }

  Future<void> _init() async {
    final current = await _repository.getCurrentUser();
    if (current != null) {
      state = state.copyWith(user: current, selectedRole: current.role);
    }
  }

  void setSelectedRole(UserRole role) {
    state = state.copyWith(selectedRole: role);
  }

  Future<bool> login(String email, String password) async {
    state = state.copyWith(isLoading: true, error: null);
    try {
      final user = await _repository.login(email, password);
      state = state.copyWith(user: user, isLoading: false, selectedRole: user.role);
      return true;
    } catch (e) {
      state = state.copyWith(isLoading: false, error: e.toString());
      return false;
    }
  }

  /// Registro: crea la cuenta en el backend y queda pendiente del OTP.
  /// NO autentica todavía; la sesión se activa en [verifyCode].
  Future<bool> registerClient({
    required String fullName,
    required String email,
    required String phone,
    required String password,
    required String address,
    required String birthDate,
    required String dni,
    required IdentityDocuments documents,
  }) async {
    state = state.copyWith(isLoading: true, error: null);
    try {
      await _repository.registerClient(
        fullName: fullName,
        email: email,
        phone: phone,
        password: password,
        address: address,
        birthDate: birthDate,
        dni: dni,
        documents: documents,
      );
      state = state.copyWith(isLoading: false, selectedRole: UserRole.client);
      return true;
    } catch (e) {
      state = state.copyWith(isLoading: false, error: e.toString());
      return false;
    }
  }

  Future<bool> registerTechnician({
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
    state = state.copyWith(isLoading: true, error: null);
    try {
      await _repository.registerTechnician(
        fullName: fullName,
        email: email,
        phone: phone,
        password: password,
        dniRuc: dniRuc,
        birthDate: birthDate,
        prestige: prestige,
        specializationIds: specializationIds,
        institution: institution,
        certificateTitle: certificateTitle,
        empiricalBio: empiricalBio,
        baseRate: baseRate,
        documents: documents,
        certificatePath: certificatePath,
      );
      state = state.copyWith(isLoading: false, selectedRole: UserRole.technician);
      return true;
    } catch (e) {
      state = state.copyWith(isLoading: false, error: e.toString());
      return false;
    }
  }

  Future<bool> registerBranch({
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
    state = state.copyWith(isLoading: true, error: null);
    try {
      await _repository.registerBranch(
        storeName: storeName,
        email: email,
        phone: phone,
        password: password,
        address: address,
        managerName: managerName,
        ruc: ruc,
        district: district,
        facadePhotoPath: facadePhotoPath,
        licensePath: licensePath,
      );
      state = state.copyWith(isLoading: false, selectedRole: UserRole.branch);
      return true;
    } catch (e) {
      state = state.copyWith(isLoading: false, error: e.toString());
      return false;
    }
  }

  /// Verifica el OTP y, al activar la cuenta, carga el perfil real.
  Future<bool> verifyCode(String email, String code) async {
    state = state.copyWith(isLoading: true, error: null);
    try {
      await _repository.verifyCode(email, code);
      final user = await _repository.getCurrentUser();
      if (user != null) {
        state = state.copyWith(
          user: user,
          isLoading: false,
          selectedRole: user.role,
        );
      } else {
        state = state.copyWith(isLoading: false);
      }
      return true;
    } catch (e) {
      state = state.copyWith(isLoading: false, error: e.toString());
      return false;
    }
  }

  Future<bool> forgotPassword(String email) async {
    state = state.copyWith(isLoading: true, error: null);
    try {
      await _repository.forgotPassword(email);
      state = state.copyWith(isLoading: false);
      return true;
    } catch (e) {
      state = state.copyWith(isLoading: false, error: e.toString());
      return false;
    }
  }

  Future<bool> resetPasswordWithCode(
      String email, String code, String newPassword) async {
    state = state.copyWith(isLoading: true, error: null);
    try {
      await _repository.resetPasswordWithCode(email, code, newPassword);
      state = state.copyWith(isLoading: false);
      return true;
    } catch (e) {
      state = state.copyWith(isLoading: false, error: e.toString());
      return false;
    }
  }

  Future<void> logout() async {
    await _repository.logout();
    state = state.copyWith(clearUser: true);
  }

  Future<bool> updateProfile(UserEntity user) async {
    state = state.copyWith(isLoading: true, error: null);
    try {
      final updated = await _repository.updateProfile(user);
      state = state.copyWith(user: updated, isLoading: false);
      return true;
    } catch (e) {
      state = state.copyWith(isLoading: false, error: e.toString());
      return false;
    }
  }
}
