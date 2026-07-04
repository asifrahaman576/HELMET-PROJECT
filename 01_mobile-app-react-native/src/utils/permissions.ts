import { Platform } from 'react-native';
import {
    PERMISSIONS,
    request,
    check,
    requestMultiple,
    checkMultiple,
    openSettings,
    RESULTS,
} from 'react-native-permissions';
import { PermissionType, PermissionStatus } from '@types/index';

// Map our permission types to react-native-permissions
const getPermissionKey = (permissionType: PermissionType) => {
    if (Platform.OS === 'ios') {
        switch (permissionType) {
            case PermissionType.LOCATION:
                return PERMISSIONS.IOS.LOCATION_WHEN_IN_USE;
            case PermissionType.LOCATION_ALWAYS:
                return PERMISSIONS.IOS.LOCATION_ALWAYS;
            case PermissionType.BLUETOOTH:
                return PERMISSIONS.IOS.BLUETOOTH_PERIPHERAL;
            case PermissionType.NOTIFICATIONS:
                return PERMISSIONS.IOS.NOTIFICATIONS;
            case PermissionType.MICROPHONE:
                return PERMISSIONS.IOS.MICROPHONE;
            default:
                throw new Error(`Unsupported permission type: ${permissionType}`);
        }
    } else {
        switch (permissionType) {
            case PermissionType.LOCATION:
            case PermissionType.LOCATION_ALWAYS:
                return PERMISSIONS.ANDROID.ACCESS_FINE_LOCATION;
            case PermissionType.BLUETOOTH:
            case PermissionType.BLUETOOTH_CONNECT:
                return PERMISSIONS.ANDROID.BLUETOOTH_CONNECT;
            case PermissionType.BLUETOOTH_SCAN:
                return PERMISSIONS.ANDROID.BLUETOOTH_SCAN;
            case PermissionType.NOTIFICATIONS:
                return PERMISSIONS.ANDROID.POST_NOTIFICATIONS;
            case PermissionType.PHONE:
                return PERMISSIONS.ANDROID.CALL_PHONE;
            case PermissionType.SMS:
                return PERMISSIONS.ANDROID.SEND_SMS;
            case PermissionType.MICROPHONE:
                return PERMISSIONS.ANDROID.RECORD_AUDIO;
            default:
                throw new Error(`Unsupported permission type: ${permissionType}`);
        }
    }
};

// Convert react-native-permissions result to our status
const mapPermissionStatus = (result: string): PermissionStatus => {
    switch (result) {
        case RESULTS.GRANTED:
            return PermissionStatus.GRANTED;
        case RESULTS.DENIED:
            return PermissionStatus.DENIED;
        case RESULTS.BLOCKED:
            return PermissionStatus.BLOCKED;
        case RESULTS.UNAVAILABLE:
            return PermissionStatus.UNAVAILABLE;
        case RESULTS.LIMITED:
            return PermissionStatus.LIMITED;
        default:
            return PermissionStatus.UNAVAILABLE;
    }
};

/**
 * Check if a permission is granted
 */
export const checkPermission = async (
    permissionType: PermissionType,
): Promise<PermissionStatus> => {
    try {
        const permission = getPermissionKey(permissionType);
        const result = await check(permission);
        return mapPermissionStatus(result);
    } catch (error) {
        console.error('Error checking permission:', error);
        return PermissionStatus.UNAVAILABLE;
    }
};

/**
 * Request a permission
 */
export const requestPermission = async (
    permissionType: PermissionType,
): Promise<PermissionStatus> => {
    try {
        const permission = getPermissionKey(permissionType);
        const result = await request(permission);
        return mapPermissionStatus(result);
    } catch (error) {
        console.error('Error requesting permission:', error);
        return PermissionStatus.DENIED;
    }
};

/**
 * Request multiple permissions at once
 */
export const requestMultiplePermissions = async (
    permissionTypes: PermissionType[],
): Promise<Record<PermissionType, PermissionStatus>> => {
    try {
        const permissions = permissionTypes.map(getPermissionKey);
        const results = await requestMultiple(permissions);

        const statusMap: Record<PermissionType, PermissionStatus> = {} as any;
        permissionTypes.forEach((type, index) => {
            const permission = permissions[index];
            statusMap[type] = mapPermissionStatus(results[permission]);
        });

        return statusMap;
    } catch (error) {
        console.error('Error requesting multiple permissions:', error);
        const statusMap: Record<PermissionType, PermissionStatus> = {} as any;
        permissionTypes.forEach(type => {
            statusMap[type] = PermissionStatus.DENIED;
        });
        return statusMap;
    }
};

/**
 * Check multiple permissions at once
 */
export const checkMultiplePermissions = async (
    permissionTypes: PermissionType[],
): Promise<Record<PermissionType, PermissionStatus>> => {
    try {
        const permissions = permissionTypes.map(getPermissionKey);
        const results = await checkMultiple(permissions);

        const statusMap: Record<PermissionType, PermissionStatus> = {} as any;
        permissionTypes.forEach((type, index) => {
            const permission = permissions[index];
            statusMap[type] = mapPermissionStatus(results[permission]);
        });

        return statusMap;
    } catch (error) {
        console.error('Error checking multiple permissions:', error);
        const statusMap: Record<PermissionType, PermissionStatus> = {} as any;
        permissionTypes.forEach(type => {
            statusMap[type] = PermissionStatus.UNAVAILABLE;
        });
        return statusMap;
    }
};

/**
 * Open app settings to allow user to manually grant permissions
 */
export const openAppSettings = async (): Promise<void> => {
    try {
        await openSettings();
    } catch (error) {
        console.error('Error opening app settings:', error);
    }
};

/**
 * Request all critical permissions needed for the app to function
 */
export const requestCriticalPermissions = async (): Promise<boolean> => {
    const criticalPermissions: PermissionType[] = [
        PermissionType.LOCATION,
        PermissionType.LOCATION_ALWAYS,
        PermissionType.BLUETOOTH,
        PermissionType.NOTIFICATIONS,
    ];

    if (Platform.OS === 'android') {
        criticalPermissions.push(
            PermissionType.BLUETOOTH_CONNECT,
            PermissionType.BLUETOOTH_SCAN,
            PermissionType.PHONE,
            PermissionType.SMS,
        );
    }

    const results = await requestMultiplePermissions(criticalPermissions);

    // Check if all critical permissions are granted
    const allGranted = Object.values(results).every(
        status => status === PermissionStatus.GRANTED,
    );

    return allGranted;
};

/**
 * Check if all critical permissions are granted
 */
export const checkCriticalPermissions = async (): Promise<boolean> => {
    const criticalPermissions: PermissionType[] = [
        PermissionType.LOCATION,
        PermissionType.BLUETOOTH,
        PermissionType.NOTIFICATIONS,
    ];

    if (Platform.OS === 'android') {
        criticalPermissions.push(
            PermissionType.BLUETOOTH_CONNECT,
            PermissionType.PHONE,
            PermissionType.SMS,
        );
    }

    const results = await checkMultiplePermissions(criticalPermissions);

    const allGranted = Object.values(results).every(
        status => status === PermissionStatus.GRANTED,
    );

    return allGranted;
};
