# Add project specific ProGuard rules here.
# Keep Capacitor core & WebView JS bridge intact when R8 minification is enabled.
-keepattributes JavascriptInterface
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}

-keep class com.getcapacitor.** { *; }
-keep class com.newme.newsapp.** { *; }

# Preserve source file & line numbers for crash stack traces (Crashlytics / Play Vitals)
-keepattributes SourceFile,LineNumberTable
-renamesourcefileattribute SourceFile
