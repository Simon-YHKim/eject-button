import type { ReactNode } from 'react';
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { duration, ease } from '../motion';
import { TOUCH } from '../theme';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

type Props = Omit<PressableProps, 'style' | 'children'> & {
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
  /** Scale while pressed. 1 turns the effect off, e.g. for full-width rows. */
  pressedScale?: number;
};

/** Every tappable thing in the app: same press feel, same minimum touch size. */
export function Press({ style, children, pressedScale = 0.97, disabled, ...rest }: Props) {
  const pressed = useSharedValue(0);
  const opacity = disabled ? 0.4 : 1;
  const animated = useAnimatedStyle(() => ({
    transform: [{ scale: 1 - (1 - pressedScale) * pressed.value }],
    opacity: opacity * (1 - 0.12 * pressed.value),
  }));
  const animate = (to: 0 | 1) => {
    pressed.value = withTiming(to, {
      duration: to ? duration.press : duration.release,
      easing: ease,
      reduceMotion: ReduceMotion.System,
    });
  };
  return (
    <AnimatedPressable
      accessibilityRole="button"
      {...rest}
      disabled={disabled}
      onPressIn={(event) => {
        animate(1);
        rest.onPressIn?.(event);
      }}
      onPressOut={(event) => {
        animate(0);
        rest.onPressOut?.(event);
      }}
      style={[{ minHeight: TOUCH, minWidth: TOUCH }, style, animated]}
    >
      {children}
    </AnimatedPressable>
  );
}
