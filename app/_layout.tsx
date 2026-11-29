import { useEffect, useState } from 'react';
import { SplashScreen, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFrameworkReady } from '@/hooks/useFrameworkReady';
import { AuthProvider } from '@/context/AuthContext';
import { QuizProvider } from '@/context/QuizContext';
import { ReporterProvider } from '@/context/ReporterContext';
import { OutboxProvider } from '@/context/OutboxContext';
import { AlertsProvider } from '@/context/AlertsContext';
import { useFonts } from 'expo-font';
import Colors from '@/constants/Colors';
import { HAS_SERVER } from '@/constants/ApiConfig';
import SetupNeeded from '@/components/SetupNeeded';
import { restoreLanguage } from '@/i18n';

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

  // Wait for the saved language so the first screen isn't shown in the wrong one.
  const [languageReady, setLanguageReady] = useState(false);
  useEffect(() => {
    restoreLanguage().finally(() => setLanguageReady(true));
  }, []);

  const ready = fontsLoaded && languageReady;

  useEffect(() => {
    if (ready) {
      SplashScreen.hideAsync();
    }
  }, [ready]);

  if (!ready) {
    return null;
  }

  // Without the dashboard's address there is nothing to sign in to or send
  // reports to, so none of the app (or its requests) starts.
  if (!HAS_SERVER) {
    return (
      <>
        <SetupNeeded />
        <StatusBar style="dark" />
      </>
    );
  }

  return (
    <AuthProvider>
      <ReporterProvider>
        <OutboxProvider>
          <AlertsProvider>
            <QuizProvider>
              <Stack
                screenOptions={{
                  headerShown: false,
                  contentStyle: { backgroundColor: Colors.ground },
                }}
              >
                <Stack.Screen name="(tabs)" />
                <Stack.Screen name="login" />
                <Stack.Screen name="oauthredirect" />
                <Stack.Screen name="game" />
                <Stack.Screen name="results" />
                <Stack.Screen name="article/[id]" />
                <Stack.Screen name="phone/index" />
                <Stack.Screen name="phone/register" />
                <Stack.Screen name="phone/verify" />
                <Stack.Screen name="report/sighting" />
                <Stack.Screen name="report/conflict" />
                <Stack.Screen name="report/mine" />
                <Stack.Screen name="journal" />
                <Stack.Screen name="membership" />
                <Stack.Screen name="profile/edit" />
                <Stack.Screen name="people/index" />
                <Stack.Screen name="people/[id]" />
                <Stack.Screen name="community/[id]" />
                <Stack.Screen name="community/new" />
                <Stack.Screen name="community/mine" />
                <Stack.Screen name="+not-found" />
              </Stack>
              <StatusBar style="auto" />
            </QuizProvider>
          </AlertsProvider>
        </OutboxProvider>
      </ReporterProvider>
    </AuthProvider>
  );
}
