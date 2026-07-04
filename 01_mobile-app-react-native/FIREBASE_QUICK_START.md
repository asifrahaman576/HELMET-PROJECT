# 🔥 Firebase Quick Setup - Helmet Safety App

## 📥 Download Config Files

### Step 1: Go to Firebase Console
👉 https://console.firebase.google.com

### Step 2: Select Your Project
Find: **helme-t15b45**

### Step 3: Download Files

#### For Android:
1. Go to **Project Settings** ⚙️
2. Scroll to **Your apps** → Android app
3. Download **google-services.json**
4. Place here: `android/app/google-services.json`

#### For iOS:
1. Go to **Project Settings** ⚙️
2. Scroll to **Your apps** → iOS app  
3. Download **GoogleService-Info.plist**
4. Place here: `ios/HelmetSafetyApp/GoogleService-Info.plist`

---

## ✅ Checklist

- [ ] Download `google-services.json`
- [ ] Place in `android/app/` folder
- [ ] Download `GoogleService-Info.plist` (iOS only)
- [ ] Place in `ios/HelmetSafetyApp/` folder
- [ ] Enable Authentication (Email/Password)
- [ ] Enable Realtime Database
- [ ] Set database rules (see FIREBASE_SETUP.md)
- [ ] Create test user
- [ ] Run app and test login

---

## 🎯 File Locations

```
helmet-safety-app/
├── android/
│   └── app/
│       └── google-services.json  ← Place here
└── ios/
    └── HelmetSafetyApp/
        └── GoogleService-Info.plist  ← Place here
```

---

## 🔐 Database Rules (Copy & Paste)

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
    }
  }
}
```

---

## 🧪 Test User

Create in Firebase Console → Authentication → Users:
- **Email**: test@helmetsafety.com
- **Password**: Test123456

---

## 📚 Full Guide

See [FIREBASE_SETUP.md](./FIREBASE_SETUP.md) for detailed instructions.

---

## ⚡ Quick Commands

```cmd
# Install dependencies
npm install --legacy-peer-deps

# Run Android
npx react-native run-android

# Run iOS
cd ios && pod install && cd ..
npx react-native run-ios
```
