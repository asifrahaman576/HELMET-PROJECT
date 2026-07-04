import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { User } from '@types/index';
import AuthService from '@services/AuthService';

interface AuthContextType {
    user: User | null;
    isLoading: boolean;
    isAuthenticated: boolean;
    signIn: (email: string, password: string) => Promise<void>;
    signUp: (email: string, password: string, displayName: string, phoneNumber: string) => Promise<void>;
    signOut: () => Promise<void>;
    resetPassword: (email: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const [user, setUser] = useState<User | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        initializeAuth();
    }, []);

    const initializeAuth = async () => {
        try {
            const currentUser = await AuthService.initializeAuthState();
            setUser(currentUser);
        } catch (error) {
            console.error('Initialize auth error:', error);
        } finally {
            setIsLoading(false);
        }
    };

    const signIn = async (email: string, password: string) => {
        const user = await AuthService.signIn(email, password);
        setUser(user);
    };

    const signUp = async (
        email: string,
        password: string,
        displayName: string,
        phoneNumber: string,
    ) => {
        const user = await AuthService.signUp(email, password, displayName, phoneNumber);
        setUser(user);
    };

    const signOut = async () => {
        await AuthService.signOut();
        setUser(null);
    };

    const resetPassword = async (email: string) => {
        await AuthService.resetPassword(email);
    };

    return (
        <AuthContext.Provider
            value={{
                user,
                isLoading,
                isAuthenticated: user !== null,
                signIn,
                signUp,
                signOut,
                resetPassword,
            }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within AuthProvider');
    }
    return context;
};
