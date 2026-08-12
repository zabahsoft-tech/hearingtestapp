import React, { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from '@expo-google-fonts/inter';
import { Stack, useRouter, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { AdminProvider } from '@/context/AdminContext';
import { AppointmentProvider } from '@/context/AppointmentContext';
import { ScreeningProvider } from '@/context/ScreeningContext';

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient();

function AuthGuard() {
  const { user, isLoading } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;

    const inAuthGroup = segments[0] === '(auth)';
    const inOnboarding = segments[0] === 'onboarding';
    const inAdminGroup = segments[0] === '(admin)';
    const onChangePassword = segments[0] === '(auth)' && segments[1] === 'change-password';
    const role = user?.role ?? 'patient';

    if (!user && !inAuthGroup && !inOnboarding) {
      router.replace('/(auth)');
    } else if (user) {
      // Force password change before proceeding
      if (user.requiresPasswordChange && !onChangePassword) {
        router.replace('/(auth)/change-password');
        return;
      }

      if (role === 'super_admin') {
        // Super admin → admin dashboard
        if (!inAdminGroup) router.replace('/(admin)');
      } else {
        // All other authenticated users → patient-facing tabs
        if (inAuthGroup || inOnboarding || inAdminGroup) {
          router.replace('/(tabs)');
        }
      }
    }
  }, [user, isLoading, segments]);

  // Show a full-screen spinner while the session is being restored from storage
  if (isLoading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F0F4F8' }}>
        <ActivityIndicator size="large" color="#1A3F6F" />
      </View>
    );
  }

  return (
    <Stack screenOptions={{ headerBackTitle: 'Back' }}>
      <Stack.Screen name="onboarding" options={{ headerShown: false, gestureEnabled: false }} />
      <Stack.Screen name="(auth)" options={{ headerShown: false, gestureEnabled: false }} />
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="(admin)" options={{ headerShown: false }} />
      <Stack.Screen name="booking" options={{ headerShown: false, presentation: 'modal' }} />
      <Stack.Screen name="screening" options={{ headerShown: false, presentation: 'modal' }} />
      <Stack.Screen name="hospital" options={{ headerShown: false }} />
    </Stack>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) return null;

  return (
    <SafeAreaProvider>
      <ErrorBoundary>
        <QueryClientProvider client={queryClient}>
          <GestureHandlerRootView style={{ flex: 1 }}>
            <KeyboardProvider>
              <AuthProvider>
                <AdminProvider>
                  <AppointmentProvider>
                    <ScreeningProvider>
                      <AuthGuard />
                    </ScreeningProvider>
                  </AppointmentProvider>
                </AdminProvider>
              </AuthProvider>
            </KeyboardProvider>
          </GestureHandlerRootView>
        </QueryClientProvider>
      </ErrorBoundary>
    </SafeAreaProvider>
  );
}
