// Emergency Protocol Timing Constants (in milliseconds)
export const EMERGENCY_TIMINGS = {
    ALARM_DURATION: 10000, // 10 seconds
    LOCATION_NOTIFICATION_DURATION: 10000, // 10 seconds
    VOICE_CALL_INIT_DURATION: 10000, // 10 seconds
    FINAL_CANCEL_DURATION: 8000, // 8 seconds
    TOTAL_PROTOCOL_DURATION: 38000, // 38 seconds total
} as const;

// Crash Detection Thresholds
export const CRASH_DETECTION = {
    // G-force threshold for crash detection (in m/s²)
    IMPACT_THRESHOLD: 30, // ~3G
    // Minimum impact duration to be considered a crash (ms)
    MIN_IMPACT_DURATION: 100,
    // Gyroscope threshold for orientation change (degrees/second)
    ROTATION_THRESHOLD: 200,
    // Cooldown period between crash detections (ms)
    COOLDOWN_PERIOD: 60000, // 1 minute
} as const;

// Bluetooth Configuration
export const BLUETOOTH_CONFIG = {
    // Service UUID for helmet device (example - replace with actual)
    HELMET_SERVICE_UUID: '0000180A-0000-1000-8000-00805F9B34FB',
    // Characteristic UUID for crash sensor data
    CRASH_SENSOR_CHARACTERISTIC_UUID: '00002A29-0000-1000-8000-00805F9B34FB',
    // Connection timeout (ms)
    CONNECTION_TIMEOUT: 10000,
    // Auto-reconnect attempts
    MAX_RECONNECT_ATTEMPTS: 5,
    // Reconnect delay (ms)
    RECONNECT_DELAY: 3000,
} as const;

// Location Configuration
export const LOCATION_CONFIG = {
    // GPS accuracy threshold (meters)
    GPS_ACCURACY_THRESHOLD: 10,
    // Fallback accuracy threshold (meters)
    FALLBACK_ACCURACY_THRESHOLD: 50,
    // Location update interval (ms)
    UPDATE_INTERVAL: 5000,
    // Fastest location update interval (ms)
    FASTEST_INTERVAL: 2000,
    // Distance filter (meters)
    DISTANCE_FILTER: 10,
} as const;

// Default Emergency Numbers by Country
export const DEFAULT_EMERGENCY_NUMBERS = {
    IN: '112', // India
    US: '911', // United States
    GB: '999', // United Kingdom
    AU: '000', // Australia
    UNIVERSAL: '112', // Universal emergency number
} as const;

// Communication Configuration
export const COMMUNICATION_CONFIG = {
    // SMS retry attempts
    SMS_MAX_RETRIES: 3,
    // SMS retry delay (ms)
    SMS_RETRY_DELAY: 5000,
    // Voice call retry attempts
    CALL_MAX_RETRIES: 2,
    // Voice call retry delay (ms)
    CALL_RETRY_DELAY: 10000,
} as const;

// Queue Configuration
export const QUEUE_CONFIG = {
    // Maximum queue size
    MAX_QUEUE_SIZE: 50,
    // Queue dispatch interval when online (ms)
    DISPATCH_INTERVAL: 5000,
    // Network check interval (ms)
    NETWORK_CHECK_INTERVAL: 3000,
} as const;

// App Configuration
export const APP_CONFIG = {
    // Background location tracking
    ENABLE_BACKGROUND_LOCATION: true,
    // Developer mode (enables simulation features)
    DEVELOPER_MODE: __DEV__,
    // Log retention period (days)
    LOG_RETENTION_DAYS: 90,
} as const;

// Emergency Message Templates
export const MESSAGE_TEMPLATES = {
    SMS: (name: string, location: string) =>
        `🚨 EMERGENCY ALERT 🚨\n\n${name} has been in a motorcycle accident!\n\nLocation: ${location}\n\nPlease respond immediately. This is an automated message from Helmet Safety App.`,

    VOICE: (name: string) =>
        `Emergency alert. ${name} has been in a motorcycle accident. Location coordinates have been sent via SMS. Please respond immediately.`,

    LOCATION_SHARE: (name: string, lat: number, lng: number) =>
        `Emergency! ${name} needs help.\nLocation: https://maps.google.com/?q=${lat},${lng}`,
} as const;

// Ambulance Selection
export const AMBULANCE_CONFIG = {
    // Maximum search radius for ambulances (km)
    MAX_SEARCH_RADIUS: 50,
    // Preferred ambulance types (priority order)
    PREFERRED_TYPES: ['hospital', 'private', 'public'],
} as const;
