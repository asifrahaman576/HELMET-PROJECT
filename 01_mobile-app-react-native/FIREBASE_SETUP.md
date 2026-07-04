# Firebase Setup Guide - Helmet Safety App

This guide will walk you through setting up Firebase for your Helmet Safety App.

## 📋 Prerequisites

- Google account
- Your app is already using Firebase Database URL: `https://helme-t15b45-default-rtdb.asia-southeast1.firebasedatabase.app`

---

## Step 1: Access Firebase Console

1. Go to [Firebase Console](https://console.firebase.google.com)
2. Sign in with your Google account
3. Find your existing project **"helme-t15b45"** (or create a new one if needed)

---

## Step 2: Enable Required Services

### 2.1 Enable Realtime Database

1. In Firebase Console, click **"Realtime Database"** in the left menu
2. Click **"Create Database"** (if not already created)
3. Choose location: **asia-southeast1** (matches your URL)
4. Start in **"Test mode"** for development (we'll secure it later)
5. Click **"Enable"**

### 2.2 Enable Authentication

1. Click **"Authentication"** in the left menu
2. Click **"Get Started"**
3. Go to **"Sign-in method"** tab
4. Enable **"Email/Password"**
5. Click **"Save"**

---

## Step 3: Add Android App

### 3.1 Register Android App

1. In Firebase Console, click the **⚙️ (Settings)** icon → **Project settings**
2. Scroll down to **"Your apps"** section
3. Click the **Android icon** to add an Android app
4. Fill in the details:
   - **Android package name**: `com.helmetsafetyapp` (or your chosen package name)
   - **App nickname**: Helmet Safety (optional)
   - **Debug signing certificate SHA-1**: (optional for now)
5. Click **"Register app"**

### 3.2 Download google-services.json

1. Click **"Download google-services.json"**
2. Save the file
3. **Place it in your project:**
   ```
   C:\Users\asifr\.gemini\antigravity\scratch\helmet-safety-app\android\app\google-services.json
   ```

### 3.3 Configure Android Build Files

The app is already configured, but verify these files exist:

**android/build.gradle** (project level):
```gradle
buildscript {
    dependencies {
        classpath 'com.google.gms:google-services:4.4.0'
    }
}
```

**android/app/build.gradle** (app level):
```gradle
apply plugin: 'com.google.gms.google-services'

dependencies {
    implementation platform('com.google.firebase:firebase-bom:32.7.0')
}
```

---

## Step 4: Add iOS App (If targeting iOS)

### 4.1 Register iOS App

1. In Firebase Console → Project settings
2. Click the **iOS icon** to add an iOS app
3. Fill in the details:
   - **iOS bundle ID**: `com.helmetsafetyapp` (must match Xcode project)
   - **App nickname**: Helmet Safety (optional)
4. Click **"Register app"**

### 4.2 Download GoogleService-Info.plist

1. Click **"Download GoogleService-Info.plist"**
2. Save the file
3. **Place it in your project:**
   ```
   C:\Users\asifr\.gemini\antigravity\scratch\helmet-safety-app\ios\HelmetSafetyApp\GoogleService-Info.plist
   ```

### 4.3 Add to Xcode (Mac only)

1. Open Xcode: `ios/HelmetSafetyApp.xcworkspace`
2. Drag `GoogleService-Info.plist` into the project navigator
3. Ensure **"Copy items if needed"** is checked
4. Select your app target

---

## Step 5: Configure Firebase Realtime Database Rules

### 5.1 Set Up Security Rules

1. Go to **Realtime Database** in Firebase Console
2. Click the **"Rules"** tab
3. Replace with these rules:

```json
{
  "rules": {
    "users": {
      "$uid": {
        ".read": "$uid === auth.uid",
        ".write": "$uid === auth.uid"
      }
    },
    "ambulances": {
      ".read": "auth != null",
      "$ambulanceId": {
        ".write": "auth != null"
      }
    },
    "crashLogs": {
      "$uid": {
        ".read": "$uid === auth.uid",
        ".write": "$uid === auth.uid"
      }
    },
    "queue": {
      "$uid": {
        ".read": "$uid === auth.uid",
        ".write": "$uid === auth.uid"
      }
    }
  }
}
```

4. Click **"Publish"**

### 5.2 Understanding the Rules

- **users**: Users can only read/write their own data
- **ambulances**: All authenticated users can read, any authenticated user can add/edit
- **crashLogs**: Users can only access their own crash logs
- **queue**: Users can only access their own queue

---

## Step 6: Create Test User

### 6.1 Add User via Console

1. Go to **Authentication** → **Users** tab
2. Click **"Add user"**
3. Enter:
   - **Email**: test@example.com
   - **Password**: Test123456
4. Click **"Add user"**

### 6.2 Or Sign Up via App

Once the app is running, you can create users directly through the app's sign-up screen.

---

## Step 7: Verify Firebase Configuration

### 7.1 Check File Locations

Ensure these files exist:

```
✅ android/app/google-services.json
✅ ios/HelmetSafetyApp/GoogleService-Info.plist (if using iOS)
```

### 7.2 Check Package Name Matches

**Android**: Open `android/app/build.gradle` and verify:
```gradle
defaultConfig {
    applicationId "com.helmetsafetyapp"  // Must match Firebase
}
```

**iOS**: Open `ios/HelmetSafetyApp.xcodeproj` in Xcode and verify Bundle Identifier matches.

---

## Step 8: Test Firebase Connection

### 8.1 Run the App

```cmd
cd C:\Users\asifr\.gemini\antigravity\scratch\helmet-safety-app
npx react-native run-android
```

### 8.2 Test Authentication

1. Open the app
2. Try logging in with your test user
3. Or create a new account

### 8.3 Check Firebase Console

1. Go to **Authentication** → **Users**
2. You should see your user appear
3. Go to **Realtime Database** → **Data**
4. You should see data being created

---

## 🔧 Troubleshooting

### "Default Firebase app not initialized"

**Solution**: Ensure `google-services.json` is in the correct location:
```
android/app/google-services.json
```

### "No Firebase App '[DEFAULT]' has been created"

**Solution**: 
1. Clean and rebuild:
   ```cmd
   cd android
   gradlew clean
   cd ..
   npx react-native run-android
   ```

### Authentication not working

**Solution**:
1. Verify Email/Password is enabled in Firebase Console
2. Check Firebase rules allow authentication
3. Ensure internet connection is available

### Database permission denied

**Solution**:
1. Check your database rules (Step 5)
2. Ensure user is authenticated before accessing database
3. Verify rules are published

---

## 📱 Quick Reference

### Firebase Console URLs

- **Console**: https://console.firebase.google.com
- **Your Database**: https://helme-t15b45-default-rtdb.asia-southeast1.firebasedatabase.app

### Config File Locations

```
android/app/google-services.json
ios/HelmetSafetyApp/GoogleService-Info.plist
```

### Test Credentials

Create via app or Firebase Console:
- Email: your-email@example.com
- Password: (minimum 6 characters)

---

## 🎯 Next Steps

After Firebase is set up:

1. ✅ Install dependencies (see INSTALLATION.md)
2. ✅ Add Firebase config files (this guide)
3. ✅ Run the app
4. ✅ Test authentication
5. ✅ Add ambulance data
6. ✅ Test crash detection simulation

---

## 🔐 Security Notes

### For Production:

1. **Update Database Rules**: Change from test mode to production rules
2. **Enable App Check**: Protect against abuse
3. **Set up Firebase Storage Rules**: If using file uploads
4. **Enable 2FA**: For admin accounts
5. **Monitor Usage**: Set up billing alerts

### Recommended Production Rules:

```json
{
  "rules": {
    "users": {
      "$uid": {
        ".read": "$uid === auth.uid",
        ".write": "$uid === auth.uid",
        ".validate": "newData.hasChildren(['email', 'displayName'])"
      }
    },
    "ambulances": {
      ".read": "auth != null",
      "$ambulanceId": {
        ".write": "auth != null && (
          !data.exists() || 
          data.child('createdBy').val() === auth.uid ||
          root.child('users').child(auth.uid).child('isAdmin').val() === true
        )"
      }
    }
  }
}
```

---

Need help? Check the main [README.md](./README.md) or [INSTALLATION.md](./INSTALLATION.md)
