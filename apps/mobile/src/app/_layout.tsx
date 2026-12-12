// One file per weight, so the app does not carry the weights it never uses.
import { Amiri_400Regular } from '@expo-google-fonts/amiri/400Regular';
import { BalooBhaijaan2_600SemiBold } from '@expo-google-fonts/baloo-bhaijaan-2/600SemiBold';
import { BalooBhaijaan2_700Bold } from '@expo-google-fonts/baloo-bhaijaan-2/700Bold';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { colors, fonts } from '../design/tokens';
import { LoadingScreen } from '../design/ui';
import { GameProvider, useGame } from '../state/game-context';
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
        <GameProvider>
          <RootNavigator />
        </GameProvider>
      </GuestProvider>
    </SafeAreaProvider>
  );
}

// Screens save progress as they open, so none may mount until the saved copy has
// loaded. Otherwise a cold start into a lesson overwrites it with an empty one.
function RootNavigator() {
  const { ready } = useGuest();
  const { ready: gameReady } = useGame();
  const [fontsLoaded, fontError] = useFonts({
    BalooBhaijaan2_600SemiBold,
    BalooBhaijaan2_700Bold,
    Amiri_400Regular,
  });
  // A missing font falls back to the system face; it must not block learning.
  if (!ready || !gameReady || (!fontsLoaded && !fontError)) return <LoadingScreen />;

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
      <Stack.Screen name="(tabs)" options={{ title: 'Sabilo', headerShown: false }} />
      <Stack.Screen name="lesson/[slug]" options={{ title: 'Lesson', headerShown: false }} />
      <Stack.Screen name="review" options={{ title: 'Review', headerShown: false }} />
      <Stack.Screen name="map" options={{ title: 'Map', headerShown: false }} />
      <Stack.Screen name="support" options={{ title: 'Support Sabilo' }} />
      <Stack.Screen name="dev-cast" options={{ title: 'Cast (development)' }} />
      <Stack.Screen name="dev-scenes" options={{ title: 'Scenes (development)' }} />
      <Stack.Screen name="dev-guides" options={{ title: 'Guides (development)' }} />
      <Stack.Screen
        name="answer/[id]"
        options={{ title: 'Written answer', headerBackTitle: 'Back' }}
      />
      <Stack.Screen
        name="practice/[slug]"
        options={{ title: 'Practice Guide', headerBackTitle: 'Back' }}
      />
    </Stack>
  );
}
