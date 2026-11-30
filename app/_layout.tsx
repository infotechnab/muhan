import { useEffect, useRef, useState } from 'react';
import { Alert } from 'react-native';
import { SplashScreen, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFrameworkReady } from '@/hooks/useFrameworkReady';
import { useWebKeyboard } from '@/hooks/useWebKeyboard';
import { AuthProvider } from '@/context/AuthContext';
import { QuizProvider } from '@/context/QuizContext';
import { ReporterProvider } from '@/context/ReporterContext';
import { OutboxProvider } from '@/context/OutboxContext';
import { AlertsProvider } from '@/context/AlertsContext';
import { useFonts } from 'expo-font';
import { useTranslation } from 'react-i18next';
import Colors from '@/constants/Colors';
import { HAS_SERVER } from '@/constants/ApiConfig';
import StartProblem from '@/components/StartProblem';
import { restoreLanguage } from '@/i18n';
import {
  dismissServerNotice,
  prepareServerData,
  readServerNotice,
  type ServerDataStatus,
} from '@/lib/serverData';

// Prevent the splash screen from auto-hiding before asset loading is complete
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  useFrameworkReady();
  useWebKeyboard();
  const { t } = useTranslation();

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

  // What was saved for another dashboard is deleted before anything loads it.
  const [serverData, setServerData] = useState<ServerDataStatus | null>(null);
  const [retrying, setRetrying] = useState(false);
  useEffect(() => {
    prepareServerData().then(setServerData);
  }, []);
  const retryServerData = () => {
    setRetrying(true);
    prepareServerData().then((status) => {
      setRetrying(false);
      setServerData(status);
    });
  };

  const ready = fontsLoaded && languageReady && serverData !== null;

  useEffect(() => {
    if (ready) {
      SplashScreen.hideAsync();
    }
  }, [ready]);

  // Says that unsent reports were deleted, at every start until OK is pressed.
  const noticeChecked = useRef(false);
  useEffect(() => {
    if (!ready || serverData !== 'ready' || noticeChecked.current) return;
    noticeChecked.current = true;
    readServerNotice().then((count) => {
      if (count === 0) return;
      const dismiss = () => void dismissServerNotice();
      Alert.alert(
        t('serverData.noticeTitle'),
        t('serverData.notice', { count }),
        [{ text: t('serverData.ok'), onPress: dismiss }],
        { onDismiss: dismiss },
      );
    });
  }, [ready, serverData, t]);

  if (!ready) {
    return null;
  }

  // Without the dashboard's address there is nothing to sign in to or send
  // reports to, so none of the app (or its requests) starts.
  if (!HAS_SERVER) {
    return (
      <>
        <StartProblem problem="setup" />
        <StatusBar style="dark" />
      </>
    );
  }

  if (serverData === 'failed') {
    return (
      <>
        <StartProblem
          problem="serverData"
          onRetry={retryServerData}
          retrying={retrying}
        />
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
