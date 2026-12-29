import { createContext, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Platform, StyleSheet } from 'react-native';
import Animated, { FadeIn, ReduceMotion } from 'react-native-reanimated';

import type { CallState } from '../../modules/eject-call';
import { duration } from '../ui/motion';
import { useColors } from '../ui/theme';

export const WaitContext = createContext<ReturnType<typeof useDarkWait> | null>(null);

export function useDarkWait({ phase, inApp }: CallState) {
  // While a picker of the system is open: its touches do not reach us, and to hide the sheet under it
  // would close it.
  const [held, hold] = useState(false);
  const counting = Platform.OS === 'ios' && phase === 'countdown' && !held;
  const [mode, setMode] = useState<'off' | 'waiting' | 'dark'>('off');
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  // Keep a dark screen under the call while it fades in. Clear it on the way back.
  if (!counting && !inApp && mode !== 'off') setMode('off');

  const restart = useCallback(() => {
    clearTimeout(timer.current);
    setMode('waiting');
    timer.current = setTimeout(() => setMode('dark'), 5000);
  }, []);

  useEffect(() => {
    if (!counting) return;
    let pending = true;
    const changed = (enabled: boolean) => {
      pending = false;
      if (enabled) {
        clearTimeout(timer.current);
        setMode('off');
      } else {
        restart();
      }
    };
    const subscription = AccessibilityInfo.addEventListener('screenReaderChanged', changed);
    void AccessibilityInfo.isScreenReaderEnabled().then((enabled) => {
      if (pending) changed(enabled);
    });
    return () => {
      pending = false;
      subscription.remove();
      clearTimeout(timer.current);
    };
  }, [counting, restart]);

  const touch = counting && mode !== 'off' ? restart : undefined;
  const dark = mode === 'dark';
  const covered = dark || !!inApp || phase === 'inCall';
  return { dark, covered, touch, hold, waiting: counting && mode === 'waiting' };
}

type Props = { wait: ReturnType<typeof useDarkWait>; children: ReactNode };

export function DarkWait({ wait, children }: Props) {
  const colors = useColors();
  return (
    <WaitContext.Provider value={wait}>
      {children}
      {wait.dark && (
        <Animated.View
          testID="dark-wait"
          accessible
          accessibilityViewIsModal
          entering={FadeIn.duration(duration.swapPanel).reduceMotion(ReduceMotion.System)}
          style={[StyleSheet.absoluteFill, { backgroundColor: colors.cover, zIndex: 2 }]}
        />
      )}
    </WaitContext.Provider>
  );
}
