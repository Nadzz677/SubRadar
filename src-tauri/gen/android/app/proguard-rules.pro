# SubRadar Release ProGuard / R8 Keep Rules

# Keep Android WebView JavaScript bridge methods exposed to the frontend
-keepclassmembers class com.nadzz677.subradar.MainActivity$SubRadarBridge {
    @android.webkit.JavascriptInterface <methods>;
}
-keepattributes *Annotation*

# Keep OAuth 2.0 / Custom Tabs & Google Sign-In classes for release minification
-keep class androidx.browser.customtabs.** { *; }
-dontwarn androidx.browser.customtabs.**
-keep class com.google.android.gms.auth.** { *; }
-dontwarn com.google.android.gms.auth.**
-keep class androidx.credentials.** { *; }
-dontwarn androidx.credentials.**

# Preserve stack trace line numbers for crash triage
-keepattributes SourceFile,LineNumberTable
