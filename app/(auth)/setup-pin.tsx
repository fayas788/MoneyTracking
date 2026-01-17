import React, { useState, useRef } from 'react';
import {
    View,
    Text,
    StyleSheet,
    Pressable,
    Animated,
    Vibration,
    Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Delete, Check, Shield, ArrowLeft } from 'lucide-react-native';
import { useAuthStore } from '../../stores/authStore';
import Colors from '../../constants/Colors';

const PIN_LENGTH = 6;

export default function SetupPinScreen() {
    const router = useRouter();
    const params = useLocalSearchParams();
    console.log('SetupPin Params:', params);
    const isChangeMode = params.isChangeMode === 'true';
    const { setPin, verifyPin } = useAuthStore();

    const [step, setStep] = useState<'verify' | 'create' | 'confirm'>(isChangeMode ? 'verify' : 'create');
    const [pin, setLocalPin] = useState('');
    const [confirmPin, setConfirmPin] = useState('');
    const [oldPin, setOldPin] = useState('');
    const [error, setError] = useState('');

    const shakeAnimation = useRef(new Animated.Value(0)).current;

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
        let currentInput = '';
        if (step === 'verify') currentInput = oldPin;
        else if (step === 'create') currentInput = pin;
        else currentInput = confirmPin;

        if (currentInput.length >= PIN_LENGTH) return;

        const newInput = currentInput + num;

        if (step === 'verify') {
            setOldPin(newInput);
            if (newInput.length === PIN_LENGTH) {
                const isValid = await verifyPin(newInput);
                if (isValid) {
                    setOldPin('');
                    setStep('create');
                } else {
                    setError('Incorrect PIN');
                    shake();
                    setTimeout(() => {
                        setOldPin('');
                        setError('');
                    }, 1000);
                }
            }
        } else if (step === 'create') {
            setLocalPin(newInput);
            if (newInput.length === PIN_LENGTH) {
                setTimeout(() => {
                    setStep('confirm');
                }, 200);
            }
        } else if (step === 'confirm') {
            setConfirmPin(newInput);
            if (newInput.length === PIN_LENGTH) {
                if (newInput === pin) {
                    // PINs match - save and navigate
                    try {
                        await setPin(newInput);
                        if (isChangeMode) {
                            Alert.alert('Success', 'PIN changed successfully', [
                                { text: 'OK', onPress: () => router.back() }
                            ]);
                        } else {
                            router.replace('/(tabs)');
                        }
                    } catch (err) {
                        setError('Failed to set PIN. Please try again.');
                        shake();
                    }
                } else {
                    // PINs don't match
                    setError('PINs do not match. Try again.');
                    shake();
                    setTimeout(() => {
                        setConfirmPin('');
                        setError('');
                    }, 1000);
                }
            }
        }
    };

    const handleBackspace = () => {
        if (step === 'verify') setOldPin(oldPin.slice(0, -1));
        else if (step === 'create') setLocalPin(pin.slice(0, -1));
        else setConfirmPin(confirmPin.slice(0, -1));

        setError('');
    };

    const getCurrentInput = () => {
        if (step === 'verify') return oldPin;
        if (step === 'create') return pin;
        return confirmPin;
    };

    const renderDots = () => {
        const currentInput = getCurrentInput();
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
                            index < currentInput.length && styles.dotFilled,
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
            ['', '0', 'backspace'],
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
                                        style={({ pressed }) => [
                                            styles.key,
                                            pressed && styles.keyPressed,
                                        ]}
                                    >
                                        <Delete size={24} color={Colors.surface[700]} />
                                    </Pressable>
                                );
                            }

                            return (
                                <Pressable
                                    key={keyIndex}
                                    onPress={() => handleNumberPress(key)}
                                    style={({ pressed }) => [
                                        styles.key,
                                        pressed && styles.keyPressed,
                                    ]}
                                >
                                    <Text style={styles.keyText}>{key}</Text>
                                </Pressable>
                            );
                        })}
                    </View>
                ))}
            </View>
        );
    };

    const getTitle = () => {
        if (step === 'verify') return 'Enter Current PIN';
        if (step === 'create') return isChangeMode ? 'Enter New PIN' : 'Create a PIN';
        return 'Confirm New PIN';
    };

    const getSubtitle = () => {
        if (step === 'verify') return 'Verify your identity to continue';
        if (step === 'create') return 'Set a 6-digit PIN to secure your data';
        return 'Enter your PIN again to confirm';
    };

    return (
        <SafeAreaView style={styles.container}>
            <LinearGradient
                colors={[Colors.primary[50], Colors.white]}
                style={styles.header}
            >
                {isChangeMode && (
                    <Pressable onPress={() => router.back()} style={{ position: 'absolute', top: 50, left: 20 }}>
                        <ArrowLeft size={24} color={Colors.primary[500]} />
                    </Pressable>
                )}
                <View style={styles.iconContainer}>
                    <Shield size={32} color={Colors.primary[500]} />
                </View>
                <Text style={styles.title}>{getTitle()}</Text>
                <Text style={styles.subtitle}>{getSubtitle()}</Text>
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

            {step !== 'verify' && (
                <Pressable
                    onPress={() => {
                        setStep('create');
                        setConfirmPin('');
                        setLocalPin('');
                        setError('');
                    }}
                    style={styles.resetButton}
                >
                    <Text style={styles.resetText}>Start Over</Text>
                </Pressable>
            )}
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
        height: 20,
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
    keyPressed: {
        backgroundColor: Colors.surface[200],
        transform: [{ scale: 0.95 }],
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
    resetButton: {
        paddingVertical: 16,
        alignItems: 'center',
    },
    resetText: {
        fontSize: 16,
        color: Colors.primary[500],
        fontWeight: '600',
    },
});
