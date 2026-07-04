// User Types
export interface User {
    uid: string;
    email: string;
    displayName: string;
    phoneNumber?: string;
    emergencyContacts: EmergencyContact[];
    createdAt: string;
    updatedAt: string;
}

export interface EmergencyContact {
    id: string;
    name: string;
    phoneNumber: string;
    relationship: string;
    isPrimary: boolean;
}

// Helmet Device Types
export interface HelmetDevice {
    id: string;
    name: string;
    macAddress: string;
    firmwareVersion?: string;
    batteryLevel?: number;
    lastConnected?: string;
    isPaired: boolean;
}

export enum ConnectionStatus {
    DISCONNECTED = 'disconnected',
    CONNECTING = 'connecting',
    CONNECTED = 'connected',
    RECONNECTING = 'reconnecting',
}

// Sensor Data Types (ESP32 Hardware)
export interface SensorData {
    timestamp: number;

    // MPU-6050 Accelerometer & Gyroscope
    accelerometer: {
        x: number;
        y: number;
        z: number;
    };
    gyroscope: {
        x: number;
        y: number;
        z: number;
    };

    // HC-SR04 Ultrasonic Sensors (Blind Spot)
    blindSpot: {
        left: number; // Distance in cm
        right: number; // Distance in cm
    };

    // Hall Effect Sensor (Wear Detection)
    isWorn: boolean;

    // Voltage Sensor (Battery Monitoring)
    batteryVoltage: number; // Voltage in V
    batteryPercentage: number; // Calculated percentage
}

// Crash Detection Types
export interface CrashEvent {
    id: string;
    userId: string;
    timestamp: string;
    location: Location;
    sensorData: SensorData;
    impactSeverity: 'low' | 'medium' | 'high' | 'critical';
    protocolStatus: EmergencyProtocolStatus;
    wasCancelled: boolean;
    cancelledAt?: string;
    responseActions: ResponseAction[];
}

export interface Location {
    latitude: number;
    longitude: number;
    accuracy: number;
    altitude?: number;
    speed?: number;
    heading?: number;
    timestamp: number;
    source: 'gps' | 'network' | 'sensor_estimation';
}

export enum EmergencyProtocolStage {
    IDLE = 'idle',
    ALARM = 'alarm',
    LOCATION_NOTIFICATION = 'location_notification',
    VOICE_CALL_INIT = 'voice_call_init',
    FINAL_CANCEL = 'final_cancel',
    DISPATCHING = 'dispatching',
    COMPLETED = 'completed',
    CANCELLED = 'cancelled',
}

export interface EmergencyProtocolStatus {
    currentStage: EmergencyProtocolStage;
    startTime: string;
    elapsedTime: number;
    remainingTime: number;
}

export interface ResponseAction {
    type: 'sms' | 'voice_call' | 'location_share' | 'alarm';
    timestamp: string;
    status: 'pending' | 'success' | 'failed';
    recipient?: string;
    errorMessage?: string;
    retryCount: number;
}

// Ambulance Types
export interface Ambulance {
    id: string;
    name: string;
    phoneNumber: string;
    smsNumber?: string;
    type: 'hospital' | 'private' | 'public';
    location: {
        latitude: number;
        longitude: number;
        address: string;
    };
    serviceArea: {
        radius: number; // in kilometers
        coverage?: string; // description
    };
    is24x7: boolean;
    responseTime?: number; // estimated in minutes
    createdBy: 'user' | 'developer';
    createdAt: string;
    updatedAt: string;
    isActive: boolean;
}

// Queue Types
export interface QueuedCrashEvent {
    id: string;
    crashEvent: CrashEvent;
    queuedAt: string;
    attempts: number;
    lastAttemptAt?: string;
    status: 'pending' | 'processing' | 'failed' | 'completed';
    errorMessage?: string;
}

// Crash Log Types
export interface CrashLog extends CrashEvent {
    ambulanceContacted?: Ambulance;
    emergencyContactsNotified: string[];
    notes?: string;
}

// Permission Types
export enum PermissionType {
    LOCATION = 'location',
    LOCATION_ALWAYS = 'location_always',
    BLUETOOTH = 'bluetooth',
    BLUETOOTH_CONNECT = 'bluetooth_connect',
    BLUETOOTH_SCAN = 'bluetooth_scan',
    NOTIFICATIONS = 'notifications',
    PHONE = 'phone',
    SMS = 'sms',
    MICROPHONE = 'microphone',
}

export enum PermissionStatus {
    GRANTED = 'granted',
    DENIED = 'denied',
    BLOCKED = 'blocked',
    UNAVAILABLE = 'unavailable',
    LIMITED = 'limited',
}

// Navigation Types
export type RootStackParamList = {
    Auth: undefined;
    Main: undefined;
    EmergencyAlert: { crashEventId: string };
    AmbulanceForm: { ambulanceId?: string };
    CrashLogDetail: { crashLogId: string };
};

export type AuthStackParamList = {
    Login: undefined;
    Register: undefined;
    ForgotPassword: undefined;
};

export type MainTabParamList = {
    Home: undefined;
    Ambulances: undefined;
    Logs: undefined;
    Queue: undefined;
    Profile: undefined;
};

// Component Props Types
export interface ButtonProps {
    title: string;
    onPress: () => void;
    variant?: 'primary' | 'secondary' | 'danger' | 'outline';
    size?: 'small' | 'medium' | 'large';
    disabled?: boolean;
    loading?: boolean;
    icon?: string;
}

export interface InputProps {
    value: string;
    onChangeText: (text: string) => void;
    placeholder?: string;
    label?: string;
    error?: string;
    secureTextEntry?: boolean;
    keyboardType?: 'default' | 'email-address' | 'numeric' | 'phone-pad';
    autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
    disabled?: boolean;
}

// Bluetooth Communication Protocol (ESP32)
export interface BluetoothMessage {
    type: 'sensor_data' | 'crash_detected' | 'find_helmet' | 'config' | 'status';
    payload: any;
    timestamp: number;
}

export interface BluetoothCommand {
    command: 'start_monitoring' | 'stop_monitoring' | 'find_helmet' | 'update_config' | 'get_status';
    params?: any;
}
