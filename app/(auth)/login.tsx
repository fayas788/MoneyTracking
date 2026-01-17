import React, { useState, useRef, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    Pressable,
    Animated,
    Vibration,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Delete, Lock, Fingerprint } from 'lucide-react-native';
import { useAuthStore } from '../../stores/authStore';
import Colors from '../../constants/Colors';
import * as SecureStore from 'expo-secure-store';
import { clearAllData } from '../../services/database/queries';
import { useAlert } from '../../context/AlertContext';

const PIN_LENGTH = 6;
const MAX_ATTEMPTS = 5;

export default function LoginScreen() {
    const router = useRouter();
    const { verifyPin, isBiometricEnabled, authenticateWithBiometric } = useAuthStore();
    const { showAlert } = useAlert();

    const [pin, setPin] = useState('');
    const [error, setError] = useState('');
    const [attempts, setAttempts] = useState(0);
    const [isLocked, setIsLocked] = useState(false);
    const [lockTimer, setLockTimer] = useState(0);

    const shakeAnimation = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        if (isBiometricEnabled) {
            handleBiometricAuth();
        }
    }, []);

    useEffect(() => {
        if (lockTimer > 0) {
            const timer = setTimeout(() => setLockTimer(lockTimer - 1), 1000);
            return () => clearTimeout(timer);
        } else if (isLocked) {
            setIsLocked(false);
            setAttempts(0);
        }
    }, [lockTimer, isLocked]);

    const handleBiometricAuth = async () => {
        const success = await authenticateWithBiometric();
        if (success) {
            router.replace('/(tabs)');
        }
    };

    const shake = () => {
        Vibration.vibrate(100);
        Animated.sequence([
            Animated.timing(shakeAnimation, { toValue: 10, duration: 50, useNativeDriver: true }),
            Animated.timing(shakeAnimation, { toValue: -10, duration: 50, useNativeDriver: true }),
            Animated.timing(shakeAnimation, { toValue: 10, duration: 50, useNativeDriver: true }),
            Animated.timing(shakeAnimation, { toValue: 0, duration: 50, useNativeDriver: true }),
        ]).start();
    };

    const handleNumberPress = async (num: string) => {
        if (isLocked || pin.length >= PIN_LENGTH) return;

        const newPin = pin + num;
        setPin(newPin);

        if (newPin.length === PIN_LENGTH) {
            const isValid = await verifyPin(newPin);

            if (isValid) {
                router.replace('/(tabs)');
            } else {
                const newAttempts = attempts + 1;
                setAttempts(newAttempts);

                if (newAttempts >= MAX_ATTEMPTS) {
                    setIsLocked(true);
                    setLockTimer(30); // 30 seconds lockout
                    setError('Too many attempts. Please wait 30 seconds.');
                } else {
                    setError(`Incorrect PIN. ${MAX_ATTEMPTS - newAttempts} attempts left.`);
                }

                shake();
                setTimeout(() => {
                    setPin('');
                    if (!isLocked) setError('');
                }, 1000);
            }
        }
    };

    const handleBackspace = () => {
        if (isLocked) return;
        setPin(pin.slice(0, -1));
        setError('');
    };

    const handleForgotPin = () => {
        showAlert(
            'Reset PIN',
            'Are you sure you want to reset your PIN? Your data will be preserved.',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Reset PIN',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            // Don't clear database data, just reset auth
                            await SecureStore.deleteItemAsync('user_pin');
                            await SecureStore.deleteItemAsync('biometric_enabled');
                            await SecureStore.deleteItemAsync('first_launch');
                            // Navigate to setup
                            router.replace('/(auth)/setup-pin');
                        } catch (error) {
                            console.error('Error resetting PIN:', error);
                            showAlert('Error', 'Failed to reset PIN.');
                        }
                    },
                },
            ]
        );
    };

    const renderDots = () => {
        return (
            <Animated.View
                style={[
                    styles.dotsContainer,
                    { transform: [{ translateX: shakeAnimation }] },
                ]}
            >
                {Array.from({ length: PIN_LENGTH }).map((_, index) => (
                    <View
                        key={index}
                        style={[
                            styles.dot,
                            index < pin.length && styles.dotFilled,
                            error && styles.dotError,
                        ]}
                    />
                ))}
            </Animated.View>
        );
    };

    const renderKeypad = () => {
        const keys = [
            ['1', '2', '3'],
            ['4', '5', '6'],
            ['7', '8', '9'],
            [isBiometricEnabled ? 'biometric' : '', '0', 'backspace'],
        ];

        return (
            <View style={styles.keypad}>
                {keys.map((row, rowIndex) => (
                    <View key={rowIndex} style={styles.keypadRow}>
                        {row.map((key, keyIndex) => {
                            if (key === '') {
                                return <View key={keyIndex} style={styles.keyEmpty} />;
                            }

                            if (key === 'backspace') {
                                return (
                                    <Pressable
                                        key={keyIndex}
                                        onPress={handleBackspace}
                                        disabled={isLocked}
                                        style={({ pressed }) => [
                                            styles.key,
                                            pressed && styles.keyPressed,
                                            isLocked && styles.keyDisabled,
                                        ]}
                                    >
                                        <Delete size={24} color={isLocked ? Colors.surface[300] : Colors.surface[700]} />
                                    </Pressable>
                                );
                            }

                            if (key === 'biometric') {
                                return (
                                    <Pressable
                                        key={keyIndex}
                                        onPress={handleBiometricAuth}
                                        disabled={isLocked}
                                        style={({ pressed }) => [
                                            styles.key,
                                            styles.keyBiometric,
                                            pressed && styles.keyPressed,
                                        ]}
                                    >
                                        <Fingerprint size={28} color={Colors.primary[500]} />
                                    </Pressable>
                                );
                            }

                            return (
                                <Pressable
                                    key={keyIndex}
                                    onPress={() => handleNumberPress(key)}
                                    disabled={isLocked}
                                    style={({ pressed }) => [
                                        styles.key,
                                        pressed && styles.keyPressed,
                                        isLocked && styles.keyDisabled,
                                    ]}
                                >
                                    <Text style={[styles.keyText, isLocked && styles.keyTextDisabled]}>
                                        {key}
                                    </Text>
                                </Pressable>
                            );
                        })}
                    </View>
                ))}
            </View>
        );
    };

    return (
        <SafeAreaView style={styles.container}>
            <LinearGradient
                colors={[Colors.primary[50], Colors.white]}
                style={styles.header}
            >
                <View style={styles.iconContainer}>
                    <Lock size={32} color={Colors.primary[500]} />
                </View>
                <Text style={styles.title}>Welcome Back</Text>
                <Text style={styles.subtitle}>
                    {isLocked
                        ? `Locked for ${lockTimer}s`
                        : 'Enter your PIN to continue'}
                </Text>
            </LinearGradient>

            <View style={styles.content}>
                {renderDots()}

                {error ? (
                    <Text style={styles.errorText}>{error}</Text>
                ) : (
                    <View style={styles.errorPlaceholder} />
                )}

                {renderKeypad()}
            </View>

            {isBiometricEnabled && !isLocked && (
                <Pressable onPress={handleBiometricAuth} style={styles.biometricHint}>
                    <Fingerprint size={20} color={Colors.primary[500]} />
                    <Text style={styles.biometricHintText}>Use Fingerprint</Text>
                </Pressable>
            )}

            <Pressable onPress={handleForgotPin} style={styles.forgotPinButton}>
                <Text style={styles.forgotPinText}>Forgot PIN?</Text>
            </Pressable>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.white,
    },
    header: {
        paddingTop: 60,
        paddingBottom: 40,
        paddingHorizontal: 24,
        alignItems: 'center',
    },
    iconContainer: {
        width: 72,
        height: 72,
        borderRadius: 20,
        backgroundColor: Colors.primary[100],
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 24,
    },
    title: {
        fontSize: 28,
        fontWeight: '800',
        color: Colors.surface[900],
        marginBottom: 8,
    },
    subtitle: {
        fontSize: 16,
        color: Colors.surface[500],
        textAlign: 'center',
    },
    content: {
        flex: 1,
        alignItems: 'center',
        paddingTop: 40,
    },
    dotsContainer: {
        flexDirection: 'row',
        gap: 16,
    },
    dot: {
        width: 16,
        height: 16,
        borderRadius: 8,
        backgroundColor: Colors.surface[200],
        borderWidth: 2,
        borderColor: Colors.surface[200],
    },
    dotFilled: {
        backgroundColor: Colors.primary[500],
        borderColor: Colors.primary[500],
    },
    dotError: {
        backgroundColor: Colors.danger[500],
        borderColor: Colors.danger[500],
    },
    errorText: {
        fontSize: 14,
        color: Colors.danger[500],
        marginTop: 16,
        textAlign: 'center',
        paddingHorizontal: 24,
    },
    errorPlaceholder: {
        height: 36,
    },
    keypad: {
        marginTop: 24,
        paddingHorizontal: 40,
    },
    keypadRow: {
        flexDirection: 'row',
        justifyContent: 'center',
        gap: 24,
    },
    key: {
        width: 72,
        height: 72,
        borderRadius: 36,
        backgroundColor: Colors.surface[50],
        justifyContent: 'center',
        alignItems: 'center',
        marginVertical: 8,
    },
    keyBiometric: {
        backgroundColor: Colors.primary[50],
    },
    keyPressed: {
        backgroundColor: Colors.surface[200],
        transform: [{ scale: 0.95 }],
    },
    keyDisabled: {
        backgroundColor: Colors.surface[100],
        opacity: 0.5,
    },
    keyEmpty: {
        width: 72,
        height: 72,
        marginVertical: 8,
    },
    keyText: {
        fontSize: 28,
        fontWeight: '600',
        color: Colors.surface[800],
    },
    keyTextDisabled: {
        color: Colors.surface[400],
    },
    biometricHint: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 16,
        gap: 8,
    },
    biometricHintText: {
        fontSize: 16,
        color: Colors.primary[500],
        fontWeight: '600',
    },
    forgotPinButton: {
        marginTop: 20,
        padding: 10,
    },
    forgotPinText: {
        fontSize: 14,
        color: Colors.surface[500],
        textDecorationLine: 'underline',
    },
});
