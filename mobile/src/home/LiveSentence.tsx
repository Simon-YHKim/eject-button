import { useEffect, useRef } from 'react';
import { AccessibilityInfo, Platform, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut, ReduceMotion } from 'react-native-reanimated';

import type { CallState } from '../../modules/eject-call';
import { useT, type Translate } from '../i18n';
import { useCallState } from '../state/call';
import { useCallers } from '../state/profile';
import { useSettings } from '../state/settings';
import { AppText } from '../ui/components';
import { duration } from '../ui/motion';
import { formatDelay, useSecondsUntil } from './time';

/** What will happen, in one sentence. `seconds` = the chosen delay, or what is left of it. */
export function sentence(
  { phase, trigger }: CallState,
  name: string,
  seconds: number,
  t: Translate,
): string {
  if (phase === 'armed') {
    const key = trigger === 'volume' ? 'sentenceVolume' : 'sentenceShake';
    return seconds === 0
      ? t(key, { name })
      : t(`${key}Delay`, { name, time: formatDelay(seconds, t) });
  }
  if (phase === 'ringing' || phase === 'inCall') return t('sentenceRinging', { name });
  if (seconds === 0) return t('sentenceNow', { name });
  return t('sentenceDelay', { name, time: formatDelay(seconds, t) });
}

/** Says what will happen. A screen reader hears it once per change, not every second. */
export function LiveSentence() {
  const t = useT();
  const call = useCallState();
  const { selected } = useCallers();
  const { delaySeconds } = useSettings();
  const left = useSecondsUntil(call.firesAt);

  const spoken = sentence(call, selected.name, delaySeconds, t);
  const shown = call.phase === 'countdown' ? sentence(call, selected.name, left, t) : spoken;

  // iOS has no live regions, and a countdown starts with the same words that were there before.
  const heard = useRef(`${call.phase}${spoken}`);
  useEffect(() => {
    const now = `${call.phase}${spoken}`;
    if (heard.current === now) return;
    heard.current = now;
    if (!call.inApp && (Platform.OS === 'ios' || call.phase === 'countdown')) {
      AccessibilityInfo.announceForAccessibility(spoken);
    }
  }, [call.phase, call.inApp, spoken]);

  return (
    <View
      accessible
      accessibilityRole="text"
      accessibilityLiveRegion="polite"
      accessibilityLabel={spoken}
      style={styles.place}
    >
      <Animated.View
        key={spoken}
        entering={FadeIn.duration(duration.swapText).reduceMotion(ReduceMotion.Never)}
        exiting={FadeOut.duration(duration.swapText).reduceMotion(ReduceMotion.Never)}
        importantForAccessibility="no-hide-descendants"
      >
        <AppText variant="sentence" tabular style={styles.text}>
          {shown}
        </AppText>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  place: { minHeight: 28 },
  text: { textAlign: 'center' },
});
