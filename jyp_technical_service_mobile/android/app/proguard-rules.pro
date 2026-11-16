# Add project specific ProGuard rules here.
# You can control the set of applied configuration files using the
# proguardFiles setting in build.gradle.

-keep class io.flutter.app.** { *; }
-keep class io.flutter.plugin.** { *; }
-keep class io.flutter.plugin.provider.** { *; }
-keep class io.flutter.plugins.** { *; }
-dontwarn io.flutter.**
