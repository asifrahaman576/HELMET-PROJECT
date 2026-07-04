# Running Helmet Safety App in Android Studio

Yes! You can absolutely run this React Native app in Android Studio. Here's how:

## 🎯 Method 1: Open in Android Studio (Recommended)

### Step 1: Open the Android Project

1. Open **Android Studio**
2. Click **"Open an Existing Project"**
3. Navigate to and select:
   ```
   C:\Users\asifr\.gemini\antigravity\scratch\helmet-safety-app\android
   ```
4. Click **"OK"**

### Step 2: Wait for Gradle Sync

- Android Studio will automatically sync Gradle
- This may take 5-10 minutes the first time
- You'll see progress at the bottom of the screen

### Step 3: Start Metro Bundler

Open a **Command Prompt** and run:
```cmd
cd C:\Users\asifr\.gemini\antigravity\scratch\helmet-safety-app
npx react-native start
```

Keep this terminal open!

### Step 4: Run the App

In Android Studio:
1. Select your device/emulator from the dropdown (top toolbar)
2. Click the **green "Run" button** ▶️ (or press Shift+F10)
3. The app will build and install on your device

---

## 🎯 Method 2: Command Line with Android Studio Emulator

### Step 1: Start an Emulator from Android Studio

1. Open Android Studio
2. Click **"Device Manager"** (phone icon on right sidebar)
3. Click **"Create Device"** if you don't have one
4. Select a device (e.g., Pixel 5)
5. Download a system image (API 33 recommended)
6. Click **"Finish"**
7. Click the **Play button** ▶️ to start the emulator

### Step 2: Run React Native Command

In **Command Prompt**:
```cmd
cd C:\Users\asifr\.gemini\antigravity\scratch\helmet-safety-app
npx react-native run-android
```

---

## 📱 Using a Physical Device

### Step 1: Enable Developer Options

On your Android phone:
1. Go to **Settings** → **About Phone**
2. Tap **"Build Number"** 7 times
3. Go back to **Settings** → **Developer Options**
4. Enable **"USB Debugging"**

### Step 2: Connect via USB

1. Connect phone to computer via USB
2. Allow USB debugging when prompted on phone
3. In Command Prompt, verify connection:
   ```cmd
   adb devices
   ```
   You should see your device listed

### Step 3: Run the App

```cmd
cd C:\Users\asifr\.gemini\antigravity\scratch\helmet-safety-app
npx react-native run-android
```

---

## 🔧 Android Studio Features You Can Use

### 1. **Logcat (View Logs)**
- Click **"Logcat"** tab at the bottom
- Filter by package: `com.smarthelmet.rider`
- See all console.log() output and errors

### 2. **Build Variants**
- Click **"Build"** → **"Select Build Variant"**
- Switch between `debug` and `release`

### 3. **Gradle Tasks**
- Click **"Gradle"** tab on the right
- Run tasks like:
  - `app` → `Tasks` → `build` → `clean`
  - `app` → `Tasks` → `install` → `installDebug`

### 4. **Edit Native Code**
- Navigate to `android/app/src/main/java/com/smarthelmet/rider/`
- Edit `MainActivity.java` or `MainApplication.java`
- Changes require rebuild

### 5. **Resource Files**
- Edit `AndroidManifest.xml`
- Add app icons in `res/mipmap/`
- Edit strings in `res/values/strings.xml`

---

## 🚀 Recommended Workflow

### For Development:

1. **Open Android Studio** → Open `android` folder
2. **Start Metro Bundler** in Command Prompt:
   ```cmd
   npx react-native start
   ```
3. **Run from Android Studio** → Click ▶️ button
4. **Edit React Native code** in VS Code
5. **Hot reload** → Press `R` twice in Metro terminal or shake device

### For Debugging:

1. **React Native Debugger**: Press `Ctrl+M` (emulator) or shake device
2. **Enable "Debug JS Remotely"**
3. **View Logcat** in Android Studio for native logs
4. **Chrome DevTools** opens automatically for JS debugging

---

## 🐛 Troubleshooting

### "Gradle sync failed"

**Solution:**
1. Click **"File"** → **"Invalidate Caches"** → **"Invalidate and Restart"**
2. Or in terminal:
   ```cmd
   cd android
   gradlew clean
   cd ..
   ```

### "Metro bundler not running"

**Solution:**
Start it manually:
```cmd
npx react-native start --reset-cache
```

### "App crashes immediately"

**Solution:**
1. Check Logcat for errors
2. Ensure Metro bundler is running
3. Try:
   ```cmd
   npx react-native run-android --reset-cache
   ```

### "Unable to load script"

**Solution:**
1. Ensure Metro bundler is running
2. Check device/emulator can reach your computer
3. Try:
   ```cmd
   adb reverse tcp:8081 tcp:8081
   npx react-native start
   ```

---

## 📊 Build APK in Android Studio

### Debug APK:
1. Click **"Build"** → **"Build Bundle(s) / APK(s)"** → **"Build APK(s)"**
2. APK location: `android/app/build/outputs/apk/debug/app-debug.apk`

### Release APK:
1. Click **"Build"** → **"Generate Signed Bundle / APK"**
2. Follow the wizard to create a keystore
3. APK location: `android/app/build/outputs/apk/release/`

---

## ⚡ Quick Commands Reference

```cmd
# Start Metro bundler
npx react-native start

# Run on Android
npx react-native run-android

# Clean build
cd android && gradlew clean && cd ..

# List devices
adb devices

# Reverse port (if needed)
adb reverse tcp:8081 tcp:8081

# View logs
adb logcat | findstr "ReactNative"
```

---

## 🎯 Best Practices

1. **Always start Metro bundler first** before running the app
2. **Use Android Studio for native code** (Java/Kotlin)
3. **Use VS Code for React Native code** (TypeScript/JavaScript)
4. **Keep both open** for full-stack development
5. **Use Logcat** for debugging native crashes
6. **Use Chrome DevTools** for debugging JavaScript

---

## 📚 Additional Resources

- **React Native Docs**: https://reactnative.dev/docs/running-on-device
- **Android Studio Guide**: https://developer.android.com/studio/run
- **Debugging Guide**: https://reactnative.dev/docs/debugging

---

**You're all set!** Open the `android` folder in Android Studio and start developing! 🚀
