import { useEffect } from 'react';
import { AccessibilityInfo, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut, ReduceMotion } from 'react-native-reanimated';

import { announceOnIos } from '../ui/announce';
import { AppText, Press } from '../ui/components';
import { duration } from '../ui/motion';
import { radius, space, useColors } from '../ui/theme';

export type NoticeContent = {
  text: string;
  action?: { label: string; onPress: () => void };
};

/** A short message at the bottom that goes away by itself. */
export function Notice({ content, onClose }: { content: NoticeContent; onClose: () => void }) {
  const colors = useColors();
  const { text, action } = content;

  useEffect(() => {
    announceOnIos(content.text);
    let timer: ReturnType<typeof setTimeout> | undefined;
    let isGone = false;
    void AccessibilityInfo.isScreenReaderEnabled().then((hasReader) => {
      if (!isGone) timer = setTimeout(onClose, hasReader ? 30_000 : 6000);
    });
    return () => {
      isGone = true;
      clearTimeout(timer);
    };
    // `onClose` is new in every render and must not restart the clock.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [content]);

  return (
    <Animated.View
      entering={FadeIn.duration(duration.swapPanel).reduceMotion(ReduceMotion.Never)}
      exiting={FadeOut.duration(duration.swapPanel).reduceMotion(ReduceMotion.Never)}
      pointerEvents="box-none"
      style={styles.place}
    >
      <View style={[styles.box, { backgroundColor: colors.text }]}>
        <AppText variant="label" color="bg" accessibilityLiveRegion="polite" style={styles.text}>
          {text}
        </AppText>
        {action && (
          <Press
            onPress={() => {
              action.onPress();
              onClose();
            }}
            style={styles.action}
          >
            <AppText variant="label" color="bg" style={styles.underlined}>
              {action.label}
            </AppText>
          </Press>
        )}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  place: {
    position: 'absolute',
    left: space.l,
    right: space.l,
    bottom: space.l,
    alignItems: 'center',
  },
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    maxWidth: 528,
    minHeight: 48,
    borderRadius: radius.card,
    paddingHorizontal: space.l,
  },
  text: { flexShrink: 1, paddingVertical: space.m },
  action: { justifyContent: 'center', alignItems: 'center', paddingLeft: space.l },
  underlined: { textDecorationLine: 'underline' },
});
