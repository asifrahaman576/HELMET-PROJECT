import { QueuedCrashEvent, CrashEvent } from '@types/index';
import { getDatabaseRef, DB_PATHS, database } from '@config/firebase.config';
import { QUEUE_CONFIG } from '@config/constants';
import NetInfo from '@react-native-community/netinfo';
import { SimpleEventEmitter } from '@utils/SimpleEventEmitter';
import AsyncStorage from '@react-native-async-storage/async-storage';
import CommunicationService from './CommunicationService';
import AmbulanceService from './AmbulanceService';
import LocationService from './LocationService';
import AuthService from './AuthService';

const STORAGE_KEY = '@crash_queue';

/**
 * Queue Service
 * Manages crash event queue for offline scenarios
 */
class QueueService extends EventEmitter {
    private queue: QueuedCrashEvent[] = [];
    private isOnline: boolean = true;
    private isProcessing: boolean = false;
    private networkUnsubscribe: (() => void) | null = null;

    constructor() {
        super();
        this.initialize();
    }

    /**
     * Initialize queue service
     */
    private async initialize(): Promise<void> {
        // Load queue from storage
        await this.loadQueue();

        // Monitor network connectivity
        this.networkUnsubscribe = NetInfo.addEventListener(state => {
            const wasOnline = this.isOnline;
            this.isOnline = state.isConnected ?? false;

            console.log('Network status:', this.isOnline ? 'Online' : 'Offline');

            // If we just came online, process queue
            if (!wasOnline && this.isOnline) {
                console.log('Network restored, processing queue...');
                this.processQueue();
            }

            this.emit('network_status_changed', this.isOnline);
        });
    }

    /**
     * Add crash event to queue
     */
    async addToQueue(crashEvent: CrashEvent): Promise<void> {
        const queuedEvent: QueuedCrashEvent = {
            id: database.ref().push().key!,
            crashEvent,
            queuedAt: new Date().toISOString(),
            attempts: 0,
            status: 'pending',
        };

        this.queue.push(queuedEvent);
        await this.saveQueue();

        console.log('Crash event added to queue:', queuedEvent.id);
        this.emit('event_queued', queuedEvent);

        // Try to process immediately if online
        if (this.isOnline) {
            this.processQueue();
        }
    }

    /**
     * Process queue (dispatch pending events)
     */
    async processQueue(): Promise<void> {
        if (this.isProcessing || !this.isOnline || this.queue.length === 0) {
            return;
        }

        this.isProcessing = true;
        console.log(`Processing queue (${this.queue.length} events)...`);

        const pendingEvents = this.queue.filter(e => e.status === 'pending');

        for (const queuedEvent of pendingEvents) {
            try {
                await this.dispatchEvent(queuedEvent);
            } catch (error) {
                console.error('Failed to dispatch event:', error);
            }
        }

        this.isProcessing = false;
    }

    /**
     * Dispatch a single queued event
     */
    private async dispatchEvent(queuedEvent: QueuedCrashEvent): Promise<void> {
        queuedEvent.status = 'processing';
        queuedEvent.attempts++;
        queuedEvent.lastAttemptAt = new Date().toISOString();

        try {
            const { crashEvent } = queuedEvent;

            // Find nearest ambulance
            const ambulance = await AmbulanceService.findNearestAmbulance(
                crashEvent.location,
            );

            const user = AuthService.getCurrentUser();
            const userName = user?.displayName || 'Unknown';

            if (ambulance) {
                // Send SMS
                await CommunicationService.sendEmergencySMS(
                    ambulance,
                    userName,
                    crashEvent.location,
                );

                // Make call
                await CommunicationService.makeEmergencyCall(ambulance);
            } else {
                // Use default emergency number
                const emergencyNumber = AmbulanceService.getDefaultEmergencyNumber('IN');
                await CommunicationService.makeCall(emergencyNumber);
            }

            // Mark as completed
            queuedEvent.status = 'completed';
            this.emit('event_dispatched', queuedEvent);

            // Remove from queue
            this.removeFromQueue(queuedEvent.id);
        } catch (error: any) {
            console.error('Dispatch event error:', error);

            queuedEvent.status = 'failed';
            queuedEvent.errorMessage = error.message;

            this.emit('event_failed', queuedEvent);
            await this.saveQueue();
        }
    }

    /**
     * Manually dispatch a queued event
     */
    async manualDispatch(queuedEventId: string): Promise<void> {
        const queuedEvent = this.queue.find(e => e.id === queuedEventId);

        if (!queuedEvent) {
            throw new Error('Queued event not found');
        }

        if (!this.isOnline) {
            throw new Error('Cannot dispatch while offline');
        }

        await this.dispatchEvent(queuedEvent);
    }

    /**
     * Remove event from queue
     */
    async removeFromQueue(queuedEventId: string): Promise<void> {
        this.queue = this.queue.filter(e => e.id !== queuedEventId);
        await this.saveQueue();
        this.emit('event_removed', queuedEventId);
    }

    /**
     * Clear all completed events from queue
     */
    async clearCompleted(): Promise<void> {
        this.queue = this.queue.filter(e => e.status !== 'completed');
        await this.saveQueue();
        this.emit('queue_cleared');
    }

    /**
     * Get all queued events
     */
    getQueue(): QueuedCrashEvent[] {
        return [...this.queue];
    }

    /**
     * Get pending events count
     */
    getPendingCount(): number {
        return this.queue.filter(e => e.status === 'pending').length;
    }

    /**
     * Get network status
     */
    isNetworkOnline(): boolean {
        return this.isOnline;
    }

    /**
     * Save queue to storage
     */
    private async saveQueue(): Promise<void> {
        try {
            // Limit queue size
            if (this.queue.length > QUEUE_CONFIG.MAX_QUEUE_SIZE) {
                this.queue = this.queue.slice(-QUEUE_CONFIG.MAX_QUEUE_SIZE);
            }

            await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(this.queue));
        } catch (error) {
            console.error('Save queue error:', error);
        }
    }

    /**
     * Load queue from storage
     */
    private async loadQueue(): Promise<void> {
        try {
            const stored = await AsyncStorage.getItem(STORAGE_KEY);
            if (stored) {
                this.queue = JSON.parse(stored);
                console.log(`Loaded ${this.queue.length} events from queue`);
            }
        } catch (error) {
            console.error('Load queue error:', error);
        }
    }

    /**
     * Clean up resources
     */
    destroy(): void {
        if (this.networkUnsubscribe) {
            this.networkUnsubscribe();
        }
        this.removeAllListeners();
    }
}

export default new QueueService();
