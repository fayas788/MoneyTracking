import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { Wallet, TrendingUp, Shield } from 'lucide-react-native';
import { useAuthStore } from '../../stores/authStore';
import Colors from '../../constants/Colors';

const { width, height } = Dimensions.get('window');

export default function SplashScreen() {
    const router = useRouter();
    const { isPinSet, isBiometricEnabled, authenticateWithBiometric } = useAuthStore();

    const logoScale = useRef(new Animated.Value(0.3)).current;
    const logoOpacity = useRef(new Animated.Value(0)).current;
    const textOpacity = useRef(new Animated.Value(0)).current;
    const subtitleOpacity = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        // Animate logo
        Animated.sequence([
            Animated.parallel([
                Animated.spring(logoScale, {
                    toValue: 1,
                    friction: 5,
                    tension: 40,
                    useNativeDriver: true,
                }),
                Animated.timing(logoOpacity, {
                    toValue: 1,
                    duration: 600,
                    useNativeDriver: true,
                }),
            ]),
            Animated.timing(textOpacity, {
                toValue: 1,
                duration: 400,
                useNativeDriver: true,
            }),
            Animated.timing(subtitleOpacity, {
                toValue: 1,
                duration: 300,
                useNativeDriver: true,
            }),
        ]).start();

        // Navigate after animation
        const timer = setTimeout(async () => {
            if (!isPinSet) {
                router.replace('/(auth)/setup-pin');
            } else if (isBiometricEnabled) {
                const success = await authenticateWithBiometric();
                if (success) {
                    router.replace('/(tabs)');
                } else {
                    router.replace('/(auth)/login');
                }
            } else {
                router.replace('/(auth)/login');
            }
        }, 2500);

        return () => clearTimeout(timer);
    }, [isPinSet, isBiometricEnabled]);

    return (
        <LinearGradient
            colors={[Colors.primary[600], Colors.primary[700], Colors.primary[800]]}
            style={styles.container}
        >
            {/* Background decorations */}
            <View style={styles.decoration1} />
            <View style={styles.decoration2} />
            <View style={styles.decoration3} />

            {/* Logo */}
            <Animated.View
                style={[
                    styles.logoContainer,
                    {
                        transform: [{ scale: logoScale }],
                        opacity: logoOpacity,
                    },
                ]}
            >
                <View style={styles.logoInner}>
                    <Wallet size={48} color={Colors.primary[600]} strokeWidth={2.5} />
                </View>
                <View style={styles.logoAccent1}>
                    <TrendingUp size={20} color={Colors.success[500]} />
                </View>
                <View style={styles.logoAccent2}>
                    <Shield size={16} color={Colors.warning[500]} />
                </View>
            </Animated.View>

            {/* App Name */}
            <Animated.Text style={[styles.appName, { opacity: textOpacity }]}>
                MoneyTrack
            </Animated.Text>

            <Animated.Text style={[styles.subtitle, { opacity: subtitleOpacity }]}>
                Track • Manage • Grow
            </Animated.Text>

            {/* Loading indicator */}
            <View style={styles.loadingContainer}>
                <View style={styles.loadingDot} />
                <View style={[styles.loadingDot, styles.loadingDotMiddle]} />
                <View style={styles.loadingDot} />
            </View>
        </LinearGradient>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    decoration1: {
        position: 'absolute',
        top: -100,
        right: -100,
        width: 300,
        height: 300,
        borderRadius: 150,
        backgroundColor: 'rgba(255, 255, 255, 0.05)',
    },
    decoration2: {
        position: 'absolute',
        bottom: -50,
        left: -50,
        width: 200,
        height: 200,
        borderRadius: 100,
        backgroundColor: 'rgba(255, 255, 255, 0.03)',
    },
    decoration3: {
        position: 'absolute',
        top: height * 0.3,
        left: -30,
        width: 100,
        height: 100,
        borderRadius: 50,
        backgroundColor: 'rgba(255, 255, 255, 0.04)',
    },
    logoContainer: {
        width: 120,
        height: 120,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 24,
    },
    logoInner: {
        width: 100,
        height: 100,
        borderRadius: 30,
        backgroundColor: Colors.white,
        justifyContent: 'center',
        alignItems: 'center',
        elevation: 10,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.3,
        shadowRadius: 20,
    },
    logoAccent1: {
        position: 'absolute',
        top: -5,
        right: -5,
        width: 40,
        height: 40,
        borderRadius: 12,
        backgroundColor: Colors.white,
        justifyContent: 'center',
        alignItems: 'center',
        elevation: 5,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15,
        shadowRadius: 8,
    },
    logoAccent2: {
        position: 'absolute',
        bottom: 0,
        left: -5,
        width: 32,
        height: 32,
        borderRadius: 10,
        backgroundColor: Colors.white,
        justifyContent: 'center',
        alignItems: 'center',
        elevation: 5,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15,
        shadowRadius: 8,
    },
    appName: {
        fontSize: 36,
        fontWeight: '800',
        color: Colors.white,
        letterSpacing: -1,
    },
    subtitle: {
        fontSize: 16,
        color: 'rgba(255, 255, 255, 0.8)',
        marginTop: 8,
        letterSpacing: 2,
    },
    loadingContainer: {
        flexDirection: 'row',
        position: 'absolute',
        bottom: 80,
        gap: 8,
    },
    loadingDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: 'rgba(255, 255, 255, 0.4)',
    },
    loadingDotMiddle: {
        backgroundColor: 'rgba(255, 255, 255, 0.8)',
    },
});
