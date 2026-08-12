import { Stack } from 'expo-router';

export default function AdminLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="hospitals" />
      <Stack.Screen name="hospital-create" />
      <Stack.Screen name="hospital-edit" />
      <Stack.Screen name="users" />
      <Stack.Screen name="user-create" />
      <Stack.Screen name="user-edit" />
    </Stack>
  );
}
