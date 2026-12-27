import { NavigationBar } from 'expo-navigation-bar';
import { Stack, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect, useRef } from 'react';
import { Appearance, AppState, Platform, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { DarkWait, useDarkWait } from '../home/DarkWait';
import { showInterstitialAfterCall } from '../services/ads';
import { maybeAskForReview } from '../services/growth';
import { useAppServices } from '../services/start';
import { useCallState } from '../state/call';
import { useCallProfile } from '../state/profile';
import { getSettings, useSettings } from '../state/settings';
import { leaveSplash, returnToSplash } from '../ui/splash';
import { useColors, useIsDark } from '../ui/theme';

/** Set to false to never show a full-screen ad after a call. */
const SHOW_AD_AFTER_CALL = true;
/** On Android the call covers the app, which comes back a moment after the call ended. */
const TIME_TO_COME_BACK = 3000;

export default function RootLayout() {
  const colors = useColors();
  const isDark = useIsDark();
  const { introSeen, theme } = useSettings();
  const call = useCallState();
  const showCall = call.phase === 'inCall' || !!call.inApp;
  const wait = useDarkWait(call);
  const reducedMotion = useReducedMotion();

  useCallProfile();
  useAppServices();
  useAfterCall();
  useCallScreen(showCall);
  useReviewRequest();

  useEffect(() => returnToSplash, []);

  // The keyboard, system dialogs and the space behind the app follow the chosen theme too.
  useEffect(() => Appearance.setColorScheme(theme === 'system' ? 'auto' : theme), [theme]);
  useEffect(() => void SystemUI.setBackgroundColorAsync(colors.bg), [colors.bg]);

  return (
    <View
      style={{ flex: 1, backgroundColor: colors.bg }}
      onLayout={leaveSplash}
      onTouchStart={wait.touch}
      onTouchMove={wait.touch}
      onTouchEnd={wait.touch}
    >
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <NavigationBar style={isDark ? 'light' : 'dark'} />
      <Stack
        screenLayout={({ route, children }) =>
          Platform.OS === 'ios' && route.name !== 'call' ? (
            <DarkWait wait={wait}>{children}</DarkWait>
          ) : (
            children
          )
        }
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.bg },
          statusBarHidden: Platform.OS === 'ios' ? wait.dark : undefined,
          autoHideHomeIndicator: wait.dark,
          // On iOS each screen decides, and `StatusBar` only counts while a sheet is open.
          statusBarStyle: Platform.OS === 'ios' ? (isDark ? 'light' : 'dark') : undefined,
        }}
      >
        <Stack.Protected guard={introSeen} redirectTo="intro">
          <Stack.Screen name="index" />
        </Stack.Protected>
        <Stack.Protected guard={!introSeen} redirectTo="index">
          <Stack.Screen name="intro" options={{ animation: 'fade' }} />
        </Stack.Protected>
        <Stack.Protected guard={showCall}>
          <Stack.Screen
            name="call"
            options={{
              animation: reducedMotion ? 'none' : 'fade',
              gestureEnabled: false,
              contentStyle: { backgroundColor: colors.cover },
              statusBarStyle: 'light',
              statusBarHidden: call.phase === 'ringing',
              autoHideHomeIndicator: true,
            }}
          />
        </Stack.Protected>
      </Stack>
    </View>
  );
}

/** The demo call of the intro is not followed by an ad. */
function useAfterCall() {
  const { phase } = useCallState();
  const answered = useRef(false);
  const cameFromElsewhere = useRef(false);
  useEffect(() => {
    // iOS opens the app when the user answers in another one. An ad there would be over that app.
    if (phase === 'ringing') {
      cameFromElsewhere.current = Platform.OS === 'ios' && AppState.currentState === 'background';
    }
    if (phase === 'inCall') {
      answered.current = getSettings().introSeen && !cameFromElsewhere.current;
    }
    // A tap on "Turn off" makes the phase idle later, and that is no moment for an ad.
    if (phase === 'armed') answered.current = false;
    if (phase !== 'idle' || !answered.current) return;
    answered.current = false;
    if (!SHOW_AD_AFTER_CALL) return;
    if (AppState.currentState === 'active') {
      void showInterstitialAfterCall();
      return;
    }
    const endedAt = Date.now();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') return;
      subscription.remove();
      // Later the user did something else in between, and an ad would only surprise. A timer cannot
      // tell, because it stands still while the app is in the background.
      if (Date.now() - endedAt <= TIME_TO_COME_BACK) void showInterstitialAfterCall();
    });
    return () => subscription.remove();
  }, [phase]);
}

/** Android draws the call itself. On iOS answering in the app keeps the same route. */
function useCallScreen(show: boolean) {
  // Unlike the global `router`, this one also works when a call runs before the first render.
  const router = useRouter();
  useEffect(() => {
    if (Platform.OS === 'ios' && show) router.navigate('/call');
  }, [show, router]);
}

function useReviewRequest() {
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void maybeAskForReview();
    });
    return () => subscription.remove();
  }, []);
}
