# Selorg Picker — R8 / ProGuard rules for release minify.
# Base file (Gradle): proguard-android-optimize.txt
# Do not disable minify; keep app-specific rules here only.

# ── Attributes (crash deobfuscation / reflection) ────────────────────────────
-keepattributes SourceFile,LineNumberTable,*Annotation*,Signature,InnerClasses,EnclosingMethod
-renamesourcefileattribute SourceFile

# ── React Native + New Architecture (Fabric / TurboModules) ──────────────────
-keep class com.facebook.react.** { *; }
-keep class com.facebook.react.bridge.** { *; }
-keep class com.facebook.react.uimanager.** { *; }
-keep class com.facebook.react.fabric.** { *; }
-keep class com.facebook.react.turbomodule.** { *; }
-keep class com.facebook.react.runtime.** { *; }
-keep class com.facebook.react.defaults.** { *; }
-keep class com.facebook.react.modules.** { *; }
-keep class com.facebook.react.views.** { *; }
-keep class com.facebook.react.common.** { *; }
-keep class com.facebook.react.config.** { *; }
-keep class com.facebook.react.devsupport.** { *; }
-keep class com.facebook.react.packagerconnection.** { *; }
-keep class com.facebook.soloader.** { *; }

# App entry points used by ReactActivity / ReactApplication.
-keep class com.selorgpickerapp.** { *; }
-keep public class * extends com.facebook.react.ReactApplication
-keep public class * extends com.facebook.react.ReactActivity
-keep public class * extends com.facebook.react.ReactActivityDelegate
-keep public class * extends com.facebook.react.ReactPackage
-keep class * implements com.facebook.react.bridge.NativeModule { *; }
-keep class * extends com.facebook.react.bridge.BaseJavaModule { *; }
-keepclassmembers class * { @com.facebook.react.uimanager.annotations.ReactProp <methods>; }
-keepclassmembers class * { @com.facebook.react.uimanager.annotations.ReactPropGroup <methods>; }

# ── Hermes + JNI ─────────────────────────────────────────────────────────────
-keep class com.facebook.hermes.** { *; }
-keep class com.facebook.hermes.unicode.** { *; }
-keep class com.facebook.jni.** { *; }
-keepclasseswithmembernames class * { native <methods>; }

# ── Autolinked native modules ────────────────────────────────────────────────
# react-native-gesture-handler
-keep class com.swmansion.gesturehandler.** { *; }
# react-native-screens
-keep class com.swmansion.rnscreens.** { *; }
# react-native-safe-area-context
-keep class com.th3rdwave.safeareacontext.** { *; }
# react-native-svg
-keep class com.horcrux.svg.** { *; }
# @react-native-community/geolocation
-keep class com.reactnativecommunity.geolocation.** { *; }
# @react-native-async-storage/async-storage
-keep class com.reactnativecommunity.asyncstorage.** { *; }
# react-native-keychain
-keep class com.oblador.keychain.** { *; }
# react-native-vision-camera
-keep class com.mrousavy.camera.** { *; }
# react-native-image-picker (+ FileProvider subclass)
-keep class com.imagepicker.** { *; }
-keep class com.imagepicker.ImagePickerProvider { *; }

# Camera capture content URIs
-keepnames class androidx.core.content.FileProvider

# ── Dontwarn (optional / annotation noise only) ──────────────────────────────
-dontwarn com.facebook.react.**
-dontwarn com.facebook.hermes.**
-dontwarn com.facebook.jni.**
-dontwarn javax.annotation.**
-dontwarn javax.annotation.concurrent.**
-dontwarn okhttp3.**
-dontwarn okio.**
-dontwarn org.bouncycastle.**
-dontwarn org.conscrypt.**
-dontwarn org.openjsse.**
