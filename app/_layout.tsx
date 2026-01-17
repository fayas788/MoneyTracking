import 'react-native-gesture-handler';
import React, { useEffect, useState } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View, ActivityIndicator, Text, Pressable } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { initDatabase } from '../services/database/schema';
import { useAuthStore } from '../stores/authStore';
import Colors from '../constants/Colors';
import '../global.css';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutes
      retry: 2,
    },
  },
});

function RootLayoutNav() {
  const [isDbReady, setIsDbReady] = useState(false);
  const { isLoading, checkAuthStatus } = useAuthStore();

  useEffect(() => {
    console.log('RootLayout: Starting initialization...');
    const init = async () => {
      try {
        console.log('RootLayout: Initializing database...');
        await initDatabase();
        console.log('RootLayout: Database initialized.');

        console.log('RootLayout: Checking auth status...');
        await checkAuthStatus();
        console.log('RootLayout: Auth status checked.');

        setIsDbReady(true);
      } catch (error) {
        console.error('RootLayout: Failed to initialize app:', error);
        setIsDbReady(true); // Continue anyway, errors will be handled per-screen
      }
    };
    init();
  }, []);

  if (!isDbReady || isLoading) {
    console.log(`RootLayout: Waiting - isDbReady: ${isDbReady}, isLoading: ${isLoading}`);
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: Colors.white }}>
        <ActivityIndicator size="large" color={Colors.primary[500]} />
      </View>
    );
  }

  console.log('RootLayout: Rendering stack...');

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
        contentStyle: { backgroundColor: Colors.surface[50] },
      }}
    >
      <Stack.Screen name="(auth)" options={{ headerShown: false }} />
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen
        name="borrow/add"
        options={{
          presentation: 'modal',
          animation: 'slide_from_bottom',
        }}
      />
      <Stack.Screen
        name="borrow/[id]"
        options={{
          animation: 'slide_from_right',
        }}
      />
      <Stack.Screen
        name="expense/add"
        options={{
          presentation: 'modal',
          animation: 'slide_from_bottom',
        }}
      />
    </Stack>
  );
}

function ErrorFallback({ error }: { error: Error }) {
  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20, backgroundColor: '#fff' }}>
      <Text style={{ fontSize: 20, fontWeight: 'bold', color: 'red', marginBottom: 10 }}>Something went wrong</Text>
      <Text style={{ fontSize: 16, textAlign: 'center' }}>{error.message}</Text>
      <Pressable
        onPress={() => window.location.reload()}
        style={{ marginTop: 20, padding: 10, backgroundColor: '#3B82F6', borderRadius: 5 }}
      >
        <Text style={{ color: '#fff' }}>Reload App</Text>
      </Pressable>
    </View>
  );
}

class ErrorBoundary extends React.Component<{ children: React.ReactNode }, { hasError: boolean, error: Error | null }> {
  constructor(props: any) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError && this.state.error) {
      return <ErrorFallback error={this.state.error} />;
    }
    return this.props.children;
  }
}

import { AlertProvider } from '../context/AlertContext';

export default function RootLayout() {
  return (
    <AlertProvider>
      <ErrorBoundary>
        <GestureHandlerRootView style={{ flex: 1 }}>
          <QueryClientProvider client={queryClient}>
            <StatusBar style="dark" />
            <RootLayoutNav />
          </QueryClientProvider>
        </GestureHandlerRootView>
      </ErrorBoundary>
    </AlertProvider>
  );
}
