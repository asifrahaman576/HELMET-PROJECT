import firebase from '@react-native-firebase/app';
import '@react-native-firebase/auth';
import '@react-native-firebase/database';

// Firebase configuration
const firebaseConfig = {
    // Note: For React Native Firebase, most config is in google-services.json (Android)
    // and GoogleService-Info.plist (iOS). This is just for reference.
    databaseURL: 'https://helme-t15b45-default-rtdb.asia-southeast1.firebasedatabase.app',
};

// Initialize Firebase if not already initialized
if (!firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
}

// Get Firebase services
export const auth = firebase.auth();
export const database = firebase.database();

// Database references
export const getDatabaseRef = (path: string) => {
    return database.ref(path);
};

// Specific database paths
export const DB_PATHS = {
    USERS: 'users',
    AMBULANCES: 'ambulances',
    CRASH_LOGS: 'crashLogs',
    EMERGENCY_CONTACTS: 'emergencyContacts',
    HELMET_DEVICES: 'helmetDevices',
    QUEUE: 'queue',
} as const;

export default firebase;
