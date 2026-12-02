# Add project specific ProGuard rules here.
# By default, the flags in this file are appended to flags specified
# in /usr/local/Cellar/android-sdk/24.3.3/tools/proguard/proguard-android.txt
# You can edit the include path and order by changing the proguardFiles
# directive in build.gradle.
#
# For more details, see
#   http://developer.android.com/guide/developing/tools/proguard.html

# react-native-reanimated
-keep class com.swmansion.reanimated.** { *; }
-keep class com.facebook.react.turbomodule.** { *; }

# WorkManager is created by androidx.startup.InitializationProvider while the
# process is binding, before any screen runs. react-native-maps 1.29.11 pulls
# androidx.work:work-runtime:2.9.1, which depends on Room 2.5.0. That Room
# release only ships:
#   -keep class * extends androidx.room.RoomDatabase
# AGP 9.2.1 (React Native 0.88) applies that as a strict full-mode keep, so R8
# removes WorkDatabase_Impl's unused no-arg constructor. Room 2.5 then fails
# Class.newInstance() inside getGeneratedImplementation and throws:
#   Failed to create an instance of class androidx.work.impl.WorkDatabase.canonicalName
# The ".canonicalName" suffix is Room 2.5's Kotlin template ("$klass.canonicalName"),
# not an obfuscated name. Room 2.7.0's own consumer rule keeps the constructor.
-keep class * extends androidx.room.RoomDatabase { void <init>(); }

# Add any project specific keep options here:
