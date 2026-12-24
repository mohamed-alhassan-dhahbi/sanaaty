import {
  Poppins_400Regular,
  Poppins_500Medium,
  Poppins_600SemiBold,
  Poppins_700Bold,
  useFonts,
} from '@expo-google-fonts/poppins';
import { DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { colors } from '@/constants/theme';
import { ProximityProvider } from '@/providers/ProximityProvider';
import { SessionProvider } from '@/providers/SessionProvider';

void SplashScreen.preventAutoHideAsync();

const appTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: colors.primary,
    background: colors.background,
    card: colors.surface,
    text: colors.text,
    border: colors.border,
    notification: colors.violet,
  },
};

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Poppins_400Regular,
    Poppins_500Medium,
    Poppins_600SemiBold,
    Poppins_700Bold,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      void SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
    <SafeAreaProvider>
      <ThemeProvider value={appTheme}>
        <SessionProvider>
          <ProximityProvider>
            <StatusBar style="dark" />
            <Stack
              screenOptions={{
                headerShown: false,
                contentStyle: { backgroundColor: colors.background },
              }}
            >
              <Stack.Screen name="(tabs)" />
              <Stack.Screen name="connexion" />
              <Stack.Screen name="services" />
              <Stack.Screen name="produits/[productId]" />
              <Stack.Screen name="artisans/[artisanId]" />
              <Stack.Screen name="boutiques/index" />
              <Stack.Screen name="boutiques/[shopId]" />
              <Stack.Screen name="espace/profil" />
              <Stack.Screen name="espace/favoris" />
              <Stack.Screen name="espace/demandes" />
            </Stack>
          </ProximityProvider>
        </SessionProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
