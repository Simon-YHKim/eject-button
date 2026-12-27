import { StyleSheet } from 'react-native';
import Animated, {
  interpolateColor,
  ReduceMotion,
  useAnimatedStyle,
  useDerivedValue,
  withTiming,
} from 'react-native-reanimated';

import { duration, ease } from '../motion';
import { radius, useColors } from '../theme';

const THUMB = 20;
const PADDING = 4;
const TRAVEL = 20;

/**
 * Only the picture of a switch, the row around it takes the taps. The one of React Native draws a
 * white thumb that is wider than its track on Android, which disappears on a white card.
 */
export function Toggle({ value }: { value: boolean }) {
  const colors = useColors();
  const on = useDerivedValue(() =>
    withTiming(value ? 1 : 0, {
      duration: duration.select,
      easing: ease,
      reduceMotion: ReduceMotion.System,
    }),
  );
  const track = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(on.value, [0, 1], [colors.fill, colors.selected]),
    borderColor: interpolateColor(on.value, [0, 1], [colors.muted, colors.selected]),
  }));
  const thumb = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(on.value, [0, 1], [colors.muted, colors.onAccent]),
    transform: [{ translateX: on.value * TRAVEL }, { scale: 0.8 + 0.2 * on.value }],
  }));
  return (
    <Animated.View style={[styles.track, track]}>
      <Animated.View style={[styles.thumb, thumb]} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  track: {
    width: THUMB + TRAVEL + 2 * PADDING,
    height: THUMB + 2 * PADDING,
    borderWidth: 2,
    padding: PADDING - 2,
    borderRadius: radius.full,
  },
  thumb: { width: THUMB, height: THUMB, borderRadius: radius.full },
});
