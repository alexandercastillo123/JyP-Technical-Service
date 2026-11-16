enum UserRole {
  client,
  technician,
  branch;

  String get label {
    switch (this) {
      case UserRole.client:
        return 'Cliente';
      case UserRole.technician:
        return 'Técnico IT';
      case UserRole.branch:
        return 'Sucursal J&P';
    }
  }

  static UserRole fromString(String val) {
    switch (val.toLowerCase()) {
      case 'technician':
      case 'tecnico':
        return UserRole.technician;
      case 'branch':
      case 'sucursal':
        return UserRole.branch;
      default:
        return UserRole.client;
    }
  }
}

enum AcademicPrestige {
  highPrestige, // SENATI, UNMSM, UNI, CIBERTEC, TECSUP
  otherInstitute, // Otros institutos técnicos
  empirical; // Empírico sin certificado con justificación

  String get label {
    switch (this) {
      case AcademicPrestige.highPrestige:
        return 'Alto Prestigio (SENATI, UNMSM, UNI, etc.)';
      case AcademicPrestige.otherInstitute:
        return 'Otro Instituto / Academia Técnica';
      case AcademicPrestige.empirical:
        return 'Empírico / Por Oficio (Sin Certificado)';
    }
  }
}

class TechCertificate {
  final String id;
  final String title;
  final String institution;
  final AcademicPrestige prestige;
  final String documentUrl;
  final bool isApproved;
  final DateTime? emissionDate;

  const TechCertificate({
    required this.id,
    required this.title,
    required this.institution,
    required this.prestige,
    required this.documentUrl,
    this.isApproved = false,
    this.emissionDate,
  });
}

class UserEntity {
  final String id;
  final String email;
  final String fullName;
  final String phone;
  final UserRole role;
  final String? avatarUrl;
  final String? address;
  final String? dniRuc;
  final String? dniFrontPhotoUrl;
  final String? dniBackPhotoUrl;
  final DateTime createdAt;
  final bool isVerified;
  final bool isBranchEmployee;
  final String? branchId;
  final AcademicPrestige academicPrestige;
  final String? empiricalBio;
  final List<TechCertificate> certificates;
  final double? baseHourlyRate;

  const UserEntity({
    required this.id,
    required this.email,
    required this.fullName,
    required this.phone,
    required this.role,
    this.avatarUrl,
    this.address,
    this.dniRuc,
    this.dniFrontPhotoUrl,
    this.dniBackPhotoUrl,
    required this.createdAt,
    this.isVerified = true,
    this.isBranchEmployee = false,
    this.branchId,
    this.academicPrestige = AcademicPrestige.highPrestige,
    this.empiricalBio,
    this.certificates = const [],
    this.baseHourlyRate = 45.0,
  });

  UserEntity copyWith({
    String? fullName,
    String? phone,
    String? avatarUrl,
    String? address,
    String? dniRuc,
    String? dniFrontPhotoUrl,
    String? dniBackPhotoUrl,
    bool? isVerified,
    bool? isBranchEmployee,
    String? branchId,
    AcademicPrestige? academicPrestige,
    String? empiricalBio,
    List<TechCertificate>? certificates,
    double? baseHourlyRate,
  }) {
    return UserEntity(
      id: id,
      email: email,
      fullName: fullName ?? this.fullName,
      phone: phone ?? this.phone,
      role: role,
      avatarUrl: avatarUrl ?? this.avatarUrl,
      address: address ?? this.address,
      dniRuc: dniRuc ?? this.dniRuc,
      dniFrontPhotoUrl: dniFrontPhotoUrl ?? this.dniFrontPhotoUrl,
      dniBackPhotoUrl: dniBackPhotoUrl ?? this.dniBackPhotoUrl,
      createdAt: createdAt,
      isVerified: isVerified ?? this.isVerified,
      isBranchEmployee: isBranchEmployee ?? this.isBranchEmployee,
      branchId: branchId ?? this.branchId,
      academicPrestige: academicPrestige ?? this.academicPrestige,
      empiricalBio: empiricalBio ?? this.empiricalBio,
      certificates: certificates ?? this.certificates,
      baseHourlyRate: baseHourlyRate ?? this.baseHourlyRate,
    );
  }
}

