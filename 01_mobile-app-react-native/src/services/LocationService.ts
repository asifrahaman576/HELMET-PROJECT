import Geolocation from '@react-native-community/geolocation';
import { accelerometer, gyroscope, setUpdateIntervalForType, SensorTypes } from 'react-native-sensors';
import { Location } from '@types/index';
import { LOCATION_CONFIG } from '@config/constants';
import { SimpleEventEmitter } from '@utils/SimpleEventEmitter';
import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = '@last_location';

/**
 * Location Service
 * Handles GPS tracking with sensor-based fallback for remote areas
 */
class LocationService extends SimpleEventEmitter {
    private currentLocation: Location | null = null;
    private watchId: number | null = null;
    private isTracking: boolean = false;

    // Dead reckoning variables
    private lastKnownPosition: { lat: number; lng: number } | null = null;
    private velocity: { x: number; y: number } = { x: 0, y: 0 };
    private lastUpdateTime: number = Date.now();

    constructor() {
        super();
        this.loadLastKnownLocation();
    }

    /**
     * Start location tracking
     */
    async startTracking(): Promise<void> {
        if (this.isTracking) {
            return;
        }

        this.isTracking = true;

        // Start GPS tracking
        this.watchId = Geolocation.watchPosition(
            position => {
                const location: Location = {
                    latitude: position.coords.latitude,
                    longitude: position.coords.longitude,
                    accuracy: position.coords.accuracy,
                    altitude: position.coords.altitude || undefined,
                    speed: position.coords.speed || undefined,
                    heading: position.coords.heading || undefined,
                    timestamp: position.timestamp,
                    source: 'gps',
                };

                this.updateLocation(location);
            },
            error => {
                console.error('GPS error:', error);
                // Fall back to sensor-based estimation
                this.startSensorBasedTracking();
            },
            {
                enableHighAccuracy: true,
                distanceFilter: LOCATION_CONFIG.DISTANCE_FILTER,
                interval: LOCATION_CONFIG.UPDATE_INTERVAL,
                fastestInterval: LOCATION_CONFIG.FASTEST_INTERVAL,
            },
        );
    }

    /**
     * Stop location tracking
     */
    stopTracking(): void {
        if (this.watchId !== null) {
            Geolocation.clearWatch(this.watchId);
            this.watchId = null;
        }
        this.isTracking = false;
    }

    /**
     * Get current location (one-time)
     */
    async getCurrentLocation(): Promise<Location> {
        return new Promise((resolve, reject) => {
            Geolocation.getCurrentPosition(
                position => {
                    const location: Location = {
                        latitude: position.coords.latitude,
                        longitude: position.coords.longitude,
                        accuracy: position.coords.accuracy,
                        altitude: position.coords.altitude || undefined,
                        speed: position.coords.speed || undefined,
                        heading: position.coords.heading || undefined,
                        timestamp: position.timestamp,
                        source: 'gps',
                    };

                    this.updateLocation(location);
                    resolve(location);
                },
                error => {
                    console.error('Get current location error:', error);
                    // Return last known location or sensor estimation
                    if (this.currentLocation) {
                        resolve(this.currentLocation);
                    } else {
                        reject(new Error('Unable to get location'));
                    }
                },
                {
                    enableHighAccuracy: true,
                    timeout: 15000,
                    maximumAge: 10000,
                },
            );
        });
    }

    /**
     * Get last known location (from cache or GPS)
     */
    getLastKnownLocation(): Location | null {
        return this.currentLocation;
    }

    /**
     * Start sensor-based location estimation (dead reckoning)
     * Used when GPS is unavailable
     */
    private startSensorBasedTracking(): void {
        if (!this.currentLocation) {
            console.warn('No initial position for sensor-based tracking');
            return;
        }

        this.lastKnownPosition = {
            lat: this.currentLocation.latitude,
            lng: this.currentLocation.longitude,
        };

        // Set sensor update interval
        setUpdateIntervalForType(SensorTypes.accelerometer, LOCATION_CONFIG.UPDATE_INTERVAL);

        // Subscribe to accelerometer for movement detection
        const accelerometerSubscription = accelerometer.subscribe(({ x, y, z }) => {
            this.updateVelocityFromAccelerometer(x, y, z);
            this.estimatePosition();
        });

        // Clean up on stop
        this.once('stop_tracking', () => {
            accelerometerSubscription.unsubscribe();
        });
    }

    /**
     * Update velocity from accelerometer data
     */
    private updateVelocityFromAccelerometer(x: number, y: number, z: number): void {
        const now = Date.now();
        const deltaTime = (now - this.lastUpdateTime) / 1000; // seconds

        // Simple integration: v = v0 + a*t
        // Note: This is a simplified approach and will accumulate errors
        this.velocity.x += x * deltaTime;
        this.velocity.y += y * deltaTime;

        this.lastUpdateTime = now;
    }

    /**
     * Estimate position using dead reckoning
     */
    private estimatePosition(): void {
        if (!this.lastKnownPosition) return;

        const now = Date.now();
        const deltaTime = (now - this.lastUpdateTime) / 1000;

        // Calculate displacement
        const displacementX = this.velocity.x * deltaTime;
        const displacementY = this.velocity.y * deltaTime;

        // Convert displacement to lat/lng (very rough approximation)
        // 1 degree latitude ≈ 111 km
        // 1 degree longitude ≈ 111 km * cos(latitude)
        const deltaLat = displacementY / 111000; // meters to degrees
        const deltaLng =
            displacementX / (111000 * Math.cos(this.lastKnownPosition.lat * (Math.PI / 180)));

        const estimatedLocation: Location = {
            latitude: this.lastKnownPosition.lat + deltaLat,
            longitude: this.lastKnownPosition.lng + deltaLng,
            accuracy: LOCATION_CONFIG.FALLBACK_ACCURACY_THRESHOLD,
            timestamp: now,
            source: 'sensor_estimation',
        };

        this.updateLocation(estimatedLocation);
    }

    /**
     * Update current location and cache it
     */
    private async updateLocation(location: Location): Promise<void> {
        this.currentLocation = location;

        // Update last known position for dead reckoning
        if (location.source === 'gps') {
            this.lastKnownPosition = {
                lat: location.latitude,
                lng: location.longitude,
            };
            // Reset velocity when we get GPS fix
            this.velocity = { x: 0, y: 0 };
        }

        // Cache location
        await this.cacheLocation(location);

        // Emit location update event
        this.emit('location_updated', location);
    }

    /**
     * Cache location to storage
     */
    private async cacheLocation(location: Location): Promise<void> {
        try {
            await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(location));
        } catch (error) {
            console.error('Cache location error:', error);
        }
    }

    /**
     * Load last known location from storage
     */
    private async loadLastKnownLocation(): Promise<void> {
        try {
            const cached = await AsyncStorage.getItem(STORAGE_KEY);
            if (cached) {
                this.currentLocation = JSON.parse(cached);
                this.lastKnownPosition = {
                    lat: this.currentLocation!.latitude,
                    lng: this.currentLocation!.longitude,
                };
            }
        } catch (error) {
            console.error('Load last known location error:', error);
        }
    }

    /**
     * Calculate distance between two coordinates (Haversine formula)
     */
    calculateDistance(
        lat1: number,
        lon1: number,
        lat2: number,
        lon2: number,
    ): number {
        const R = 6371; // Earth's radius in km
        const dLat = this.toRad(lat2 - lat1);
        const dLon = this.toRad(lon2 - lon1);

        const a =
            Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(this.toRad(lat1)) *
            Math.cos(this.toRad(lat2)) *
            Math.sin(dLon / 2) *
            Math.sin(dLon / 2);

        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return R * c;
    }

    /**
     * Convert degrees to radians
     */
    private toRad(degrees: number): number {
        return degrees * (Math.PI / 180);
    }

    /**
     * Get Google Maps URL for location
     */
    getGoogleMapsUrl(location: Location): string {
        return `https://maps.google.com/?q=${location.latitude},${location.longitude}`;
    }

    /**
     * Format location as string
     */
    formatLocation(location: Location): string {
        return `${location.latitude.toFixed(6)}, ${location.longitude.toFixed(6)}`;
    }
}

export default new LocationService();
