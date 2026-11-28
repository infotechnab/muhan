import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFrameworkReady } from '@/hooks/useFrameworkReady';
import { AuthProvider } from '@/context/AuthContext';
import { QuizProvider } from '@/context/QuizContext';
import { useFonts } from 'expo-font';
import { SplashScreen } from 'expo-router';
import Colors from '@/constants/Colors';

// Prevent the splash screen from auto-hiding before asset loading is complete
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  useFrameworkReady();

  const [fontsLoaded] = useFonts({
    // Mukta covers both English and Nepali (Devanagari) text.
    'Mukta-Regular': require('@/assets/fonts/Mukta-Regular.ttf'),
    'Mukta-Medium': require('@/assets/fonts/Mukta-Medium.ttf'),
    'Mukta-SemiBold': require('@/assets/fonts/Mukta-SemiBold.ttf'),
    'Mukta-Bold': require('@/assets/fonts/Mukta-Bold.ttf'),
  });

  useEffect(() => {
    if (fontsLoaded) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded]);

  if (!fontsLoaded) {
    return null;
  }

  return (
    <AuthProvider>
      <QuizProvider>
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: Colors.ground } }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="login" />
          <Stack.Screen name="game" />
          <Stack.Screen name="results" />
          <Stack.Screen name="+not-found" />
        </Stack>
        <StatusBar style="auto" />
      </QuizProvider>
    </AuthProvider>
  );
}