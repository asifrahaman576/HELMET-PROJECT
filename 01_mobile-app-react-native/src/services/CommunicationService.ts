import { Platform, Linking } from 'react-native';
import { Ambulance, Location } from '@types/index';
import { MESSAGE_TEMPLATES, COMMUNICATION_CONFIG } from '@config/constants';
import { SimpleEventEmitter } from '@utils/SimpleEventEmitter';
// Note: react-native-sms may have platform limitations
// For production, consider using native modules or third-party services

/**
 * Communication Service
 * Handles SMS and voice call communications
 */
class CommunicationService extends SimpleEventEmitter {
    /**
     * Send SMS to a phone number
     */
    async sendSMS(
        phoneNumber: string,
        message: string,
        retryCount: number = 0,
    ): Promise<boolean> {
        try {
            console.log(`Sending SMS to ${phoneNumber}:`, message);

            if (Platform.OS === 'android') {
                // On Android, we can use SMS intent
                const url = `sms:${phoneNumber}?body=${encodeURIComponent(message)}`;
                const canOpen = await Linking.canOpenURL(url);

                if (canOpen) {
                    await Linking.openURL(url);
                    this.emit('sms_sent', { phoneNumber, message });
                    return true;
                }
            } else if (Platform.OS === 'ios') {
                // On iOS, we can only open SMS app with pre-filled message
                const url = `sms:${phoneNumber}&body=${encodeURIComponent(message)}`;
                const canOpen = await Linking.canOpenURL(url);

                if (canOpen) {
                    await Linking.openURL(url);
                    this.emit('sms_sent', { phoneNumber, message });
                    return true;
                }
            }

            throw new Error('SMS not supported on this platform');
        } catch (error) {
            console.error('Send SMS error:', error);

            // Retry logic
            if (retryCount < COMMUNICATION_CONFIG.SMS_MAX_RETRIES) {
                console.log(`Retrying SMS (attempt ${retryCount + 1})...`);
                await this.delay(COMMUNICATION_CONFIG.SMS_RETRY_DELAY);
                return this.sendSMS(phoneNumber, message, retryCount + 1);
            }

            this.emit('sms_failed', { phoneNumber, message, error });
            return false;
        }
    }

    /**
     * Make voice call
     */
    async makeCall(
        phoneNumber: string,
        retryCount: number = 0,
    ): Promise<boolean> {
        try {
            console.log(`Making call to ${phoneNumber}`);

            const url = `tel:${phoneNumber}`;
            const canOpen = await Linking.canOpenURL(url);

            if (canOpen) {
                await Linking.openURL(url);
                this.emit('call_initiated', { phoneNumber });
                return true;
            }

            throw new Error('Phone calls not supported on this device');
        } catch (error) {
            console.error('Make call error:', error);

            // Retry logic
            if (retryCount < COMMUNICATION_CONFIG.CALL_MAX_RETRIES) {
                console.log(`Retrying call (attempt ${retryCount + 1})...`);
                await this.delay(COMMUNICATION_CONFIG.CALL_RETRY_DELAY);
                return this.makeCall(phoneNumber, retryCount + 1);
            }

            this.emit('call_failed', { phoneNumber, error });
            return false;
        }
    }

    /**
     * Send emergency SMS to ambulance
     */
    async sendEmergencySMS(
        ambulance: Ambulance,
        userName: string,
        location: Location,
    ): Promise<boolean> {
        const locationString = `${location.latitude.toFixed(6)}, ${location.longitude.toFixed(6)}`;
        const mapsUrl = `https://maps.google.com/?q=${location.latitude},${location.longitude}`;

        const message = MESSAGE_TEMPLATES.SMS(userName, `${locationString}\n${mapsUrl}`);

        const phoneNumber = ambulance.smsNumber || ambulance.phoneNumber;
        return this.sendSMS(phoneNumber, message);
    }

    /**
     * Make emergency call to ambulance
     */
    async makeEmergencyCall(ambulance: Ambulance): Promise<boolean> {
        return this.makeCall(ambulance.phoneNumber);
    }

    /**
     * Send location share message
     */
    async sendLocationShare(
        phoneNumber: string,
        userName: string,
        location: Location,
    ): Promise<boolean> {
        const message = MESSAGE_TEMPLATES.LOCATION_SHARE(
            userName,
            location.latitude,
            location.longitude,
        );
        return this.sendSMS(phoneNumber, message);
    }

    /**
     * Notify emergency contacts
     */
    async notifyEmergencyContacts(
        contacts: Array<{ name: string; phoneNumber: string }>,
        userName: string,
        location: Location,
    ): Promise<void> {
        const promises = contacts.map(contact =>
            this.sendLocationShare(contact.phoneNumber, userName, location),
        );

        await Promise.allSettled(promises);
    }

    /**
     * Delay helper for retries
     */
    private delay(ms: number): Promise<void> {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    /**
     * Check if device can make calls
     */
    async canMakeCalls(): Promise<boolean> {
        try {
            return await Linking.canOpenURL('tel:');
        } catch {
            return false;
        }
    }

    /**
     * Check if device can send SMS
     */
    async canSendSMS(): Promise<boolean> {
        try {
            return await Linking.canOpenURL('sms:');
        } catch {
            return false;
        }
    }
}

export default new CommunicationService();
