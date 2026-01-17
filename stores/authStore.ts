import { create } from 'zustand';
import * as SecureStore from 'expo-secure-store';
import * as LocalAuthentication from 'expo-local-authentication';

interface AuthState {
    isAuthenticated: boolean;
    isFirstLaunch: boolean;
    isPinSet: boolean;
    isBiometricEnabled: boolean;
    isLoading: boolean;

    // Actions
    checkAuthStatus: () => Promise<void>;
    setPin: (pin: string) => Promise<void>;
    verifyPin: (pin: string) => Promise<boolean>;
    enableBiometric: () => Promise<boolean>;
    disableBiometric: () => Promise<void>;
    authenticateWithBiometric: () => Promise<boolean>;
    logout: () => void;
    setAuthenticated: (value: boolean) => void;
}

const PIN_KEY = 'user_pin';
const BIOMETRIC_KEY = 'biometric_enabled';
const FIRST_LAUNCH_KEY = 'first_launch';

// Simple hash function for PIN (for production, use a proper hashing library)
const hashPin = (pin: string): string => {
    let hash = 0;
    for (let i = 0; i < pin.length; i++) {
        const char = pin.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash = hash & hash;
    }
    return hash.toString(36);
};

export const useAuthStore = create<AuthState>((set, get) => ({
    isAuthenticated: false,
    isFirstLaunch: true,
    isPinSet: false,
    isBiometricEnabled: false,
    isLoading: true,

    checkAuthStatus: async () => {
        try {
            const pin = await SecureStore.getItemAsync(PIN_KEY);
            const biometric = await SecureStore.getItemAsync(BIOMETRIC_KEY);
            const firstLaunch = await SecureStore.getItemAsync(FIRST_LAUNCH_KEY);

            set({
                isPinSet: !!pin,
                isBiometricEnabled: biometric === 'true',
                isFirstLaunch: firstLaunch !== 'false',
                isLoading: false,
            });
        } catch (error) {
            console.error('Error checking auth status:', error);
            set({ isLoading: false });
        }
    },

    setPin: async (pin: string) => {
        try {
            const hashedPin = hashPin(pin);
            await SecureStore.setItemAsync(PIN_KEY, hashedPin);
            await SecureStore.setItemAsync(FIRST_LAUNCH_KEY, 'false');
            set({ isPinSet: true, isFirstLaunch: false, isAuthenticated: true });
        } catch (error) {
            console.error('Error setting PIN:', error);
            throw error;
        }
    },

    verifyPin: async (pin: string) => {
        try {
            const storedPin = await SecureStore.getItemAsync(PIN_KEY);
            const hashedPin = hashPin(pin);
            const isValid = storedPin === hashedPin;

            if (isValid) {
                set({ isAuthenticated: true });
            }

            return isValid;
        } catch (error) {
            console.error('Error verifying PIN:', error);
            return false;
        }
    },

    enableBiometric: async () => {
        try {
            const hasHardware = await LocalAuthentication.hasHardwareAsync();
            const isEnrolled = await LocalAuthentication.isEnrolledAsync();

            if (!hasHardware || !isEnrolled) {
                return false;
            }

            const result = await LocalAuthentication.authenticateAsync({
                promptMessage: 'Authenticate to enable biometric login',
                fallbackLabel: 'Use PIN',
            });

            if (result.success) {
                await SecureStore.setItemAsync(BIOMETRIC_KEY, 'true');
                set({ isBiometricEnabled: true });
                return true;
            }

            return false;
        } catch (error) {
            console.error('Error enabling biometric:', error);
            return false;
        }
    },

    disableBiometric: async () => {
        try {
            await SecureStore.setItemAsync(BIOMETRIC_KEY, 'false');
            set({ isBiometricEnabled: false });
        } catch (error) {
            console.error('Error disabling biometric:', error);
        }
    },

    authenticateWithBiometric: async () => {
        try {
            const result = await LocalAuthentication.authenticateAsync({
                promptMessage: 'Authenticate to access your data',
                fallbackLabel: 'Use PIN',
                cancelLabel: 'Cancel',
            });

            if (result.success) {
                set({ isAuthenticated: true });
                return true;
            }

            return false;
        } catch (error) {
            console.error('Error authenticating with biometric:', error);
            return false;
        }
    },

    logout: () => {
        set({ isAuthenticated: false });
    },

    setAuthenticated: (value: boolean) => {
        set({ isAuthenticated: value });
    },
}));

export default useAuthStore;
