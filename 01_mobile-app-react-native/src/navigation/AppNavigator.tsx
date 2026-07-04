import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { RootStackParamList, AuthStackParamList, MainTabParamList } from '@types/index';
import { theme } from '@styles/theme';

// Screens (to be created)
import LoginScreen from '@screens/auth/LoginScreen';
import HomeScreen from '@screens/home/HomeScreen';
import AmbulanceListScreen from '@screens/ambulance/AmbulanceListScreen';
import CrashLogScreen from '@screens/logs/CrashLogScreen';
import QueueManagementScreen from '@screens/queue/QueueManagementScreen';
import ProfileScreen from '@screens/profile/ProfileScreen';
import EmergencyAlertScreen from '@screens/emergency/EmergencyAlertScreen';
import AmbulanceFormScreen from '@screens/ambulance/AmbulanceFormScreen';

const RootStack = createStackNavigator<RootStackParamList>();
const AuthStack = createStackNavigator<AuthStackParamList>();
const MainTab = createBottomTabNavigator<MainTabParamList>();

const AuthNavigator = () => {
    return (
        <AuthStack.Navigator
            screenOptions={{
                headerShown: false,
                cardStyle: { backgroundColor: theme.colors.background },
            }}>
            <AuthStack.Screen name="Login" component={LoginScreen} />
        </AuthStack.Navigator>
    );
};

const MainNavigator = () => {
    return (
        <MainTab.Navigator
            screenOptions={({ route }) => ({
                tabBarIcon: ({ focused, color, size }) => {
                    let iconName: string;

                    switch (route.name) {
                        case 'Home':
                            iconName = focused ? 'shield-check' : 'shield-check-outline';
                            break;
                        case 'Ambulances':
                            iconName = focused ? 'ambulance' : 'ambulance';
                            break;
                        case 'Logs':
                            iconName = focused ? 'file-document' : 'file-document-outline';
                            break;
                        case 'Queue':
                            iconName = focused ? 'cloud-upload' : 'cloud-upload-outline';
                            break;
                        case 'Profile':
                            iconName = focused ? 'account' : 'account-outline';
                            break;
                        default:
                            iconName = 'help';
                    }

                    return <Icon name={iconName} size={size} color={color} />;
                },
                tabBarActiveTintColor: theme.colors.primary,
                tabBarInactiveTintColor: theme.colors.textSecondary,
                tabBarStyle: {
                    backgroundColor: theme.colors.backgroundSecondary,
                    borderTopColor: theme.colors.border,
                    height: theme.layout.tabBarHeight,
                    paddingBottom: 8,
                    paddingTop: 8,
                },
                headerStyle: {
                    backgroundColor: theme.colors.backgroundSecondary,
                    elevation: 0,
                    shadowOpacity: 0,
                    borderBottomWidth: 1,
                    borderBottomColor: theme.colors.border,
                },
                headerTintColor: theme.colors.textPrimary,
                headerTitleStyle: {
                    fontWeight: theme.typography.fontWeight.bold,
                    fontSize: theme.typography.fontSize.lg,
                },
            })}>
            <MainTab.Screen
                name="Home"
                component={HomeScreen}
                options={{ title: 'Helmet Safety' }}
            />
            <MainTab.Screen
                name="Ambulances"
                component={AmbulanceListScreen}
                options={{ title: 'Ambulances' }}
            />
            <MainTab.Screen
                name="Logs"
                component={CrashLogScreen}
                options={{ title: 'Crash Logs' }}
            />
            <MainTab.Screen
                name="Queue"
                component={QueueManagementScreen}
                options={{ title: 'Queue' }}
            />
            <MainTab.Screen
                name="Profile"
                component={ProfileScreen}
                options={{ title: 'Profile' }}
            />
        </MainTab.Navigator>
    );
};

const AppNavigator: React.FC<{ isAuthenticated: boolean }> = ({ isAuthenticated }) => {
    return (
        <NavigationContainer>
            <RootStack.Navigator
                screenOptions={{
                    headerShown: false,
                    cardStyle: { backgroundColor: theme.colors.background },
                }}>
                {isAuthenticated ? (
                    <>
                        <RootStack.Screen name="Main" component={MainNavigator} />
                        <RootStack.Screen
                            name="EmergencyAlert"
                            component={EmergencyAlertScreen}
                            options={{
                                presentation: 'modal',
                                gestureEnabled: false,
                            }}
                        />
                        <RootStack.Screen
                            name="AmbulanceForm"
                            component={AmbulanceFormScreen}
                            options={{
                                presentation: 'modal',
                                headerShown: true,
                                title: 'Add Ambulance',
                            }}
                        />
                    </>
                ) : (
                    <RootStack.Screen name="Auth" component={AuthNavigator} />
                )}
            </RootStack.Navigator>
        </NavigationContainer>
    );
};

export default AppNavigator;
