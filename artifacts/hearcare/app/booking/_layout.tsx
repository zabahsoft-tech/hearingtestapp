import { Stack } from 'expo-router';
import { useColors } from '@/hooks/useColors';

export default function BookingLayout() {
  const c = useColors();
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: c.card },
        headerTintColor: c.primary,
        headerTitleStyle: { fontFamily: 'Inter_600SemiBold', color: c.foreground },
        headerBackTitle: 'Back',
      }}
    >
      <Stack.Screen name="index" options={{ title: 'Choose Service' }} />
      <Stack.Screen name="audiologist" options={{ title: 'Choose Audiologist' }} />
      <Stack.Screen name="datetime" options={{ title: 'Date & Time' }} />
      <Stack.Screen name="confirm" options={{ title: 'Confirm Booking' }} />
    </Stack>
  );
}
