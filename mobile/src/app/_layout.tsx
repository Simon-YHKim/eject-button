import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect, useRef } from 'react';
import { Appearance, AppState, View } from 'react-native';

import { showInterstitialAfterCall } from '../services/ads';
import { maybeAskForReview } from '../services/growth';
import { useAppServices } from '../services/start';
import { useCallState } from '../state/call';
import { useCallProfile } from '../state/profile';
import { getSettings, useSettings } from '../state/settings';
import { useColors, useIsDark } from '../ui/theme';

/** Set to false to never show a full-screen ad after a call. */
const SHOW_AD_AFTER_CALL = true;

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const colors = useColors();
  const isDark = useIsDark();
  const { introSeen, theme } = useSettings();

  useCallProfile();
  useAppServices();
  useAfterCall();
  useReviewRequest();

  // The keyboard, system dialogs and the space behind the app follow the chosen theme too.
  useEffect(() => Appearance.setColorScheme(theme === 'system' ? 'auto' : theme), [theme]);
  useEffect(() => void SystemUI.setBackgroundColorAsync(colors.bg), [colors.bg]);

  return (
    <View
      style={{ flex: 1, backgroundColor: colors.bg }}
      onLayout={() => void SplashScreen.hideAsync()}
    >
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
        <Stack.Protected guard={introSeen} redirectTo="intro">
          <Stack.Screen name="index" />
        </Stack.Protected>
        <Stack.Protected guard={!introSeen} redirectTo="index">
          <Stack.Screen name="intro" options={{ animation: 'fade' }} />
        </Stack.Protected>
      </Stack>
    </View>
  );
}

/** The demo call of the intro is not followed by an ad. */
function useAfterCall() {
  const { phase } = useCallState();
  const answered = useRef(false);
  useEffect(() => {
    if (phase === 'inCall') answered.current = getSettings().introSeen;
    if (phase !== 'idle' || !answered.current) return;
    answered.current = false;
    if (SHOW_AD_AFTER_CALL && AppState.currentState === 'active') void showInterstitialAfterCall();
  }, [phase]);
}

function useReviewRequest() {
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void maybeAskForReview();
    });
    return () => subscription.remove();
  }, []);
}
