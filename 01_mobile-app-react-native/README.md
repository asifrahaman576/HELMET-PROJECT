# Helmet Safety App - Crash Detection & Emergency Response

A comprehensive React Native mobile application for motorcycle helmet crash detection with automated emergency response, real-time Bluetooth connectivity to ESP32-based smart helmets, and intelligent ambulance dispatch.

## 🚀 Features

### Core Functionality
- **🪖 Smart Helmet Integration**: Real-time Bluetooth connection to ESP32-based helmet with MPU-6050 crash sensors
- **⚡ Crash Detection**: Advanced algorithm analyzing accelerometer and gyroscope data for impact detection
- **🚨 Multi-Stage Emergency Protocol**: 
  - Stage 1 (0-10s): Loud alarm with vibration
  - Stage 2 (10-20s): Location sharing with emergency contacts
  - Stage 3 (20-30s): Voice call initialization
  - Stage 4 (30-38s): Final cancellation window
  - Stage 5 (38s+): Automatic ambulance dispatch
- **📍 Location Services**: GPS tracking with sensor-based dead reckoning fallback for remote areas
- **🚑 Intelligent Ambulance Selection**: Finds nearest ambulance using Haversine formula
- **📱 Offline Queue System**: Queues crash events during network outages, auto-dispatches when online
- **📊 Comprehensive Crash Logs**: Detailed history of all crash events with location and severity data

### Hardware Support (ESP32 Helmet)
- **MPU-6050**: Accelerometer & Gyroscope for crash detection
- **HC-SR04**: Ultrasonic sensors for blind spot monitoring (left & right)
- **Hall Effect Sensor**: Smart wear detection
- **Voltage Sensor**: Battery monitoring (0-25V)
- **Buzzer**: "Find My Helmet" feature

## 🛠️ Tech Stack

- **Framework**: React Native 0.73 with TypeScript
- **Navigation**: React Navigation (Stack & Bottom Tabs)
- **Backend**: Firebase Realtime Database & Authentication
- **Bluetooth**: react-native-ble-plx for ESP32 communication
- **Location**: @react-native-community/geolocation + react-native-sensors
- **State Management**: React Context API
- **Styling**: Custom theme system with dark mode

## 📋 Prerequisites

- Node.js >= 18
- React Native development environment set up
- Android Studio (for Android) or Xcode (for iOS)
- Firebase project with Realtime Database enabled
- ESP32-based smart helmet (optional for testing - simulation available)

## 🔧 Installation

### 1. Clone and Install Dependencies

```bash
cd helmet-safety-app
npm install
```

### 2. Firebase Configuration

1. Create a Firebase project at [https://console.firebase.google.com](https://console.firebase.google.com)
2. Enable Firebase Realtime Database
3. Enable Firebase Authentication (Email/Password)
4. Download `google-services.json` (Android) and `GoogleService-Info.plist` (iOS)
5. Place configuration files in respective platform directories

**Android**: `android/app/google-services.json`
**iOS**: `ios/HelmetSafetyApp/GoogleService-Info.plist`

### 3. Platform-Specific Setup

#### Android

```bash
cd android
./gradlew clean
cd ..
npx react-native run-android
```

#### iOS

```bash
cd ios
pod install
cd ..
npx react-native run-ios
```

## 🎯 Usage

### First Time Setup

1. **Create Account**: Sign up with email and password
2. **Grant Permissions**: Allow location, Bluetooth, notifications, phone, and SMS permissions
3. **Pair Helmet**: Scan and pair with your ESP32 helmet device
4. **Add Emergency Contacts**: Configure emergency contacts in profile
5. **Add Ambulances**: Populate ambulance database with local services

### Daily Use

1. **Connect Helmet**: Tap "Connect" on home screen to connect to paired helmet
2. **Ride**: App monitors for crashes automatically in background
3. **Emergency**: If crash detected, emergency protocol starts automatically
4. **Cancel**: Tap "I'M SAFE" during any stage to cancel emergency response

### Testing

- **Simulate Crash**: Use "Simulate Crash (Dev)" button on home screen (development mode only)
- **Find My Helmet**: Test buzzer with "Find My Helmet" button

## 📱 App Structure

```
src/
├── config/           # Firebase, constants, theme
├── context/          # React Context providers
├── navigation/       # Navigation configuration
├── screens/          # UI screens
│   ├── auth/        # Login, register
│   ├── home/        # Main dashboard
│   ├── emergency/   # Emergency alert screen
│   ├── ambulance/   # Ambulance management
│   ├── logs/        # Crash history
│   ├── queue/       # Offline queue
│   └── profile/     # User profile
├── services/         # Business logic
│   ├── AuthService.ts
│   ├── BluetoothService.ts
│   ├── CrashDetectionService.ts
│   ├── LocationService.ts
│   ├── EmergencyProtocolService.ts
│   ├── AmbulanceService.ts
│   ├── CommunicationService.ts
│   └── QueueService.ts
├── types/            # TypeScript definitions
├── utils/            # Helper functions
└── App.tsx           # Root component
```

## 🔐 Permissions Required

### Android
- `ACCESS_FINE_LOCATION` - GPS tracking
- `BLUETOOTH_CONNECT` - Helmet connection
- `BLUETOOTH_SCAN` - Device discovery
- `POST_NOTIFICATIONS` - Emergency alerts
- `CALL_PHONE` - Emergency calls
- `SEND_SMS` - Emergency SMS
- `RECORD_AUDIO` - Voice calls

### iOS
- Location (Always) - Background tracking
- Bluetooth - Helmet connection
- Notifications - Emergency alerts
- Microphone - Voice calls

## 🚨 Emergency Protocol Details

### Timing Breakdown
- **0-10s**: Alarm stage - Loud siren and vibration
- **10-20s**: Location notification - SMS to emergency contacts
- **20-30s**: Voice call preparation
- **30-38s**: Final cancellation window
- **38s+**: Ambulance dispatch (SMS + voice call)

### Cancellation
User can cancel at any stage by tapping the "I'M SAFE - CANCEL" button on the emergency alert screen.

## 🗺️ Location Services

### GPS Mode
- High accuracy GPS tracking
- Updates every 5 seconds
- Accuracy threshold: < 10 meters

### Fallback Mode (Sensor-based Dead Reckoning)
- Activates when GPS unavailable
- Uses accelerometer for movement estimation
- Accuracy threshold: < 50 meters
- Ideal for tunnels, underground parking

## 🚑 Ambulance Selection Algorithm

1. Filters active ambulances from database
2. Calculates distance using Haversine formula
3. Filters by service area radius
4. Prioritizes by type: Hospital > Private > Public
5. Selects nearest match
6. Falls back to default emergency number (112/911) if no match

## 📊 Database Schema

### Firebase Realtime Database Structure
```
{
  "users": {
    "userId": {
      "email": "...",
      "displayName": "...",
      "emergencyContacts": [...]
    }
  },
  "ambulances": {
    "ambulanceId": {
      "name": "...",
      "phoneNumber": "...",
      "location": {...},
      "serviceArea": {...}
    }
  },
  "crashLogs": {
    "crashId": {
      "timestamp": "...",
      "location": {...},
      "sensorData": {...},
      "impactSeverity": "...",
      "responseActions": [...]
    }
  }
}
```

## 🧪 Testing

```bash
# Run unit tests
npm test

# Run with coverage
npm test -- --coverage

# Run integration tests
npm run test:integration

# Run E2E tests (iOS)
npm run test:e2e:ios

# Run E2E tests (Android)
npm run test:e2e:android
```

## 🐛 Troubleshooting

### Bluetooth Connection Issues
- Ensure Bluetooth is enabled on phone
- Check helmet is powered on
- Try unpairing and re-pairing device
- Verify ESP32 is broadcasting correctly

### Location Not Working
- Grant "Always Allow" location permission
- Enable high accuracy mode in phone settings
- Check GPS signal strength

### Emergency Protocol Not Starting
- Verify crash detection is enabled (check home screen)
- Ensure helmet is connected
- Check sensor data is being received

## 📝 License

This project is for educational and safety purposes.

## 🤝 Contributing

Contributions welcome! Please ensure:
- Code follows TypeScript best practices
- All tests pass
- Emergency features are thoroughly tested

## ⚠️ Disclaimer

This app is designed to assist in emergencies but should not be relied upon as the sole safety measure. Always wear proper safety gear and follow traffic regulations.

## 📧 Support

For issues or questions, please open a GitHub issue.

---

**Built with ❤️ for rider safety**
