import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    ActivityIndicator,
    ScrollView,
    RefreshControl,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { theme } from '@styles/theme';
import { ConnectionStatus, HelmetDevice, SensorData } from '@types/index';
import BluetoothService from '@services/BluetoothService';
import CrashDetectionService from '@services/CrashDetectionService';

const HomeScreen: React.FC = () => {
    const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>(
        ConnectionStatus.DISCONNECTED,
    );
    const [pairedHelmet, setPairedHelmet] = useState<HelmetDevice | null>(null);
    const [sensorData, setSensorData] = useState<SensorData | null>(null);
    const [isScanning, setIsScanning] = useState(false);
    const [refreshing, setRefreshing] = useState(false);

    useEffect(() => {
        initializeHelmet();
        setupListeners();

        return () => {
            BluetoothService.removeAllListeners();
        };
    }, []);

    const initializeHelmet = () => {
        const helmet = BluetoothService.getPairedHelmet();
        setPairedHelmet(helmet);
        setConnectionStatus(BluetoothService.getConnectionStatus());
    };

    const setupListeners = () => {
        BluetoothService.on('status_changed', (status: ConnectionStatus) => {
            setConnectionStatus(status);
        });

        BluetoothService.on('device_paired', (helmet: HelmetDevice) => {
            setPairedHelmet(helmet);
        });

        BluetoothService.on('sensor_data', (data: SensorData) => {
            setSensorData(data);
        });
    };

    const handleConnect = async () => {
        if (pairedHelmet) {
            await BluetoothService.connectToHelmet();
        } else {
            // Scan for devices
            setIsScanning(true);
            // TODO: Show device list modal
            setIsScanning(false);
        }
    };

    const handleDisconnect = async () => {
        await BluetoothService.disconnect();
    };

    const handleFindHelmet = async () => {
        try {
            await BluetoothService.findMyHelmet();
        } catch (error) {
            console.error('Find helmet error:', error);
        }
    };

    const handleSimulateCrash = () => {
        CrashDetectionService.simulateCrash();
    };

    const onRefresh = async () => {
        setRefreshing(true);
        initializeHelmet();
        setRefreshing(false);
    };

    const getStatusColor = () => {
        switch (connectionStatus) {
            case ConnectionStatus.CONNECTED:
                return theme.colors.connected;
            case ConnectionStatus.CONNECTING:
            case ConnectionStatus.RECONNECTING:
                return theme.colors.connecting;
            default:
                return theme.colors.disconnected;
        }
    };

    const getStatusText = () => {
        switch (connectionStatus) {
            case ConnectionStatus.CONNECTED:
                return 'Connected';
            case ConnectionStatus.CONNECTING:
                return 'Connecting...';
            case ConnectionStatus.RECONNECTING:
                return 'Reconnecting...';
            default:
                return 'Disconnected';
        }
    };

    const getStatusIcon = () => {
        switch (connectionStatus) {
            case ConnectionStatus.CONNECTED:
                return 'bluetooth-connect';
            case ConnectionStatus.CONNECTING:
            case ConnectionStatus.RECONNECTING:
                return 'bluetooth-settings';
            default:
                return 'bluetooth-off';
        }
    };

    return (
        <ScrollView
            style={styles.container}
            refreshControl={
                <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
            }>
            {/* Helmet Status Card */}
            <View style={styles.statusCard}>
                <View style={styles.statusHeader}>
                    <Icon
                        name={getStatusIcon()}
                        size={48}
                        color={getStatusColor()}
                    />
                    <View style={styles.statusTextContainer}>
                        <Text style={styles.statusTitle}>Helmet Status</Text>
                        <Text style={[styles.statusText, { color: getStatusColor() }]}>
                            {getStatusText()}
                        </Text>
                    </View>
                </View>

                {pairedHelmet && (
                    <View style={styles.helmetInfo}>
                        <Text style={styles.helmetName}>{pairedHelmet.name}</Text>
                        {pairedHelmet.batteryLevel !== undefined && (
                            <View style={styles.batteryContainer}>
                                <Icon name="battery" size={20} color={theme.colors.textSecondary} />
                                <Text style={styles.batteryText}>
                                    {pairedHelmet.batteryLevel}%
                                </Text>
                            </View>
                        )}
                    </View>
                )}

                {/* Connection Button */}
                <TouchableOpacity
                    style={[
                        styles.button,
                        connectionStatus === ConnectionStatus.CONNECTED
                            ? styles.buttonDanger
                            : styles.buttonPrimary,
                    ]}
                    onPress={
                        connectionStatus === ConnectionStatus.CONNECTED
                            ? handleDisconnect
                            : handleConnect
                    }
                    disabled={
                        connectionStatus === ConnectionStatus.CONNECTING ||
                        connectionStatus === ConnectionStatus.RECONNECTING ||
                        isScanning
                    }>
                    {isScanning ? (
                        <ActivityIndicator color={theme.colors.textPrimary} />
                    ) : (
                        <Text style={styles.buttonText}>
                            {connectionStatus === ConnectionStatus.CONNECTED
                                ? 'Disconnect'
                                : pairedHelmet
                                    ? 'Connect'
                                    : 'Pair Helmet'}
                        </Text>
                    )}
                </TouchableOpacity>
            </View>

            {/* Sensor Data Card */}
            {sensorData && connectionStatus === ConnectionStatus.CONNECTED && (
                <View style={styles.sensorCard}>
                    <Text style={styles.sectionTitle}>Sensor Data</Text>

                    <View style={styles.sensorRow}>
                        <View style={styles.sensorItem}>
                            <Icon name="speedometer" size={24} color={theme.colors.info} />
                            <Text style={styles.sensorLabel}>Accelerometer</Text>
                            <Text style={styles.sensorValue}>
                                {Math.sqrt(
                                    sensorData.accelerometer.x ** 2 +
                                    sensorData.accelerometer.y ** 2 +
                                    sensorData.accelerometer.z ** 2,
                                ).toFixed(2)}{' '}
                                m/s²
                            </Text>
                        </View>

                        <View style={styles.sensorItem}>
                            <Icon name="rotate-3d-variant" size={24} color={theme.colors.warning} />
                            <Text style={styles.sensorLabel}>Gyroscope</Text>
                            <Text style={styles.sensorValue}>
                                {Math.sqrt(
                                    sensorData.gyroscope.x ** 2 +
                                    sensorData.gyroscope.y ** 2 +
                                    sensorData.gyroscope.z ** 2,
                                ).toFixed(2)}{' '}
                                °/s
                            </Text>
                        </View>
                    </View>

                    <View style={styles.sensorRow}>
                        <View style={styles.sensorItem}>
                            <Icon name="eye" size={24} color={theme.colors.success} />
                            <Text style={styles.sensorLabel}>Blind Spot</Text>
                            <Text style={styles.sensorValue}>
                                L: {sensorData.blindSpot.left}cm | R: {sensorData.blindSpot.right}cm
                            </Text>
                        </View>

                        <View style={styles.sensorItem}>
                            <Icon
                                name={sensorData.isWorn ? 'account-check' : 'account-off'}
                                size={24}
                                color={sensorData.isWorn ? theme.colors.success : theme.colors.danger}
                            />
                            <Text style={styles.sensorLabel}>Worn Status</Text>
                            <Text style={styles.sensorValue}>
                                {sensorData.isWorn ? 'Worn' : 'Not Worn'}
                            </Text>
                        </View>
                    </View>
                </View>
            )}

            {/* Quick Actions */}
            <View style={styles.actionsCard}>
                <Text style={styles.sectionTitle}>Quick Actions</Text>

                <TouchableOpacity
                    style={[styles.button, styles.buttonSecondary]}
                    onPress={handleFindHelmet}
                    disabled={connectionStatus !== ConnectionStatus.CONNECTED}>
                    <Icon name="bell-ring" size={20} color={theme.colors.textPrimary} />
                    <Text style={[styles.buttonText, { marginLeft: 8 }]}>Find My Helmet</Text>
                </TouchableOpacity>

                {__DEV__ && (
                    <TouchableOpacity
                        style={[styles.button, styles.buttonWarning]}
                        onPress={handleSimulateCrash}>
                        <Icon name="alert" size={20} color={theme.colors.textPrimary} />
                        <Text style={[styles.buttonText, { marginLeft: 8 }]}>
                            Simulate Crash (Dev)
                        </Text>
                    </TouchableOpacity>
                )}
            </View>

            {/* Safety Info */}
            <View style={styles.infoCard}>
                <Icon name="shield-check" size={32} color={theme.colors.primary} />
                <Text style={styles.infoTitle}>You're Protected</Text>
                <Text style={styles.infoText}>
                    Crash detection is active. In case of an accident, emergency services will
                    be contacted automatically.
                </Text>
            </View>
        </ScrollView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: theme.colors.background,
        padding: theme.spacing.md,
    },
    statusCard: {
        backgroundColor: theme.colors.surface,
        borderRadius: theme.borderRadius.xl,
        padding: theme.spacing.lg,
        marginBottom: theme.spacing.md,
        ...theme.shadows.md,
    },
    statusHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: theme.spacing.md,
    },
    statusTextContainer: {
        marginLeft: theme.spacing.md,
        flex: 1,
    },
    statusTitle: {
        fontSize: theme.typography.fontSize.sm,
        color: theme.colors.textSecondary,
        marginBottom: 4,
    },
    statusText: {
        fontSize: theme.typography.fontSize.xl,
        fontWeight: theme.typography.fontWeight.bold,
    },
    helmetInfo: {
        marginBottom: theme.spacing.md,
    },
    helmetName: {
        fontSize: theme.typography.fontSize.lg,
        color: theme.colors.textPrimary,
        fontWeight: theme.typography.fontWeight.semiBold,
        marginBottom: theme.spacing.sm,
    },
    batteryContainer: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    batteryText: {
        fontSize: theme.typography.fontSize.base,
        color: theme.colors.textSecondary,
        marginLeft: theme.spacing.xs,
    },
    button: {
        height: theme.layout.buttonHeight,
        borderRadius: theme.borderRadius.lg,
        justifyContent: 'center',
        alignItems: 'center',
        flexDirection: 'row',
        marginTop: theme.spacing.sm,
    },
    buttonPrimary: {
        backgroundColor: theme.colors.primary,
    },
    buttonSecondary: {
        backgroundColor: theme.colors.secondary,
    },
    buttonDanger: {
        backgroundColor: theme.colors.danger,
    },
    buttonWarning: {
        backgroundColor: theme.colors.warning,
    },
    buttonText: {
        color: theme.colors.textPrimary,
        fontSize: theme.typography.fontSize.base,
        fontWeight: theme.typography.fontWeight.semiBold,
    },
    sensorCard: {
        backgroundColor: theme.colors.surface,
        borderRadius: theme.borderRadius.xl,
        padding: theme.spacing.lg,
        marginBottom: theme.spacing.md,
        ...theme.shadows.md,
    },
    sectionTitle: {
        fontSize: theme.typography.fontSize.lg,
        fontWeight: theme.typography.fontWeight.bold,
        color: theme.colors.textPrimary,
        marginBottom: theme.spacing.md,
    },
    sensorRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: theme.spacing.md,
    },
    sensorItem: {
        flex: 1,
        alignItems: 'center',
        padding: theme.spacing.sm,
    },
    sensorLabel: {
        fontSize: theme.typography.fontSize.xs,
        color: theme.colors.textSecondary,
        marginTop: theme.spacing.xs,
    },
    sensorValue: {
        fontSize: theme.typography.fontSize.sm,
        color: theme.colors.textPrimary,
        fontWeight: theme.typography.fontWeight.semiBold,
        marginTop: 4,
    },
    actionsCard: {
        backgroundColor: theme.colors.surface,
        borderRadius: theme.borderRadius.xl,
        padding: theme.spacing.lg,
        marginBottom: theme.spacing.md,
        ...theme.shadows.md,
    },
    infoCard: {
        backgroundColor: theme.colors.surfaceElevated,
        borderRadius: theme.borderRadius.xl,
        padding: theme.spacing.lg,
        alignItems: 'center',
        marginBottom: theme.spacing.xl,
    },
    infoTitle: {
        fontSize: theme.typography.fontSize.xl,
        fontWeight: theme.typography.fontWeight.bold,
        color: theme.colors.textPrimary,
        marginTop: theme.spacing.sm,
        marginBottom: theme.spacing.xs,
    },
    infoText: {
        fontSize: theme.typography.fontSize.base,
        color: theme.colors.textSecondary,
        textAlign: 'center',
        lineHeight: 22,
    },
});

export default HomeScreen;
