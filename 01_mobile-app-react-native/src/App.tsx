import React, { useEffect } from 'react';
import { StatusBar, LogBox } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider, useAuth } from './context/AuthContext';
import AppNavigator from './navigation/AppNavigator';
import { theme } from './styles/theme';
import { requestCriticalPermissions } from './utils/permissions';
import CrashDetectionService from './services/CrashDetectionService';
import EmergencyProtocolService from './services/EmergencyProtocolService';
import QueueService from './services/QueueService';
import LocationService from './services/LocationService';

// Ignore specific warnings
LogBox.ignoreLogs([
    'Non-serializable values were found in the navigation state',
]);

const AppContent: React.FC = () => {
    const { isAuthenticated, isLoading } = useAuth();

    useEffect(() => {
        initializeApp();
    }, [isAuthenticated]);

    const initializeApp = async () => {
        if (isAuthenticated) {
            // Request permissions
            const permissionsGranted = await requestCriticalPermissions();

            if (permissionsGranted) {
                // Start location tracking
                LocationService.startTracking();

                // Start crash detection monitoring
                CrashDetectionService.startMonitoring();

                // Set up crash detection listener
                CrashDetectionService.on('crash_detected', crashEvent => {
                    console.log('Crash detected, starting emergency protocol');
                    EmergencyProtocolService.startProtocol(crashEvent);
                });
            }
        }
    };

    if (isLoading) {
        // TODO: Add loading screen
        return null;
    }

    return <AppNavigator isAuthenticated={isAuthenticated} />;
};

const App: React.FC = () => {
    return (
        <GestureHandlerRootView style={{ flex: 1 }}>
            <SafeAreaProvider>
                <StatusBar
                    barStyle="light-content"
                    backgroundColor={theme.colors.background}
                />
                <AuthProvider>
                    <AppContent />
                </AuthProvider>
            </SafeAreaProvider>
        </GestureHandlerRootView>
    );
};

export default App;
