import { Stack } from 'expo-router';
import { useColors } from '@/hooks/useColors';

export default function ScreeningLayout() {
  const c = useColors();
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: c.card },
        headerTintColor: c.primary,
        headerTitleStyle: { fontFamily: 'Inter_600SemiBold', color: c.foreground },
        headerBackTitle: 'Back',
        gestureEnabled: false,
      }}
    >
      <Stack.Screen name="index" options={{ title: 'Safety & Consent', headerLeft: () => null }} />
      <Stack.Screen name="setup" options={{ title: 'Equipment Check', headerLeft: () => null }} />
      <Stack.Screen name="test" options={{ title: 'Hearing Screening', headerLeft: () => null, gestureEnabled: false }} />
      <Stack.Screen name="results" options={{ title: 'Screening Results', headerLeft: () => null }} />
    </Stack>
  );
}
