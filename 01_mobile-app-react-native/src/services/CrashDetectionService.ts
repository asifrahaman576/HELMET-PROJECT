import { SensorData, CrashEvent } from '@types/index';
import { CRASH_DETECTION } from '@config/constants';
import { SimpleEventEmitter } from '@utils/SimpleEventEmitter';
import BluetoothService from './BluetoothService';
import LocationService from './LocationService';
import { database, getDatabaseRef, DB_PATHS } from '@config/firebase.config';
import AuthService from './AuthService';

/**
 * Crash Detection Service
 * Analyzes sensor data from ESP32 MPU-6050 to detect crashes
 */
class CrashDetectionService extends SimpleEventEmitter {
    private isMonitoring: boolean = false;
    private lastCrashTime: number = 0;
    private sensorDataBuffer: SensorData[] = [];
    private readonly BUFFER_SIZE = 10;

    constructor() {
        super();
        this.setupBluetoothListener();
    }

    /**
     * Start crash detection monitoring
     */
    startMonitoring(): void {
        if (this.isMonitoring) {
            return;
        }

        this.isMonitoring = true;
        console.log('Crash detection monitoring started');
        this.emit('monitoring_started');
    }

    /**
     * Stop crash detection monitoring
     */
    stopMonitoring(): void {
        this.isMonitoring = false;
        this.sensorDataBuffer = [];
        console.log('Crash detection monitoring stopped');
        this.emit('monitoring_stopped');
    }

    /**
     * Set up listener for Bluetooth sensor data
     */
    private setupBluetoothListener(): void {
        BluetoothService.on('sensor_data', (sensorData: SensorData) => {
            if (this.isMonitoring) {
                this.analyzeSensorData(sensorData);
            }
        });

        // Also listen for direct crash detection from ESP32
        BluetoothService.on('crash_detected', (data: any) => {
            console.log('Crash detected by ESP32:', data);
            this.handleCrashDetection(data.sensorData);
        });
    }

    /**
     * Analyze sensor data for crash detection
     */
    private analyzeSensorData(sensorData: SensorData): void {
        // Add to buffer
        this.sensorDataBuffer.push(sensorData);
        if (this.sensorDataBuffer.length > this.BUFFER_SIZE) {
            this.sensorDataBuffer.shift();
        }

        // Check cooldown period
        const now = Date.now();
        if (now - this.lastCrashTime < CRASH_DETECTION.COOLDOWN_PERIOD) {
            return;
        }

        // Calculate G-force magnitude from accelerometer
        const { x, y, z } = sensorData.accelerometer;
        const gForceMagnitude = Math.sqrt(x * x + y * y + z * z);

        // Calculate rotation magnitude from gyroscope
        const { x: gx, y: gy, z: gz } = sensorData.gyroscope;
        const rotationMagnitude = Math.sqrt(gx * gx + gy * gy + gz * gz);

        // Detect crash based on thresholds
        const isHighImpact = gForceMagnitude > CRASH_DETECTION.IMPACT_THRESHOLD;
        const isHighRotation = rotationMagnitude > CRASH_DETECTION.ROTATION_THRESHOLD;

        if (isHighImpact || isHighRotation) {
            console.log('Potential crash detected!', {
                gForceMagnitude,
                rotationMagnitude,
                threshold: CRASH_DETECTION.IMPACT_THRESHOLD,
            });

            // Verify with sustained impact
            if (this.verifySustainedImpact()) {
                this.handleCrashDetection(sensorData);
            }
        }
    }

    /**
     * Verify sustained impact to reduce false positives
     */
    private verifySustainedImpact(): boolean {
        if (this.sensorDataBuffer.length < 3) {
            return false;
        }

        // Check if multiple recent readings show high impact
        const recentHighImpacts = this.sensorDataBuffer.slice(-3).filter(data => {
            const { x, y, z } = data.accelerometer;
            const magnitude = Math.sqrt(x * x + y * y + z * z);
            return magnitude > CRASH_DETECTION.IMPACT_THRESHOLD * 0.7; // 70% threshold
        });

        return recentHighImpacts.length >= 2;
    }

    /**
     * Handle crash detection
     */
    private async handleCrashDetection(sensorData: SensorData): Promise<void> {
        this.lastCrashTime = Date.now();

        try {
            // Get current location
            const location = await LocationService.getCurrentLocation();

            // Calculate impact severity
            const severity = this.calculateImpactSeverity(sensorData);

            // Create crash event
            const crashEvent: CrashEvent = {
                id: database.ref().push().key!,
                userId: AuthService.getCurrentUser()?.uid || 'unknown',
                timestamp: new Date().toISOString(),
                location,
                sensorData,
                impactSeverity: severity,
                protocolStatus: {
                    currentStage: 'idle' as any,
                    startTime: new Date().toISOString(),
                    elapsedTime: 0,
                    remainingTime: 0,
                },
                wasCancelled: false,
                responseActions: [],
            };

            // Save crash event to database
            await this.saveCrashEvent(crashEvent);

            // Emit crash detected event
            this.emit('crash_detected', crashEvent);

            console.log('Crash event created:', crashEvent.id);
        } catch (error) {
            console.error('Handle crash detection error:', error);
        }
    }

    /**
     * Calculate impact severity based on sensor data
     */
    private calculateImpactSeverity(
        sensorData: SensorData,
    ): 'low' | 'medium' | 'high' | 'critical' {
        const { x, y, z } = sensorData.accelerometer;
        const gForceMagnitude = Math.sqrt(x * x + y * y + z * z);

        // Severity thresholds (in m/s²)
        if (gForceMagnitude > 60) {
            return 'critical'; // ~6G
        } else if (gForceMagnitude > 45) {
            return 'high'; // ~4.5G
        } else if (gForceMagnitude > 35) {
            return 'medium'; // ~3.5G
        } else {
            return 'low';
        }
    }

    /**
     * Save crash event to database
     */
    private async saveCrashEvent(crashEvent: CrashEvent): Promise<void> {
        try {
            await getDatabaseRef(`${DB_PATHS.CRASH_LOGS}/${crashEvent.id}`).set(
                crashEvent,
            );
        } catch (error) {
            console.error('Save crash event error:', error);
            throw error;
        }
    }

    /**
     * Simulate crash (for testing)
     */
    simulateCrash(): void {
        console.log('Simulating crash...');

        const mockSensorData: SensorData = {
            timestamp: Date.now(),
            accelerometer: {
                x: 50, // High impact
                y: 20,
                z: 30,
            },
            gyroscope: {
                x: 150,
                y: 100,
                z: 80,
            },
            blindSpot: {
                left: 100,
                right: 100,
            },
            isWorn: true,
            batteryVoltage: 3.7,
            batteryPercentage: 80,
        };

        this.handleCrashDetection(mockSensorData);
    }

    /**
     * Get monitoring status
     */
    isActive(): boolean {
        return this.isMonitoring;
    }
}

export default new CrashDetectionService();
