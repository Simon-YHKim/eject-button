import { NavigationBar } from 'expo-navigation-bar';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useLayoutEffect, useRef, type ComponentRef, type RefObject } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeOut,
  ReduceMotion,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { useT } from '../i18n';
import { useCallState } from '../state/call';
import { useSettings } from '../state/settings';
import { AppText, Press } from '../ui/components';
import { duration, ease } from '../ui/motion';
import { BUTTON_CORNER } from '../ui/pictogram';
import { SPLASH_BUTTON, splashProgress } from '../ui/splash';
import { useColors, useIsDark } from '../ui/theme';
import { Pictogram } from './Pictogram';
import { formatClock, useSecondsUntil } from './time';

const AnimatedPath = Animated.createAnimatedComponent(Path);

const SETTLE = { duration: duration.cover, easing: ease };
const RING_WIDTH = 4;
/** Room around the button for the ring and a small gap. */
export const RING_SPACE = 12;

type Props = {
  size: number;
  onPress: () => void;
  covered: boolean;
  /** For the intro: the runner runs through the door once. */
  entrance?: boolean;
};

/**
 * The red button. It always means "call me now", so it does nothing while a
 * call is on its way. Its parent must be drawn above the rest of the screen,
 * because the cover grows out of it.
 */
export function EjectButton({ size, onPress, covered, entrance }: Props) {
  const t = useT();
  const colors = useColors();
  const dark = useIsDark();
  const radius = size * BUTTON_CORNER;
  const side = size + 2 * RING_SPACE;
  const { phase, firesAt } = useCallState();
  const pressed = useSharedValue(0);
  const counting = phase === 'countdown' && firesAt !== null;
  const disabled = phase !== 'idle' && phase !== 'armed';

  const movePictogram = useAnimatedStyle(() => ({
    transform: [
      { translateY: withTiming(counting ? -size * 0.11 : 0, SETTLE) },
      { scale: withTiming(counting ? 0.68 : 1, SETTLE) },
    ],
  }));
  const place = useRef<ComponentRef<typeof View>>(null);
  const fromSplash = useSplashPlace(place, size);
  const setPressed = (to: 0 | 1) =>
    pressed.set(withTiming(to, { duration: to ? duration.press : duration.release, easing: ease }));

  return (
    <Animated.View
      ref={place}
      style={[styles.center, styles.onTop, { width: side, height: side }, fromSplash]}
    >
      <View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          {
            backgroundColor: colors.accent,
            borderRadius: radius + RING_SPACE,
            opacity: dark ? 0.2 : 0.12,
          },
        ]}
      />
      {counting && <Ring side={side} corner={radius + RING_SPACE} firesAt={firesAt} />}
      <Curtain />
      <Press
        onPress={onPress}
        onPressIn={() => setPressed(1)}
        onPressOut={() => setPressed(0)}
        pressedScale={0.96}
        accessibilityLabel={t('callNow')}
        accessibilityHint={t('callHint')}
        accessibilityState={{ disabled }}
        style={[
          styles.center,
          { width: size, height: size, borderRadius: radius, backgroundColor: colors.accent },
        ]}
      >
        <Animated.View style={movePictogram}>
          <Pictogram
            height={size * 0.56}
            pressed={pressed}
            waiting={counting}
            entrance={entrance}
          />
        </Animated.View>
        {counting && <SecondsLeft size={size} firesAt={firesAt} />}
      </Press>
      {covered && <Cover size={size} />}
    </Animated.View>
  );
}

/** The app opens with the button where the splash screen shows it, in the middle of the window. */
function useSplashPlace(ref: RefObject<ComponentRef<typeof View> | null>, size: number) {
  const window = useWindowDimensions();
  const x = useSharedValue(0);
  const y = useSharedValue(0);

  useLayoutEffect(() => {
    ref.current?.measureInWindow((left, top, width, height) => {
      x.set(window.width / 2 - (left + width / 2));
      y.set(window.height / 2 - (top + height / 2));
    });
    // Only the first place counts, the button never goes back.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return useAnimatedStyle(() => {
    const progress = splashProgress.get();
    return {
      transform: [
        { translateX: x.get() * progress },
        { translateY: y.get() * progress },
        { scale: 1 + (SPLASH_BUTTON / size - 1) * progress },
      ],
    };
  });
}

/** Empties until the phone rings. With reduced motion it steps once per second. */
function Ring({ side, corner, firesAt }: { side: number; corner: number; firesAt: number }) {
  const colors = useColors();
  const total = useSettings().delaySeconds * 1000;
  const stepped = useReducedMotion();
  const steps = useSecondsUntil(firesAt);
  const left = useSharedValue(1);
  // Keep the ring halfway across the halo, including around the corners.
  const inset = RING_SPACE / 2;
  const far = side - inset;
  const radius = corner - inset;
  const end = side - corner;
  const arc = `A ${radius} ${radius} 0 0 1`;
  const path = `M ${side / 2} ${inset}
    H ${end} ${arc} ${far} ${corner}
    V ${end} ${arc} ${end} ${far}
    H ${corner} ${arc} ${inset} ${end}
    V ${corner} ${arc} ${corner} ${inset} Z`;
  const length = 4 * (end - corner) + 2 * Math.PI * radius;

  useEffect(() => {
    if (stepped) return;
    const time = Math.max(0, firesAt - Date.now());
    left.set(Math.min(1, time / total));
    left.set(
      withTiming(0, {
        duration: time,
        easing: Easing.linear,
        reduceMotion: ReduceMotion.Never,
      }),
    );
  }, [firesAt, left, stepped, total]);

  useEffect(() => {
    if (stepped) left.set(Math.min(1, (steps * 1000) / total));
  }, [left, stepped, steps, total]);

  // A negative offset opens the gap clockwise from the top.
  const animated = useAnimatedProps(() => ({ strokeDashoffset: -length * (1 - left.get()) }));
  const ring = { d: path, strokeWidth: RING_WIDTH, fill: 'none' };
  return (
    <Svg width={side} height={side} style={styles.ring}>
      <Path {...ring} stroke={colors.line} />
      <AnimatedPath
        {...ring}
        stroke={colors.text}
        strokeLinecap="round"
        strokeDasharray={length}
        animatedProps={animated}
      />
    </Svg>
  );
}

function SecondsLeft({ size, firesAt }: { size: number; firesAt: number }) {
  const seconds = useSecondsUntil(firesAt);
  const fontSize = size * 0.17;
  return (
    <View style={[styles.seconds, { top: size * 0.66 }]}>
      <Animated.View
        key={seconds}
        entering={FadeIn.duration(duration.swapText).reduceMotion(ReduceMotion.Never)}
        exiting={FadeOut.duration(duration.swapText).reduceMotion(ReduceMotion.Never)}
        style={styles.number}
      >
        <AppText
          variant="title"
          color="onAccent"
          tabular
          allowFontScaling={false}
          style={{ fontSize, lineHeight: fontSize * 1.2 }}
        >
          {seconds < 60 ? seconds : formatClock(seconds)}
        </AppText>
      </Animated.View>
    </View>
  );
}

/** Lies between the button and the rest of the screen, so the app starts as the splash screen. */
function Curtain() {
  const colors = useColors();
  const { width, height } = useWindowDimensions();
  const side = 2 * (width + height);
  const fade = useAnimatedStyle(() => ({ opacity: splashProgress.get() }));
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.curtain,
        { width: side, height: side, margin: -side / 2, backgroundColor: colors.bg },
        fade,
      ]}
    />
  );
}

/** Makes the phone look idle right before it rings. */
function Cover({ size }: { size: number }) {
  const colors = useColors();
  const { width, height } = useWindowDimensions();
  const grown = useSharedValue(0);
  // Even the circle inside the square reaches every corner from anywhere on screen.
  const scale = (2 * Math.hypot(width, height)) / size;

  useEffect(() => {
    grown.set(withTiming(1, { duration: duration.cover, easing: ease }));
  }, [grown]);

  const animated = useAnimatedStyle(() => ({
    opacity: Math.min(1, grown.get() * 4),
    transform: [{ scale: 1 + (scale - 1) * grown.get() }],
  }));
  // Two views: the outer one only fades, so the inner one keeps its size while it goes.
  return (
    <Animated.View exiting={FadeOut.duration(duration.release)} style={styles.cover}>
      <StatusBar style="light" />
      <NavigationBar style="light" />
      <Animated.View
        style={[
          {
            width: size,
            height: size,
            borderRadius: size * BUTTON_CORNER,
            backgroundColor: colors.cover,
          },
          animated,
        ]}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  // The curtain and the cover also hide a text next to the button.
  onTop: { zIndex: 1 },
  ring: { position: 'absolute' },
  seconds: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  number: { position: 'absolute' },
  curtain: { position: 'absolute', top: '50%', left: '50%' },
  cover: { position: 'absolute', top: RING_SPACE, left: RING_SPACE },
});
