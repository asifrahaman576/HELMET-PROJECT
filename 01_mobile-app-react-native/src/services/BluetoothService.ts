import { BleManager, Device, Characteristic } from 'react-native-ble-plx';
import {
    HelmetDevice,
    ConnectionStatus,
    SensorData,
    BluetoothMessage,
    BluetoothCommand,
} from '@types/index';
import { BLUETOOTH_CONFIG } from '@config/constants';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SimpleEventEmitter } from '@utils/SimpleEventEmitter';

const STORAGE_KEY = '@paired_helmet';

/**
 * Bluetooth Service for ESP32 Helmet Communication
 * Handles Bluetooth Classic communication with ESP32 helmet device
 */
class BluetoothService extends SimpleEventEmitter {
    private bleManager: BleManager;
    private connectedDevice: Device | null = null;
    private pairedHelmet: HelmetDevice | null = null;
    private connectionStatus: ConnectionStatus = ConnectionStatus.DISCONNECTED;
    private reconnectAttempts: number = 0;
    private reconnectTimer: NodeJS.Timeout | null = null;
    private sensorDataCharacteristic: Characteristic | null = null;

    constructor() {
        super();
        this.bleManager = new BleManager();
        this.initialize();
    }

    /**
     * Initialize Bluetooth service
     */
    private async initialize(): Promise<void> {
        try {
            // Load paired helmet from storage
            const stored = await AsyncStorage.getItem(STORAGE_KEY);
            if (stored) {
                this.pairedHelmet = JSON.parse(stored);
            }

            // Set up BLE state listener
            this.bleManager.onStateChange(state => {
                console.log('Bluetooth state:', state);
                if (state === 'PoweredOn') {
                    this.emit('bluetooth_ready');
                    // Auto-connect to paired helmet if exists
                    if (this.pairedHelmet) {
                        this.connectToHelmet();
                    }
                }
            }, true);
        } catch (error) {
            console.error('Bluetooth initialization error:', error);
        }
    }

    /**
     * Scan for available helmet devices
     */
    async scanForDevices(
        onDeviceFound: (device: Device) => void,
        durationMs: number = 10000,
    ): Promise<void> {
        try {
            this.updateConnectionStatus(ConnectionStatus.CONNECTING);

            this.bleManager.startDeviceScan(
                null,
                null,
                (error, device) => {
                    if (error) {
                        console.error('Scan error:', error);
                        return;
                    }

                    if (device && device.name && device.name.includes('Helmet')) {
                        onDeviceFound(device);
                    }
                },
            );

            // Stop scanning after duration
            setTimeout(() => {
                this.bleManager.stopDeviceScan();
            }, durationMs);
        } catch (error) {
            console.error('Scan for devices error:', error);
            this.updateConnectionStatus(ConnectionStatus.DISCONNECTED);
        }
    }

    /**
     * Pair with a helmet device
     */
    async pairDevice(device: Device): Promise<HelmetDevice> {
        try {
            this.updateConnectionStatus(ConnectionStatus.CONNECTING);

            // Connect to device
            const connected = await device.connect();
            await connected.discoverAllServicesAndCharacteristics();

            // Create helmet device object
            const helmet: HelmetDevice = {
                id: device.id,
                name: device.name || 'Unknown Helmet',
                macAddress: device.id,
                isPaired: true,
                lastConnected: new Date().toISOString(),
            };

            // Save paired helmet
            this.pairedHelmet = helmet;
            await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(helmet));

            this.connectedDevice = connected;
            this.updateConnectionStatus(ConnectionStatus.CONNECTED);

            // Set up sensor data monitoring
            await this.setupSensorMonitoring();

            this.emit('device_paired', helmet);
            return helmet;
        } catch (error) {
            console.error('Pair device error:', error);
            this.updateConnectionStatus(ConnectionStatus.DISCONNECTED);
            throw new Error('Failed to pair with helmet');
        }
    }

    /**
     * Connect to previously paired helmet
     */
    async connectToHelmet(): Promise<void> {
        if (!this.pairedHelmet) {
            throw new Error('No paired helmet found');
        }

        try {
            this.updateConnectionStatus(ConnectionStatus.CONNECTING);

            const device = await this.bleManager.connectToDevice(
                this.pairedHelmet.id,
                { timeout: BLUETOOTH_CONFIG.CONNECTION_TIMEOUT },
            );

            await device.discoverAllServicesAndCharacteristics();

            this.connectedDevice = device;
            this.reconnectAttempts = 0;
            this.updateConnectionStatus(ConnectionStatus.CONNECTED);

            // Update last connected time
            if (this.pairedHelmet) {
                this.pairedHelmet.lastConnected = new Date().toISOString();
                await AsyncStorage.setItem(
                    STORAGE_KEY,
                    JSON.stringify(this.pairedHelmet),
                );
            }

            // Set up sensor data monitoring
            await this.setupSensorMonitoring();

            // Monitor disconnection
            device.onDisconnected(() => {
                this.handleDisconnection();
            });

            this.emit('connected', this.pairedHelmet);
        } catch (error) {
            console.error('Connect to helmet error:', error);
            this.handleConnectionFailure();
        }
    }

    /**
     * Disconnect from helmet
     */
    async disconnect(): Promise<void> {
        try {
            if (this.reconnectTimer) {
                clearTimeout(this.reconnectTimer);
                this.reconnectTimer = null;
            }

            if (this.connectedDevice) {
                await this.connectedDevice.cancelConnection();
                this.connectedDevice = null;
            }

            this.updateConnectionStatus(ConnectionStatus.DISCONNECTED);
            this.emit('disconnected');
        } catch (error) {
            console.error('Disconnect error:', error);
        }
    }

    /**
     * Unpair helmet device
     */
    async unpairDevice(): Promise<void> {
        try {
            await this.disconnect();
            await AsyncStorage.removeItem(STORAGE_KEY);
            this.pairedHelmet = null;
            this.emit('device_unpaired');
        } catch (error) {
            console.error('Unpair device error:', error);
            throw new Error('Failed to unpair helmet');
        }
    }

    /**
     * Send command to helmet (e.g., "Find My Helmet")
     */
    async sendCommand(command: BluetoothCommand): Promise<void> {
        if (!this.connectedDevice) {
            throw new Error('No device connected');
        }

        try {
            const message: BluetoothMessage = {
                type: 'config',
                payload: command,
                timestamp: Date.now(),
            };

            const data = JSON.stringify(message);
            const base64Data = Buffer.from(data).toString('base64');

            // Write to characteristic (adjust UUID based on ESP32 implementation)
            await this.connectedDevice.writeCharacteristicWithResponseForService(
                BLUETOOTH_CONFIG.HELMET_SERVICE_UUID,
                BLUETOOTH_CONFIG.CRASH_SENSOR_CHARACTERISTIC_UUID,
                base64Data,
            );

            this.emit('command_sent', command);
        } catch (error) {
            console.error('Send command error:', error);
            throw new Error('Failed to send command to helmet');
        }
    }

    /**
     * Trigger "Find My Helmet" buzzer
     */
    async findMyHelmet(): Promise<void> {
        const command: BluetoothCommand = {
            command: 'find_helmet',
        };
        await this.sendCommand(command);
    }

    /**
     * Get current connection status
     */
    getConnectionStatus(): ConnectionStatus {
        return this.connectionStatus;
    }

    /**
     * Get paired helmet
     */
    getPairedHelmet(): HelmetDevice | null {
        return this.pairedHelmet;
    }

    /**
     * Check if helmet is connected
     */
    isConnected(): boolean {
        return this.connectionStatus === ConnectionStatus.CONNECTED;
    }

    /**
     * Set up sensor data monitoring
     */
    private async setupSensorMonitoring(): Promise<void> {
        if (!this.connectedDevice) return;

        try {
            // Monitor sensor data characteristic
            this.connectedDevice.monitorCharacteristicForService(
                BLUETOOTH_CONFIG.HELMET_SERVICE_UUID,
                BLUETOOTH_CONFIG.CRASH_SENSOR_CHARACTERISTIC_UUID,
                (error, characteristic) => {
                    if (error) {
                        console.error('Monitor characteristic error:', error);
                        return;
                    }

                    if (characteristic?.value) {
                        this.handleSensorData(characteristic.value);
                    }
                },
            );
        } catch (error) {
            console.error('Setup sensor monitoring error:', error);
        }
    }

    /**
     * Handle incoming sensor data from ESP32
     */
    private handleSensorData(base64Data: string): void {
        try {
            const data = Buffer.from(base64Data, 'base64').toString('utf-8');
            const message: BluetoothMessage = JSON.parse(data);

            if (message.type === 'sensor_data') {
                const sensorData: SensorData = message.payload;
                this.emit('sensor_data', sensorData);

                // Update battery level if available
                if (this.pairedHelmet && sensorData.batteryPercentage !== undefined) {
                    this.pairedHelmet.batteryLevel = sensorData.batteryPercentage;
                }
            } else if (message.type === 'crash_detected') {
                this.emit('crash_detected', message.payload);
            }
        } catch (error) {
            console.error('Handle sensor data error:', error);
        }
    }

    /**
     * Handle disconnection
     */
    private handleDisconnection(): void {
        console.log('Helmet disconnected');
        this.connectedDevice = null;
        this.updateConnectionStatus(ConnectionStatus.DISCONNECTED);
        this.emit('disconnected');

        // Attempt auto-reconnect
        this.attemptReconnect();
    }

    /**
     * Handle connection failure
     */
    private handleConnectionFailure(): void {
        this.updateConnectionStatus(ConnectionStatus.DISCONNECTED);
        this.attemptReconnect();
    }

    /**
     * Attempt to reconnect
     */
    private attemptReconnect(): void {
        if (
            this.reconnectAttempts >= BLUETOOTH_CONFIG.MAX_RECONNECT_ATTEMPTS ||
            !this.pairedHelmet
        ) {
            console.log('Max reconnect attempts reached');
            return;
        }

        this.reconnectAttempts++;
        this.updateConnectionStatus(ConnectionStatus.RECONNECTING);

        this.reconnectTimer = setTimeout(() => {
            console.log(`Reconnect attempt ${this.reconnectAttempts}`);
            this.connectToHelmet().catch(err => {
                console.error('Reconnect failed:', err);
            });
        }, BLUETOOTH_CONFIG.RECONNECT_DELAY);
    }

    /**
     * Update connection status and emit event
     */
    private updateConnectionStatus(status: ConnectionStatus): void {
        this.connectionStatus = status;
        this.emit('status_changed', status);
    }

    /**
     * Clean up resources
     */
    async destroy(): Promise<void> {
        await this.disconnect();
        this.removeAllListeners();
    }
}

export default new BluetoothService();
