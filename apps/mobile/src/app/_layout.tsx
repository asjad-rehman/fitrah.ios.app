import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { colors } from '../design/tokens';
import { GuestProvider } from '../state/guest';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <GuestProvider>
        <StatusBar style="dark" />
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: colors.canvas },
            headerTintColor: colors.forest,
            headerTitleStyle: { fontWeight: '700' },
            headerShadowVisible: false,
            contentStyle: { backgroundColor: colors.canvas },
          }}
        >
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen
            name="lesson/[slug]"
            options={{ title: 'Lesson', headerBackTitle: 'Journey' }}
          />
          <Stack.Screen
            name="practice/[slug]"
            options={{ title: 'Practice Guide', headerBackTitle: 'Practice' }}
          />
        </Stack>
      </GuestProvider>
    </SafeAreaProvider>
  );
}
