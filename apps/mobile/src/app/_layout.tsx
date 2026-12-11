import {
  BalooBhaijaan2_600SemiBold,
  BalooBhaijaan2_700Bold,
  useFonts,
} from '@expo-google-fonts/baloo-bhaijaan-2';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { colors, fonts } from '../design/tokens';
import { LoadingScreen } from '../design/ui';
import { GuestProvider } from '../state/guest';
import { useGuest } from '../state/guest-context';

// Keeps the tabs underneath a lesson or guide opened directly from a link, so
// the header and in-page back buttons always have somewhere to go.
export const unstable_settings = { anchor: '(tabs)' };

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <GuestProvider>
        <StatusBar style="dark" />
        <RootNavigator />
      </GuestProvider>
    </SafeAreaProvider>
  );
}

// Screens save progress as they open, so none may mount until the saved copy has
// loaded. Otherwise a cold start into a lesson overwrites it with an empty one.
function RootNavigator() {
  const { ready } = useGuest();
  const [fontsLoaded, fontError] = useFonts({
    BalooBhaijaan2_600SemiBold,
    BalooBhaijaan2_700Bold,
  });
  // A missing font falls back to the system face; it must not block learning.
  if (!ready || (!fontsLoaded && !fontError)) return <LoadingScreen />;

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.canvas },
        headerTintColor: colors.forest,
        headerTitleStyle: { fontFamily: fonts.display },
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
  );
}
