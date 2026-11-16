import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';

// ============================================================
// J&P PERIFÉRICOS S.A.C. - APP THEME
// Official Brand Identity: Electric Royal Blue #2C1FF3, Manrope font
// Supports Dark Mode & Light Mode
// ============================================================

class AppColors {
  // Official Corporate Brand Blue (J&P Periféricos S.A.C.)
  static const primary = Color(0xFF2C1FF3);
  static const primaryDark = Color(0xFF1B11C2);
  static const primaryLight = Color(0xFF5A4EFF);
  static const primarySurface = Color(0xFF14153A);

  // Backgrounds (Dark Mode)
  static const bgDark = Color(0xFF090A14);
  static const bgCard = Color(0xFF101222);
  static const bgCardElevated = Color(0xFF171A30);
  static const bgInput = Color(0xFF0C0E1C);

  // Backgrounds (Light Mode)
  static const bgLight = Color(0xFFF5F7FD);
  static const bgCardLight = Color(0xFFFFFFFF);
  static const bgInputLight = Color(0xFFEDF1FB);

  // Surfaces
  static const surface1 = Color(0xFF111428);
  static const surface2 = Color(0xFF181C38);
  static const surface3 = Color(0xFF20264A);

  // Text (Dark Mode)
  static const textPrimary = Color(0xFFF2F5FF);
  static const textSecondary = Color(0xFFA5B0D6);
  static const textMuted = Color(0xFF64709A);
  static const textDisabled = Color(0xFF384060);

  // Text (Light Mode)
  static const textPrimaryLight = Color(0xFF0F172A);
  static const textSecondaryLight = Color(0xFF475569);
  static const textMutedLight = Color(0xFF94A3B8);

  // Borders
  static const border = Color(0xFF20264A);
  static const borderLight = Color(0xFFE2E8F0);
  static const borderActive = Color(0xFF2C1FF3);
  static const borderCard = Color(0xFF1C2242);

  // Status colors
  static const success = Color(0xFF00E676);
  static const warning = Color(0xFFFFB300);
  static const error = Color(0xFFFF2A42);
  static const info = Color(0xFF00B8D9);

  // User Roles
  static const clientColor = Color(0xFF00B8D9);
  static const technicianColor = Color(0xFF2C1FF3);
  static const branchColor = Color(0xFF8C52FF);

  // Gradients
  static const gradientPrimary = LinearGradient(
    colors: [Color(0xFF2C1FF3), Color(0xFF1B11C2)],
    begin: Alignment.topLeft,
    end: Alignment.bottomRight,
  );
  static const gradientDark = LinearGradient(
    colors: [Color(0xFF0F1122), Color(0xFF070810)],
    begin: Alignment.topCenter,
    end: Alignment.bottomCenter,
  );
  static const gradientCard = LinearGradient(
    colors: [Color(0xFF13162C), Color(0xFF0E1020)],
    begin: Alignment.topLeft,
    end: Alignment.bottomRight,
  );
}

class AppTheme {
  static ThemeData get darkTheme {
    return ThemeData(
      useMaterial3: true,
      brightness: Brightness.dark,
      colorScheme: const ColorScheme.dark(
        primary: AppColors.primary,
        onPrimary: Colors.white,
        primaryContainer: AppColors.primarySurface,
        onPrimaryContainer: AppColors.primaryLight,
        secondary: Color(0xFF00B8D9),
        onSecondary: Colors.white,
        tertiary: Color(0xFF8C52FF),
        surface: AppColors.bgDark,
        onSurface: AppColors.textPrimary,
        surfaceContainerHighest: AppColors.surface2,
        outline: AppColors.border,
        error: AppColors.error,
      ),
      scaffoldBackgroundColor: AppColors.bgDark,
      fontFamily: 'Manrope',
      textTheme: GoogleFonts.manropeTextTheme(
        const TextTheme(
          displayLarge: TextStyle(color: AppColors.textPrimary, fontSize: 32, fontWeight: FontWeight.w800, letterSpacing: -0.5),
          displayMedium: TextStyle(color: AppColors.textPrimary, fontSize: 28, fontWeight: FontWeight.w700, letterSpacing: -0.3),
          headlineLarge: TextStyle(color: AppColors.textPrimary, fontSize: 24, fontWeight: FontWeight.w700),
          headlineMedium: TextStyle(color: AppColors.textPrimary, fontSize: 20, fontWeight: FontWeight.w600),
          titleLarge: TextStyle(color: AppColors.textPrimary, fontSize: 18, fontWeight: FontWeight.w600),
          titleMedium: TextStyle(color: AppColors.textPrimary, fontSize: 16, fontWeight: FontWeight.w600),
          titleSmall: TextStyle(color: AppColors.textSecondary, fontSize: 14, fontWeight: FontWeight.w500),
          bodyLarge: TextStyle(color: AppColors.textPrimary, fontSize: 16, fontWeight: FontWeight.w400),
          bodyMedium: TextStyle(color: AppColors.textSecondary, fontSize: 14, fontWeight: FontWeight.w400),
          bodySmall: TextStyle(color: AppColors.textMuted, fontSize: 12, fontWeight: FontWeight.w400),
          labelLarge: TextStyle(color: AppColors.textPrimary, fontSize: 14, fontWeight: FontWeight.w600),
        ),
      ),
      appBarTheme: const AppBarTheme(
        backgroundColor: AppColors.bgDark,
        elevation: 0,
        centerTitle: true,
        scrolledUnderElevation: 0,
        titleTextStyle: TextStyle(fontFamily: 'Manrope', color: AppColors.textPrimary, fontSize: 18, fontWeight: FontWeight.w700),
        iconTheme: IconThemeData(color: AppColors.textPrimary),
      ),
      elevatedButtonTheme: ElevatedButtonThemeData(
        style: ElevatedButton.styleFrom(
          backgroundColor: AppColors.primary,
          foregroundColor: Colors.white,
          elevation: 0,
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
          textStyle: const TextStyle(fontFamily: 'Manrope', fontSize: 16, fontWeight: FontWeight.w700),
          padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 16),
        ),
      ),
      outlinedButtonTheme: OutlinedButtonThemeData(
        style: OutlinedButton.styleFrom(
          foregroundColor: AppColors.primary,
          side: const BorderSide(color: AppColors.primary, width: 1.5),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
          textStyle: const TextStyle(fontFamily: 'Manrope', fontSize: 16, fontWeight: FontWeight.w600),
          padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 16),
        ),
      ),
      cardTheme: CardThemeData(
        color: AppColors.bgCard,
        elevation: 0,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(20),
          side: const BorderSide(color: AppColors.border, width: 1),
        ),
        margin: EdgeInsets.zero,
      ),
    );
  }

  static ThemeData get lightTheme {
    return ThemeData(
      useMaterial3: true,
      brightness: Brightness.light,
      colorScheme: const ColorScheme.light(
        primary: AppColors.primary,
        onPrimary: Colors.white,
        primaryContainer: Color(0xFFE8E9FF),
        onPrimaryContainer: AppColors.primaryDark,
        secondary: Color(0xFF00B8D9),
        onSecondary: Colors.white,
        surface: AppColors.bgLight,
        onSurface: AppColors.textPrimaryLight,
        outline: AppColors.borderLight,
        error: AppColors.error,
      ),
      scaffoldBackgroundColor: AppColors.bgLight,
      fontFamily: 'Manrope',
      textTheme: GoogleFonts.manropeTextTheme(
        const TextTheme(
          displayLarge: TextStyle(color: AppColors.textPrimaryLight, fontSize: 32, fontWeight: FontWeight.w800),
          displayMedium: TextStyle(color: AppColors.textPrimaryLight, fontSize: 28, fontWeight: FontWeight.w700),
          headlineLarge: TextStyle(color: AppColors.textPrimaryLight, fontSize: 24, fontWeight: FontWeight.w700),
          headlineMedium: TextStyle(color: AppColors.textPrimaryLight, fontSize: 20, fontWeight: FontWeight.w600),
          titleLarge: TextStyle(color: AppColors.textPrimaryLight, fontSize: 18, fontWeight: FontWeight.w600),
          titleMedium: TextStyle(color: AppColors.textPrimaryLight, fontSize: 16, fontWeight: FontWeight.w600),
          titleSmall: TextStyle(color: AppColors.textSecondaryLight, fontSize: 14, fontWeight: FontWeight.w500),
          bodyLarge: TextStyle(color: AppColors.textPrimaryLight, fontSize: 16, fontWeight: FontWeight.w400),
          bodyMedium: TextStyle(color: AppColors.textSecondaryLight, fontSize: 14, fontWeight: FontWeight.w400),
          bodySmall: TextStyle(color: AppColors.textMutedLight, fontSize: 12, fontWeight: FontWeight.w400),
        ),
      ),
      appBarTheme: const AppBarTheme(
        backgroundColor: Colors.white,
        elevation: 0,
        centerTitle: true,
        scrolledUnderElevation: 0,
        titleTextStyle: TextStyle(fontFamily: 'Manrope', color: AppColors.textPrimaryLight, fontSize: 18, fontWeight: FontWeight.w700),
        iconTheme: IconThemeData(color: AppColors.textPrimaryLight),
      ),
      elevatedButtonTheme: ElevatedButtonThemeData(
        style: ElevatedButton.styleFrom(
          backgroundColor: AppColors.primary,
          foregroundColor: Colors.white,
          elevation: 2,
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
          textStyle: const TextStyle(fontFamily: 'Manrope', fontSize: 16, fontWeight: FontWeight.w700),
          padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 16),
        ),
      ),
      cardTheme: CardThemeData(
        color: AppColors.bgCardLight,
        elevation: 2,
        shadowColor: Colors.black.withOpacity(0.04),
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(20),
          side: const BorderSide(color: AppColors.borderLight, width: 1),
        ),
      ),
    );
  }
}
