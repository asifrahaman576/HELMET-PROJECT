# Smart Helmet Companion App Details

## App Overview

- **App Name:** Smart Helmet Companion
- **Package Name:** com.smarthelmet.rider
- **Min SDK:** 26
- **Target SDK:** 34
- **Version Code:** 1
- **Version Name:** "1.0"

## Permissions

The application requests the following permissions:

- `android.permission.BLUETOOTH`
- `android.permission.BLUETOOTH_ADMIN`
- `android.permission.BLUETOOTH_CONNECT`
- `android.permission.BLUETOOTH_SCAN`
- `android.permission.ACCESS_FINE_LOCATION`
- `android.permission.ACCESS_COARSE_LOCATION`
- `android.permission.SEND_SMS`
- `android.permission.CALL_PHONE`
- `android.permission.FOREGROUND_SERVICE`
- `android.permission.SYSTEM_ALERT_WINDOW`
- `android.permission.WAKE_LOCK`
- `android.permission.VIBRATE`
- `android.permission.POST_NOTIFICATIONS`
- `android.permission.INTERNET`
- `android.permission.ACCESS_NETWORK_STATE`

## App Components

### Activities

- `com.smarthelmet.rider.activities.LoginActivity` (Launcher Activity)
- `com.smarthelmet.rider.activities.MainActivity`
- `com.smarthelmet.rider.activities.ProfileSetupActivity`
- `com.smarthelmet.rider.activities.SettingsActivity`

### Services

- `com.smarthelmet.rider.services.CrashAlertService`
- `com.smarthelmet.rider.services.BluetoothService`

## Dependencies

### AndroidX Libraries

- `androidx.appcompat:appcompat:1.6.1`
- `com.google.android.material:material:1.11.0`
- `androidx.constraintlayout:constraintlayout:2.1.4`
- `androidx.cardview:cardview:1.0.0`
- `androidx.core:core-ktx:1.12.0`
- `androidx.datastore:datastore-preferences:1.0.0`

### Firebase

- `com.google.firebase:firebase-bom:34.7.0`
- `com.google.firebase:firebase-auth`
- `com.google.firebase:firebase-database`
- `com.google.firebase:firebase-analytics`

### Google Play Services

- `com.google.android.gms:play-services-location:21.1.0`

### Other Libraries

- `org.jetbrains.kotlinx:kotlinx-coroutines-android:1.7.3`
- `org.jetbrains.kotlin:kotlin-stdlib:1.9.22`
- `com.airbnb.android:lottie:6.3.0`
- `de.hdodenhof:circleimageview:3.1.0`
- `com.google.code.gson:gson:2.10.1`

### Testing

- `junit:junit:4.13.2`
- `androidx.test.ext:junit:1.1.5`
- `androidx.test.espresso:espresso-core:3.5.1`
