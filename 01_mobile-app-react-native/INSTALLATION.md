# Installation Guide - Helmet Safety App

## PowerShell Execution Policy Issue

Your system has PowerShell script execution disabled. Here are **3 ways** to install dependencies:

---

## ✅ Option 1: Use the Batch File (Recommended)

Double-click the `install.bat` file in the project root, or run:

```cmd
cd C:\Users\asifr\.gemini\antigravity\scratch\helmet-safety-app
install.bat
```

---

## ✅ Option 2: Use Command Prompt (cmd.exe)

1. Open **Command Prompt** (not PowerShell)
2. Navigate to project directory:
   ```cmd
   cd C:\Users\asifr\.gemini\antigravity\scratch\helmet-safety-app
   ```
3. Install dependencies:
   ```cmd
   npm install --legacy-peer-deps
   ```

---

## ✅ Option 3: Enable PowerShell Scripts (Admin Required)

1. Open PowerShell **as Administrator**
2. Run:
   ```powershell
   Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
   ```
3. Then install normally:
   ```powershell
   cd C:\Users\asifr\.gemini\antigravity\scratch\helmet-safety-app
   npm install --legacy-peer-deps
   ```

---

## Why `--legacy-peer-deps`?

This flag bypasses peer dependency conflicts between packages. It's safe to use and commonly needed for React Native projects with many dependencies.

---

## After Installation

### 1. Add Firebase Configuration Files

**Android:**
- Download `google-services.json` from Firebase Console
- Place in: `android/app/google-services.json`

**iOS:**
- Download `GoogleService-Info.plist` from Firebase Console  
- Place in: `ios/HelmetSafetyApp/GoogleService-Info.plist`

### 2. Run the App

**Android:**
```cmd
npx react-native run-android
```

**iOS:**
```cmd
cd ios
pod install
cd ..
npx react-native run-ios
```

---

## Troubleshooting

### If installation still fails:

1. **Clear npm cache:**
   ```cmd
   npm cache clean --force
   ```

2. **Delete node_modules and package-lock.json:**
   ```cmd
   rmdir /s /q node_modules
   del package-lock.json
   ```

3. **Try again:**
   ```cmd
   npm install --legacy-peer-deps
   ```

### If you get Metro bundler errors:

```cmd
npx react-native start --reset-cache
```

---

## Need Help?

Check the main [README.md](./README.md) for full documentation and usage instructions.
