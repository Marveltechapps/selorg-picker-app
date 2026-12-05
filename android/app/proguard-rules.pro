# Add project specific ProGuard rules here.
# By default, the flags in this file are appended to flags specified
# in /usr/local/Cellar/android-sdk/24.3.3/tools/proguard/proguard-android.txt
# You can edit the include path and order by changing the proguardFiles
# directive in build.gradle.
#
# For more details, see
#   http://developer.android.com/guide/developing/tools/proguard.html

# React Native, Hermes, and the native modules this app links.
-keep class com.facebook.hermes.unicode.** { *; }
-keep class com.facebook.jni.** { *; }
-keep class com.facebook.react.bridge.** { *; }
-keep class com.facebook.react.turbomodule.** { *; }
-keep class com.facebook.react.uimanager.** { *; }
-keep class com.swmansion.gesturehandler.** { *; }
-keep class com.swmansion.rnscreens.** { *; }
-keep class com.mrousavy.camera.** { *; }
-keep class com.horcrux.svg.** { *; }
-keep class com.reactnativecommunity.geolocation.** { *; }
-keep class com.imagepicker.** { *; }
-keep class com.imagepicker.ImagePickerProvider { *; }
-keep class com.reactnativecommunity.asyncstorage.** { *; }
-keep class com.oblador.keychain.** { *; }
-keep class com.th3rdwave.safeareacontext.** { *; }
-keepclasseswithmembernames class * { native <methods>; }
-dontwarn com.facebook.react.**
# FileProvider path XML must survive resource shrinking if enabled later.
-keepnames class androidx.core.content.FileProvider
