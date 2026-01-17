import * as LocalAuthentication from 'expo-local-authentication';

export interface BiometricStatus {
    isAvailable: boolean;
    biometricType: 'fingerprint' | 'facial' | 'iris' | 'none';
    isEnrolled: boolean;
}

// Check if biometric authentication is available
export const checkBiometricAvailability = async (): Promise<BiometricStatus> => {
    try {
        const hasHardware = await LocalAuthentication.hasHardwareAsync();
        const isEnrolled = await LocalAuthentication.isEnrolledAsync();
        const supportedTypes = await LocalAuthentication.supportedAuthenticationTypesAsync();

        let biometricType: BiometricStatus['biometricType'] = 'none';

        if (supportedTypes.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION)) {
            biometricType = 'facial';
        } else if (supportedTypes.includes(LocalAuthentication.AuthenticationType.FINGERPRINT)) {
            biometricType = 'fingerprint';
        } else if (supportedTypes.includes(LocalAuthentication.AuthenticationType.IRIS)) {
            biometricType = 'iris';
        }

        return {
            isAvailable: hasHardware,
            biometricType,
            isEnrolled,
        };
    } catch (error) {
        console.error('Error checking biometric availability:', error);
        return {
            isAvailable: false,
            biometricType: 'none',
            isEnrolled: false,
        };
    }
};

// Authenticate user with biometric
export const authenticateWithBiometric = async (
    promptMessage: string = 'Authenticate to continue'
): Promise<{ success: boolean; error?: string }> => {
    try {
        const result = await LocalAuthentication.authenticateAsync({
            promptMessage,
            fallbackLabel: 'Use PIN',
            cancelLabel: 'Cancel',
            disableDeviceFallback: false,
        });

        if (result.success) {
            return { success: true };
        }

        // Handle different error types
        if (result.error === 'user_cancel') {
            return { success: false, error: 'User cancelled authentication' };
        } else if (result.error === 'user_fallback') {
            return { success: false, error: 'fallback' };
        } else if (result.error === 'system_cancel') {
            return { success: false, error: 'System cancelled authentication' };
        } else if (result.error === 'not_enrolled') {
            return { success: false, error: 'No biometrics enrolled' };
        } else if (result.error === 'lockout') {
            return { success: false, error: 'Too many failed attempts. Try again later.' };
        }

        return { success: false, error: result.error };
    } catch (error) {
        console.error('Biometric authentication error:', error);
        return { success: false, error: 'Authentication failed' };
    }
};

// Get biometric type display name
export const getBiometricTypeName = (type: BiometricStatus['biometricType']): string => {
    switch (type) {
        case 'fingerprint':
            return 'Fingerprint';
        case 'facial':
            return 'Face ID';
        case 'iris':
            return 'Iris Scan';
        default:
            return 'Biometric';
    }
};

export default {
    checkBiometricAvailability,
    authenticateWithBiometric,
    getBiometricTypeName,
};
