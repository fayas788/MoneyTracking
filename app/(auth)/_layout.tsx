import React, { useEffect } from 'react';
import { Redirect, Stack } from 'expo-router';
import { useAuthStore } from '../../stores/authStore';

export default function AuthLayout() {
    const { isAuthenticated, isPinSet, isFirstLaunch } = useAuthStore();

    // If user is authenticated, redirect to main app
    if (isAuthenticated) {
        return <Redirect href="/(tabs)" />;
    }

    return (
        <Stack
            screenOptions={{
                headerShown: false,
                animation: 'fade',
                contentStyle: { backgroundColor: '#FFFFFF' },
            }}
        >
            <Stack.Screen name="index" />
            <Stack.Screen name="setup-pin" />
            <Stack.Screen name="login" />
        </Stack>
    );
}
