# 📱 Smart Helmet Rider App - Detailed Documentation

This document contains the complete design details, architecture, and core source code for the **Helmet Safety App**.

---

## 1. Project Overview

**App Purpose**: A React Native application for motorcycle riders that pairs with a smart helmet via Bluetooth to provide:
*   Real-time accident detection
*   Emergency alerts
*   Blind spot monitoring
*   Queue management via Bluetooth

**Architecture**:
*   **Framework**: React Native (0.73+)
*   **Language**: TypeScript
*   **Navigation**: React Navigation (Stack + Bottom Tabs)
*   **State Management**: Context API (`AuthContext`)
*   **Styling**: Custom Theme System (No external UI library dependency)

---

## 2. Visual Design System

The app uses a Safety-Focused Dark Mode theme (`src/styles/theme.ts`).

### 🎨 Color Palette
| Name | Hex Code | Usage |
| :--- | :--- | :--- |
| **Primary** | `#FF3B30` | Emergency actions, active states, branding (Emergency Red) |
| **Secondary** | `#007AFF` | General actions, information (Trust Blue) |
| **Background** | `#000000` | Main app background (Deep Black) |
| **Surface** | `#1C1C1E` | Cards, modals, list items |
| **Success** | `#34C759` | "Connected", "Safe", "Completed" (Green) |
| **Warning** | `#FF9500` | "Connecting", "Caution" (Orange) |
| **Text Primary** | `#FFFFFF` | Main headings and body text |
| **Text Secondary** | `#8E8E93` | Subtitles, captions |

### 🔤 Typography
*   **Font Family**: System Default (San Francisco on iOS, Roboto on Android)
*   **Why?**: Ensures native feel and maximum legibility.
*   **Sizes**:
    *   `xs`: 12 | `sm`: 14 | `base`: 16 | `lg`: 18 | `xl`: 20 | `2xl`: 24

---

## 3. Directory Structure

```text
src/
├── config/             # App configuration (Firebase, Env)
├── context/            # React Context (Auth, Global State)
├── navigation/         # Navigators (Stack, Tab)
├── screens/            # UI Screens
│   ├── auth/           # Login/Signup
│   ├── home/           # Dashboard
│   ├── ambulance/      # Ambulance List/Form
│   ├── emergency/      # SOS Alert
│   └── logs/           # Crash Logs
├── services/           # Logic (Bluetooth, Location, API)
├── styles/             # Global Theme (theme.ts)
├── types/              # TypeScript Interfaces
└── utils/              # Helpers (Permissions, Formatting)
```

---

## 4. Source Code Reference

### 🔹 App Entry Point (`src/App.tsx`)
Initializes global providers (Auth, Theme, Safety) and navigation.

```tsx
import React, { useEffect } from 'react';
import { StatusBar, LogBox } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider, useAuth } from './context/AuthContext';
import AppNavigator from './navigation/AppNavigator';
import { theme } from './styles/theme';
import { requestCriticalPermissions } from './utils/permissions';
import CrashDetectionService from './services/CrashDetectionService';

// Ignore specific warnings
LogBox.ignoreLogs(['Non-serializable values were found in the navigation state']);

const AppContent: React.FC = () => {
    const { isAuthenticated, isLoading } = useAuth();
    // ...App Initialization Logic...
    return <AppNavigator isAuthenticated={isAuthenticated} />;
};

const App: React.FC = () => {
    return (
        <GestureHandlerRootView style={{ flex: 1 }}>
            <SafeAreaProvider>
                <StatusBar barStyle="light-content" backgroundColor={theme.colors.background} />
                <AuthProvider>
                    <AppContent />
                </AuthProvider>
            </SafeAreaProvider>
        </GestureHandlerRootView>
    );
};
export default App;
```

### 🔹 Navigation Structure (`src/navigation/AppNavigator.tsx`)
Manages the Authentication stack vs. the Main App (Tabs).

```tsx
import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { theme } from '@styles/theme';

// Screen Imports...
const RootStack = createStackNavigator();
const MainTab = createBottomTabNavigator();

const MainNavigator = () => (
    <MainTab.Navigator
        screenOptions={({ route }) => ({
            tabBarIcon: ({ focused, color, size }) => {
                // ...Icon Logic...
                return <Icon name={iconName} size={size} color={color} />;
            },
            tabBarActiveTintColor: theme.colors.primary,
            tabBarStyle: {
                backgroundColor: theme.colors.backgroundSecondary,
                borderTopColor: theme.colors.border,
            },
        })}>
        <MainTab.Screen name="Home" component={HomeScreen} />
        <MainTab.Screen name="Ambulances" component={AmbulanceListScreen} />
        <MainTab.Screen name="Logs" component={CrashLogScreen} />
    </MainTab.Navigator>
);

const AppNavigator = ({ isAuthenticated }) => (
    <NavigationContainer>
        <RootStack.Navigator screenOptions={{ headerShown: false }}>
            {isAuthenticated ? (
                <RootStack.Screen name="Main" component={MainNavigator} />
            ) : (
                <RootStack.Screen name="Auth" component={AuthNavigator} />
            )}
        </RootStack.Navigator>
    </NavigationContainer>
);
export default AppNavigator;
```

### 🔹 Authentication State (`src/context/AuthContext.tsx`)
Handles User Login, Signup, and Session persistence.

```tsx
import React, { createContext, useContext, useState, useEffect } from 'react';
import AuthService from '@services/AuthService';

const AuthContext = createContext(undefined);

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);

    const initializeAuth = async () => {
        const currentUser = await AuthService.initializeAuthState();
        setUser(currentUser);
    };

    const signIn = async (email, password) => {
        const user = await AuthService.signIn(email, password);
        setUser(user);
    };

    return (
        <AuthContext.Provider value={{ user, isAuthenticated: !!user, signIn }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => useContext(AuthContext);
```

### 🔹 Design Theme Source (`src/styles/theme.ts`)
The complete central source of truth for the app's look and feel.

```typescript
export const colors = {
    primary: '#FF3B30',
    background: '#000000',
    surface: '#1C1C1E',
    textPrimary: '#FFFFFF',
    textSecondary: '#8E8E93',
    success: '#34C759',
    danger: '#FF3B30',
    // ... complete palette
};

export const theme = {
    colors,
    spacing: { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 },
    borderRadius: { sm: 4, md: 8, lg: 12, xl: 16, full: 9999 },
};
```

---

## 5. Build & Install Guide

### 🛠️ How to Build Standalone APK (Without Metro)
1.  **Open Android Studio**.
2.  Open Project: `helmet-safety-app/android`
3.  Go to **Build** → **Build Bundle(s) / APK(s)** → **Build APK(s)**.
4.  Locate APK at: `android/app/build/outputs/apk/debug/app-debug.apk`.

### 📱 How to Install on Phone
1.  Connect Phone to PC via USB.
2.  Copy `app-debug.apk` to phone storage.
3.  Open File Manager on phone → Tap `app-debug.apk` → Install.
