import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GuestProvider } from '../state/guest';

export default function RootLayout() {
  return (
    <GuestProvider>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#F8F5ED' } }} />
    </GuestProvider>
  );
}
