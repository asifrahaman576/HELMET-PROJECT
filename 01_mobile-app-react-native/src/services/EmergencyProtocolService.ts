import {
    CrashEvent,
    EmergencyProtocolStage,
    ResponseAction,
    Ambulance,
} from '@types/index';
import { EMERGENCY_TIMINGS } from '@config/constants';

import { SimpleEventEmitter } from '@utils/SimpleEventEmitter';
import Sound from 'react-native-sound';
import { Vibration, AppState, Platform } from 'react-native';
import LocationService from './LocationService';
import CommunicationService from './CommunicationService';
import AmbulanceService from './AmbulanceService';
import AuthService from './AuthService';
import { getDatabaseRef, DB_PATHS } from '@config/firebase.config';
import BackgroundActions from 'react-native-background-actions';

/**
 * Emergency Protocol Service
 * Orchestrates the multi-stage emergency response protocol
 * Stage 1 (0-10s): Alarm
 * Stage 2 (10-20s): Location notification
 * Stage 3 (20-30s): Voice call initialization
 * Stage 4 (30-38s): Final cancellation window
 * Stage 5 (38s+): Ambulance dispatch
 */
class EmergencyProtocolService extends SimpleEventEmitter {
    private currentCrashEvent: CrashEvent | null = null;
    private currentStage: EmergencyProtocolStage = EmergencyProtocolStage.IDLE;
    private startTime: number = 0;
    private stageTimer: NodeJS.Timeout | null = null;
    private alarmSound: Sound | null = null;
    private isProtocolActive: boolean = false;

    constructor() {
        super();
        this.initializeAlarmSound();
    }

    /**
     * Initialize alarm sound
     */
    private initializeAlarmSound(): void {
        Sound.setCategory('Playback');
        // Note: Add alarm.mp3 to assets
        this.alarmSound = new Sound('alarm.mp3', Sound.MAIN_BUNDLE, error => {
            if (error) {
                console.error('Failed to load alarm sound:', error);
            }
        });
    }

    /**
     * Start emergency protocol
     */
    async startProtocol(crashEvent: CrashEvent): Promise<void> {
        if (this.isProtocolActive) {
            console.warn('Protocol already active');
            return;
        }

        this.isProtocolActive = true;
        this.currentCrashEvent = crashEvent;
        this.startTime = Date.now();

        console.log('🚨 EMERGENCY PROTOCOL STARTED 🚨');

        // Start background task to ensure protocol runs even when app is backgrounded
        await this.startBackgroundTask();

        // Start Stage 1: Alarm
        await this.startStage1Alarm();
    }

    /**
     * Cancel emergency protocol
     */
    async cancelProtocol(): Promise<void> {
        if (!this.isProtocolActive || !this.currentCrashEvent) {
            return;
        }

        console.log('Emergency protocol cancelled by user');

        // Stop all timers and sounds
        this.stopAlarm();
        if (this.stageTimer) {
            clearTimeout(this.stageTimer);
            this.stageTimer = null;
        }

        // Update crash event
        this.currentCrashEvent.wasCancelled = true;
        this.currentCrashEvent.cancelledAt = new Date().toISOString();
        this.currentCrashEvent.protocolStatus.currentStage =
            EmergencyProtocolStage.CANCELLED;

        await this.updateCrashEvent();

        // Stop background task
        await BackgroundActions.stop();

        // Reset state
        this.currentStage = EmergencyProtocolStage.IDLE;
        this.isProtocolActive = false;

        this.emit('protocol_cancelled', this.currentCrashEvent);
        this.currentCrashEvent = null;
    }

    /**
     * Stage 1: 10-second alarm (0-10s)
     */
    private async startStage1Alarm(): Promise<void> {
        this.currentStage = EmergencyProtocolStage.ALARM;
        this.updateProtocolStatus();

        console.log('Stage 1: ALARM (10 seconds)');

        // Play loud alarm
        this.playAlarm();

        // Vibrate continuously
        Vibration.vibrate([0, 1000, 500], true); // Repeat pattern

        this.emit('stage_changed', EmergencyProtocolStage.ALARM);

        // Schedule next stage
        this.stageTimer = setTimeout(() => {
            this.startStage2LocationNotification();
        }, EMERGENCY_TIMINGS.ALARM_DURATION);
    }

    /**
     * Stage 2: Location sharing notification (10-20s)
     */
    private async startStage2LocationNotification(): Promise<void> {
        this.stopAlarm();
        Vibration.cancel();

        this.currentStage = EmergencyProtocolStage.LOCATION_NOTIFICATION;
        this.updateProtocolStatus();

        console.log('Stage 2: LOCATION NOTIFICATION (10 seconds)');

        // Get current location
        const location = await LocationService.getCurrentLocation();

        // Notify emergency contacts
        const user = AuthService.getCurrentUser();
        if (user && user.emergencyContacts.length > 0) {
            await CommunicationService.notifyEmergencyContacts(
                user.emergencyContacts,
                user.displayName,
                location,
            );

            this.addResponseAction({
                type: 'location_share',
                timestamp: new Date().toISOString(),
                status: 'success',
                retryCount: 0,
            });
        }

        this.emit('stage_changed', EmergencyProtocolStage.LOCATION_NOTIFICATION);

        // Schedule next stage
        this.stageTimer = setTimeout(() => {
            this.startStage3VoiceCall();
        }, EMERGENCY_TIMINGS.LOCATION_NOTIFICATION_DURATION);
    }

    /**
     * Stage 3: Voice call initialization (20-30s)
     */
    private async startStage3VoiceCall(): Promise<void> {
        this.currentStage = EmergencyProtocolStage.VOICE_CALL_INIT;
        this.updateProtocolStatus();

        console.log('Stage 3: VOICE CALL INIT (10 seconds)');

        // Note: Automated voice calls require additional setup
        // This is a placeholder for the voice call logic
        this.emit('stage_changed', EmergencyProtocolStage.VOICE_CALL_INIT);

        // Schedule next stage
        this.stageTimer = setTimeout(() => {
            this.startStage4FinalCancel();
        }, EMERGENCY_TIMINGS.VOICE_CALL_INIT_DURATION);
    }

    /**
     * Stage 4: Final cancellation window (30-38s)
     */
    private async startStage4FinalCancel(): Promise<void> {
        this.currentStage = EmergencyProtocolStage.FINAL_CANCEL;
        this.updateProtocolStatus();

        console.log('Stage 4: FINAL CANCEL WINDOW (8 seconds)');

        // Play warning sound
        Vibration.vibrate([0, 500, 200, 500], true);

        this.emit('stage_changed', EmergencyProtocolStage.FINAL_CANCEL);

        // Schedule final stage
        this.stageTimer = setTimeout(() => {
            this.startStage5Dispatch();
        }, EMERGENCY_TIMINGS.FINAL_CANCEL_DURATION);
    }

    /**
     * Stage 5: Dispatch ambulance (38s+)
     */
    private async startStage5Dispatch(): Promise<void> {
        Vibration.cancel();

        this.currentStage = EmergencyProtocolStage.DISPATCHING;
        this.updateProtocolStatus();

        console.log('Stage 5: DISPATCHING AMBULANCE');

        try {
            // Get current location
            const location = await LocationService.getCurrentLocation();

            // Find nearest ambulance
            const ambulance = await AmbulanceService.findNearestAmbulance(location);

            const user = AuthService.getCurrentUser();
            const userName = user?.displayName || 'Unknown';

            if (ambulance) {
                console.log('Nearest ambulance found:', ambulance.name);

                // Send SMS to ambulance
                const smsSent = await CommunicationService.sendEmergencySMS(
                    ambulance,
                    userName,
                    location,
                );

                this.addResponseAction({
                    type: 'sms',
                    timestamp: new Date().toISOString(),
                    status: smsSent ? 'success' : 'failed',
                    recipient: ambulance.phoneNumber,
                    retryCount: 0,
                });

                // Make emergency call
                const callMade = await CommunicationService.makeEmergencyCall(ambulance);

                this.addResponseAction({
                    type: 'voice_call',
                    timestamp: new Date().toISOString(),
                    status: callMade ? 'success' : 'failed',
                    recipient: ambulance.phoneNumber,
                    retryCount: 0,
                });
            } else {
                console.log('No ambulance found, using default emergency number');

                // Fall back to default emergency number
                const emergencyNumber = AmbulanceService.getDefaultEmergencyNumber('IN');
                await CommunicationService.makeCall(emergencyNumber);

                this.addResponseAction({
                    type: 'voice_call',
                    timestamp: new Date().toISOString(),
                    status: 'success',
                    recipient: emergencyNumber,
                    retryCount: 0,
                });
            }

            this.currentStage = EmergencyProtocolStage.COMPLETED;
            this.updateProtocolStatus();

            this.emit('stage_changed', EmergencyProtocolStage.COMPLETED);
            this.emit('protocol_completed', this.currentCrashEvent);

            // Stop background task
            await BackgroundActions.stop();

            this.isProtocolActive = false;
        } catch (error) {
            console.error('Dispatch error:', error);
            this.emit('protocol_error', error);
        }
    }

    /**
     * Play alarm sound
     */
    private playAlarm(): void {
        if (this.alarmSound) {
            this.alarmSound.setVolume(1.0);
            this.alarmSound.setNumberOfLoops(-1); // Loop indefinitely
            this.alarmSound.play();
        }
    }

    /**
     * Stop alarm sound
     */
    private stopAlarm(): void {
        if (this.alarmSound) {
            this.alarmSound.stop();
        }
    }

    /**
     * Update protocol status in crash event
     */
    private updateProtocolStatus(): void {
        if (!this.currentCrashEvent) return;

        const elapsed = Date.now() - this.startTime;
        const remaining = EMERGENCY_TIMINGS.TOTAL_PROTOCOL_DURATION - elapsed;

        this.currentCrashEvent.protocolStatus = {
            currentStage: this.currentStage,
            startTime: new Date(this.startTime).toISOString(),
            elapsedTime: elapsed,
            remainingTime: Math.max(0, remaining),
        };

        this.emit('status_updated', this.currentCrashEvent.protocolStatus);
    }

    /**
     * Add response action to crash event
     */
    private addResponseAction(action: ResponseAction): void {
        if (!this.currentCrashEvent) return;

        this.currentCrashEvent.responseActions.push(action);
        this.updateCrashEvent();
    }

    /**
     * Update crash event in database
     */
    private async updateCrashEvent(): Promise<void> {
        if (!this.currentCrashEvent) return;

        try {
            await getDatabaseRef(
                `${DB_PATHS.CRASH_LOGS}/${this.currentCrashEvent.id}`,
            ).update(this.currentCrashEvent);
        } catch (error) {
            console.error('Update crash event error:', error);
        }
    }

    /**
     * Start background task to keep protocol running
     */
    private async startBackgroundTask(): Promise<void> {
        const taskOptions = {
            taskName: 'Emergency Protocol',
            taskTitle: '🚨 Emergency Protocol Active',
            taskDesc: 'Helmet crash detected. Emergency services will be contacted.',
            taskIcon: {
                name: 'ic_launcher',
                type: 'mipmap',
            },
            color: '#FF3B30',
            linkingURI: 'helmetsafety://emergency',
            parameters: {
                delay: 1000,
            },
        };

        await BackgroundActions.start(async taskData => {
            // Keep updating protocol status
            await new Promise(resolve => {
                const interval = setInterval(() => {
                    if (!this.isProtocolActive) {
                        clearInterval(interval);
                        resolve(undefined);
                    }
                    this.updateProtocolStatus();
                }, 1000);
            });
        }, taskOptions);
    }

    /**
     * Get current protocol status
     */
    getProtocolStatus() {
        return {
            isActive: this.isProtocolActive,
            currentStage: this.currentStage,
            crashEvent: this.currentCrashEvent,
        };
    }

    /**
     * Get elapsed time
     */
    getElapsedTime(): number {
        if (!this.isProtocolActive) return 0;
        return Date.now() - this.startTime;
    }

    /**
     * Get remaining time
     */
    getRemainingTime(): number {
        if (!this.isProtocolActive) return 0;
        const elapsed = this.getElapsedTime();
        return Math.max(0, EMERGENCY_TIMINGS.TOTAL_PROTOCOL_DURATION - elapsed);
    }
}

export default new EmergencyProtocolService();
