import { auth, database, getDatabaseRef, DB_PATHS } from '@config/firebase.config';
import { User, EmergencyContact } from '@types/index';
import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEYS = {
    USER: '@user',
    AUTH_TOKEN: '@auth_token',
};

class AuthService {
    private currentUser: User | null = null;

    /**
     * Sign in with email and password
     */
    async signIn(email: string, password: string): Promise<User> {
        try {
            const userCredential = await auth.signInWithEmailAndPassword(
                email,
                password,
            );

            if (!userCredential.user) {
                throw new Error('Authentication failed');
            }

            // Fetch user profile from database
            const user = await this.getUserProfile(userCredential.user.uid);

            // Cache user locally
            await this.cacheUser(user);
            this.currentUser = user;

            return user;
        } catch (error: any) {
            console.error('Sign in error:', error);
            throw this.handleAuthError(error);
        }
    }

    /**
     * Sign up with email and password
     */
    async signUp(
        email: string,
        password: string,
        displayName: string,
        phoneNumber: string,
    ): Promise<User> {
        try {
            const userCredential = await auth.createUserWithEmailAndPassword(
                email,
                password,
            );

            if (!userCredential.user) {
                throw new Error('User creation failed');
            }

            // Update profile
            await userCredential.user.updateProfile({ displayName });

            // Create user profile in database
            const user: User = {
                uid: userCredential.user.uid,
                email,
                displayName,
                phoneNumber,
                emergencyContacts: [],
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
            };

            await this.createUserProfile(user);

            // Cache user locally
            await this.cacheUser(user);
            this.currentUser = user;

            return user;
        } catch (error: any) {
            console.error('Sign up error:', error);
            throw this.handleAuthError(error);
        }
    }

    /**
     * Sign out
     */
    async signOut(): Promise<void> {
        try {
            await auth.signOut();
            await this.clearCache();
            this.currentUser = null;
        } catch (error) {
            console.error('Sign out error:', error);
            throw new Error('Failed to sign out');
        }
    }

    /**
     * Send password reset email
     */
    async resetPassword(email: string): Promise<void> {
        try {
            await auth.sendPasswordResetEmail(email);
        } catch (error: any) {
            console.error('Password reset error:', error);
            throw this.handleAuthError(error);
        }
    }

    /**
     * Get current user
     */
    getCurrentUser(): User | null {
        return this.currentUser;
    }

    /**
     * Check if user is authenticated
     */
    isAuthenticated(): boolean {
        return this.currentUser !== null && auth.currentUser !== null;
    }

    /**
     * Initialize auth state (call on app start)
     */
    async initializeAuthState(): Promise<User | null> {
        try {
            // Check if user is already signed in
            const firebaseUser = auth.currentUser;

            if (firebaseUser) {
                const user = await this.getUserProfile(firebaseUser.uid);
                this.currentUser = user;
                await this.cacheUser(user);
                return user;
            }

            // Try to load cached user
            const cachedUser = await this.getCachedUser();
            if (cachedUser) {
                this.currentUser = cachedUser;
                return cachedUser;
            }

            return null;
        } catch (error) {
            console.error('Initialize auth state error:', error);
            return null;
        }
    }

    /**
     * Update user profile
     */
    async updateProfile(updates: Partial<User>): Promise<User> {
        try {
            if (!this.currentUser) {
                throw new Error('No user signed in');
            }

            const updatedUser: User = {
                ...this.currentUser,
                ...updates,
                updatedAt: new Date().toISOString(),
            };

            await getDatabaseRef(`${DB_PATHS.USERS}/${this.currentUser.uid}`).update(
                updatedUser,
            );

            this.currentUser = updatedUser;
            await this.cacheUser(updatedUser);

            return updatedUser;
        } catch (error) {
            console.error('Update profile error:', error);
            throw new Error('Failed to update profile');
        }
    }

    /**
     * Add emergency contact
     */
    async addEmergencyContact(contact: Omit<EmergencyContact, 'id'>): Promise<void> {
        try {
            if (!this.currentUser) {
                throw new Error('No user signed in');
            }

            const newContact: EmergencyContact = {
                ...contact,
                id: database.ref().push().key!,
            };

            const updatedContacts = [...this.currentUser.emergencyContacts, newContact];
            await this.updateProfile({ emergencyContacts: updatedContacts });
        } catch (error) {
            console.error('Add emergency contact error:', error);
            throw new Error('Failed to add emergency contact');
        }
    }

    /**
     * Remove emergency contact
     */
    async removeEmergencyContact(contactId: string): Promise<void> {
        try {
            if (!this.currentUser) {
                throw new Error('No user signed in');
            }

            const updatedContacts = this.currentUser.emergencyContacts.filter(
                c => c.id !== contactId,
            );
            await this.updateProfile({ emergencyContacts: updatedContacts });
        } catch (error) {
            console.error('Remove emergency contact error:', error);
            throw new Error('Failed to remove emergency contact');
        }
    }

    /**
     * Create user profile in database
     */
    private async createUserProfile(user: User): Promise<void> {
        await getDatabaseRef(`${DB_PATHS.USERS}/${user.uid}`).set(user);
    }

    /**
     * Get user profile from database
     */
    private async getUserProfile(uid: string): Promise<User> {
        const snapshot = await getDatabaseRef(`${DB_PATHS.USERS}/${uid}`).once(
            'value',
        );
        const userData = snapshot.val();

        if (!userData) {
            throw new Error('User profile not found');
        }

        return userData as User;
    }

    /**
     * Cache user locally
     */
    private async cacheUser(user: User): Promise<void> {
        await AsyncStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user));
    }

    /**
     * Get cached user
     */
    private async getCachedUser(): Promise<User | null> {
        const cached = await AsyncStorage.getItem(STORAGE_KEYS.USER);
        return cached ? JSON.parse(cached) : null;
    }

    /**
     * Clear cache
     */
    private async clearCache(): Promise<void> {
        await AsyncStorage.multiRemove([STORAGE_KEYS.USER, STORAGE_KEYS.AUTH_TOKEN]);
    }

    /**
     * Handle authentication errors
     */
    private handleAuthError(error: any): Error {
        const errorCode = error.code;
        let message = 'An error occurred during authentication';

        switch (errorCode) {
            case 'auth/invalid-email':
                message = 'Invalid email address';
                break;
            case 'auth/user-disabled':
                message = 'This account has been disabled';
                break;
            case 'auth/user-not-found':
                message = 'No account found with this email';
                break;
            case 'auth/wrong-password':
                message = 'Incorrect password';
                break;
            case 'auth/email-already-in-use':
                message = 'An account already exists with this email';
                break;
            case 'auth/weak-password':
                message = 'Password should be at least 6 characters';
                break;
            case 'auth/network-request-failed':
                message = 'Network error. Please check your connection';
                break;
            default:
                message = error.message || message;
        }

        return new Error(message);
    }
}

export default new AuthService();
