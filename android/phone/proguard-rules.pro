# Keep WebView JavaScript bridge methods intact
-keepattributes JavascriptInterface,Annotation,Signature,InnerClasses,EnclosingMethod,LineNumberTable,SourceFile
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}

# Keep app entry points, receivers, activities, and bridge classes
-keep class tr.fetih.akin.** { *; }
-keep class tr.fetih.game.** { *; }

# Keep AndroidX Startup, WorkManager, Room (*_Impl reflection), SQLite & CoreComponentFactory
-keep class androidx.startup.** { *; }
-keep class androidx.work.** { *; }
-keep class androidx.room.** { *; }
-keep class * extends androidx.room.RoomDatabase { *; }
-keep class * extends androidx.work.ListenableWorker { *; }
-keep class * extends androidx.startup.Initializer { *; }
-keep class **_Impl { *; }
-keep class androidx.sqlite.** { *; }
-keep class androidx.core.app.CoreComponentFactory { *; }

# Keep Kotlin Coroutines & DataTransport (used by WorkManager / Play Services)
-keep class kotlinx.coroutines.** { *; }
-keep class com.google.android.datatransport.** { *; }

# Keep Google Play Billing Library v8 classes
-keep class com.android.billingclient.** { *; }
-dontwarn com.android.billingclient.**

# Keep Google Mobile Ads, UMP, Play Core & Play Games Services v2
-keep class com.google.android.gms.** { *; }
-keep class com.google.android.ump.** { *; }
-keep class com.google.android.play.** { *; }
-dontwarn com.google.android.gms.**
-dontwarn com.google.android.ump.**
-dontwarn com.google.android.play.**

# Keep AndroidX WebKit
-keep class androidx.webkit.** { *; }
-keep class org.chromium.support_lib_boundary.** { *; }
