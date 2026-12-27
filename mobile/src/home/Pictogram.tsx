import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { duration, ease } from '../ui/motion';
import { PICTOGRAM } from '../ui/pictogram';
import { useColors } from '../ui/theme';

const { width, height, hingeX, doorFrame, doorLeaf, head, body, signalInner, signalOuter } =
  PICTOGRAM;
/** Far enough to the side that no part of the runner is left in the door. */
const OUTSIDE = 64;

type Props = {
  height: number;
  /** 0 = at rest, 1 = pressed. */
  pressed?: SharedValue<number>;
  /** The runner stays inside the door until the phone rings. */
  waiting?: boolean;
  /** Once the splash screen is gone, the runner leaves through the door and comes in again. */
  entrance?: boolean;
};

/**
 * Each moving part is its own drawing, so an animation only moves finished
 * pictures. The runner is red on a red button: he is only visible in the door.
 */
export function Pictogram({ height: size, pressed, waiting, entrance = false }: Props) {
  const colors = useColors();
  const unit = size / height;
  const run = useSharedValue(0);

  useEffect(() => {
    if (!entrance) return;
    run.set(
      withDelay(
        duration.release + duration.cover,
        withTiming(1, { duration: duration.intro, easing: ease }),
        ReduceMotion.System,
      ),
    );
  }, [entrance, run]);

  const leaf = useAnimatedStyle(() => ({
    transform: [{ scaleX: 1 + 0.14 * (pressed?.get() ?? 0) }],
  }));
  const runner = useAnimatedStyle(() => ({
    transform: [
      { translateX: 2 * unit * OUTSIDE * (run.get() < 0.5 ? -run.get() : 1 - run.get()) },
      {
        translateX: withTiming(waiting ? unit * 9 : 0, { duration: duration.cover, easing: ease }),
      },
    ],
  }));

  return (
    <View style={{ width: width * unit, height: size }}>
      <Part size={size} paths={[doorFrame]} color={colors.onAccent} />
      <Animated.View style={[StyleSheet.absoluteFill, { left: (2 * hingeX - width) * unit }, leaf]}>
        <Part size={size} paths={[doorLeaf]} color={colors.onAccent} />
      </Animated.View>
      <View style={[StyleSheet.absoluteFill, styles.doorway]}>
        <Animated.View style={[StyleSheet.absoluteFill, runner]}>
          <Part size={size} paths={[head, body, signalInner, signalOuter]} color={colors.accent} />
        </Animated.View>
      </View>
    </View>
  );
}

/** Drawn from the right edge, because the box of the leaf is wider: its centre is the hinge. */
function Part({ size, paths, color }: { size: number; paths: string[]; color: string }) {
  return (
    <Svg
      viewBox={`0 0 ${width} ${height}`}
      width={(width * size) / height}
      height={size}
      style={styles.part}
    >
      {paths.map((path) => (
        <Path key={path} d={path} fill={color} />
      ))}
    </Svg>
  );
}

const styles = StyleSheet.create({
  part: { position: 'absolute', top: 0, right: 0 },
  // Outside the button the red runner would be visible.
  doorway: { overflow: 'hidden' },
});
