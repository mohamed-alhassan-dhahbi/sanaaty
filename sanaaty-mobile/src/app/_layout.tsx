import {
  Poppins_400Regular,
  Poppins_500Medium,
  Poppins_600SemiBold,
  Poppins_700Bold,
  useFonts,
} from '@expo-google-fonts/poppins';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ProximityProvider } from '@/providers/ProximityProvider';
import { SessionProvider } from '@/providers/SessionProvider';
import { ThemeModeProvider, useAppTheme } from '@/providers/ThemeProvider';

void SplashScreen.preventAutoHideAsync();

function ThemedNavigator() {
  const { isDark, colors } = useAppTheme();
  const baseTheme = isDark ? DarkTheme : DefaultTheme;
  const appTheme = {
    ...baseTheme,
    colors: {
      ...baseTheme.colors,
      primary: colors.primary,
      background: colors.background,
      card: colors.surface,
      text: colors.text,
      border: colors.border,
      notification: colors.violet,
    },
  };

  return (
    <ThemeProvider value={appTheme}>
      <SessionProvider>
        <ProximityProvider>
          <StatusBar style={isDark ? 'light' : 'dark'} />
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
            <Stack.Screen name="espace/notifications" />
          </Stack>
        </ProximityProvider>
      </SessionProvider>
    </ThemeProvider>
  );
}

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
      <ThemeModeProvider>
        <ThemedNavigator />
      </ThemeModeProvider>
    </SafeAreaProvider>
  );
}
