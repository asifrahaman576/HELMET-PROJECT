import { Ambulance, Location } from '@types/index';
import { getDatabaseRef, DB_PATHS, database } from '@config/firebase.config';
import { AMBULANCE_CONFIG, DEFAULT_EMERGENCY_NUMBERS } from '@config/constants';
import LocationService from './LocationService';
import { SimpleEventEmitter } from '@utils/SimpleEventEmitter';

/**
 * Ambulance Service
 * Manages ambulance database and selects nearest ambulance
 */
class AmbulanceService extends SimpleEventEmitter {
    /**
     * Get all ambulances
     */
    async getAllAmbulances(): Promise<Ambulance[]> {
        try {
            const snapshot = await getDatabaseRef(DB_PATHS.AMBULANCES).once('value');
            const data = snapshot.val();

            if (!data) {
                return [];
            }

            return Object.values(data) as Ambulance[];
        } catch (error) {
            console.error('Get all ambulances error:', error);
            return [];
        }
    }

    /**
     * Get ambulance by ID
     */
    async getAmbulanceById(id: string): Promise<Ambulance | null> {
        try {
            const snapshot = await getDatabaseRef(
                `${DB_PATHS.AMBULANCES}/${id}`,
            ).once('value');
            return snapshot.val() as Ambulance | null;
        } catch (error) {
            console.error('Get ambulance by ID error:', error);
            return null;
        }
    }

    /**
     * Add new ambulance
     */
    async addAmbulance(
        ambulance: Omit<Ambulance, 'id' | 'createdAt' | 'updatedAt'>,
    ): Promise<Ambulance> {
        try {
            const id = database.ref().push().key!;
            const newAmbulance: Ambulance = {
                ...ambulance,
                id,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
            };

            await getDatabaseRef(`${DB_PATHS.AMBULANCES}/${id}`).set(newAmbulance);
            this.emit('ambulance_added', newAmbulance);
            return newAmbulance;
        } catch (error) {
            console.error('Add ambulance error:', error);
            throw new Error('Failed to add ambulance');
        }
    }

    /**
     * Update ambulance
     */
    async updateAmbulance(
        id: string,
        updates: Partial<Ambulance>,
    ): Promise<Ambulance> {
        try {
            const existing = await this.getAmbulanceById(id);
            if (!existing) {
                throw new Error('Ambulance not found');
            }

            const updated: Ambulance = {
                ...existing,
                ...updates,
                id, // Ensure ID doesn't change
                updatedAt: new Date().toISOString(),
            };

            await getDatabaseRef(`${DB_PATHS.AMBULANCES}/${id}`).update(updated);
            this.emit('ambulance_updated', updated);
            return updated;
        } catch (error) {
            console.error('Update ambulance error:', error);
            throw new Error('Failed to update ambulance');
        }
    }

    /**
     * Delete ambulance
     */
    async deleteAmbulance(id: string): Promise<void> {
        try {
            await getDatabaseRef(`${DB_PATHS.AMBULANCES}/${id}`).remove();
            this.emit('ambulance_deleted', id);
        } catch (error) {
            console.error('Delete ambulance error:', error);
            throw new Error('Failed to delete ambulance');
        }
    }

    /**
     * Find nearest ambulance to a location
     */
    async findNearestAmbulance(location: Location): Promise<Ambulance | null> {
        try {
            const ambulances = await this.getAllAmbulances();

            // Filter active ambulances
            const activeAmbulances = ambulances.filter(a => a.isActive);

            if (activeAmbulances.length === 0) {
                return null;
            }

            // Calculate distances and filter by service area
            const ambulancesWithDistance = activeAmbulances
                .map(ambulance => {
                    const distance = LocationService.calculateDistance(
                        location.latitude,
                        location.longitude,
                        ambulance.location.latitude,
                        ambulance.location.longitude,
                    );

                    return {
                        ambulance,
                        distance,
                    };
                })
                .filter(
                    item =>
                        item.distance <= item.ambulance.serviceArea.radius &&
                        item.distance <= AMBULANCE_CONFIG.MAX_SEARCH_RADIUS,
                );

            if (ambulancesWithDistance.length === 0) {
                return null;
            }

            // Sort by priority: type preference, then distance
            ambulancesWithDistance.sort((a, b) => {
                const aTypePriority = AMBULANCE_CONFIG.PREFERRED_TYPES.indexOf(
                    a.ambulance.type,
                );
                const bTypePriority = AMBULANCE_CONFIG.PREFERRED_TYPES.indexOf(
                    b.ambulance.type,
                );

                if (aTypePriority !== bTypePriority) {
                    return aTypePriority - bTypePriority;
                }

                return a.distance - b.distance;
            });

            return ambulancesWithDistance[0].ambulance;
        } catch (error) {
            console.error('Find nearest ambulance error:', error);
            return null;
        }
    }

    /**
     * Get default emergency number based on country code
     * Falls back to universal emergency number
     */
    getDefaultEmergencyNumber(countryCode?: string): string {
        if (countryCode && countryCode in DEFAULT_EMERGENCY_NUMBERS) {
            return DEFAULT_EMERGENCY_NUMBERS[
                countryCode as keyof typeof DEFAULT_EMERGENCY_NUMBERS
            ];
        }
        return DEFAULT_EMERGENCY_NUMBERS.UNIVERSAL;
    }

    /**
     * Search ambulances by name or location
     */
    async searchAmbulances(query: string): Promise<Ambulance[]> {
        try {
            const ambulances = await this.getAllAmbulances();
            const lowerQuery = query.toLowerCase();

            return ambulances.filter(
                a =>
                    a.name.toLowerCase().includes(lowerQuery) ||
                    a.location.address.toLowerCase().includes(lowerQuery) ||
                    a.phoneNumber.includes(query),
            );
        } catch (error) {
            console.error('Search ambulances error:', error);
            return [];
        }
    }

    /**
     * Get ambulances by type
     */
    async getAmbulancesByType(
        type: 'hospital' | 'private' | 'public',
    ): Promise<Ambulance[]> {
        try {
            const ambulances = await this.getAllAmbulances();
            return ambulances.filter(a => a.type === type);
        } catch (error) {
            console.error('Get ambulances by type error:', error);
            return [];
        }
    }

    /**
     * Validate ambulance phone number
     */
    validatePhoneNumber(phoneNumber: string): boolean {
        // Basic phone number validation (adjust regex based on region)
        const phoneRegex = /^[+]?[(]?[0-9]{1,4}[)]?[-\s.]?[(]?[0-9]{1,4}[)]?[-\s.]?[0-9]{1,9}$/;
        return phoneRegex.test(phoneNumber);
    }
}

export default new AmbulanceService();
