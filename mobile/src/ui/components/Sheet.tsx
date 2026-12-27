import { useContext, useEffect, useRef, type ComponentRef, type ReactNode } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import Animated, {
  FadeIn,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { WaitContext } from '../../home/DarkWait';
import { useT } from '../../i18n';
import { duration, ease } from '../motion';
import { radius, space, useColors } from '../theme';
import { AppText } from './AppText';

type Props = {
  visible: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  /** Buttons that stay visible while the content scrolls. */
  actions?: ReactNode;
};

export function Sheet({ visible, onClose, title, children, actions }: Props) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const t = useT();
  const wait = useContext(WaitContext);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const content = useRef<ComponentRef<typeof View>>(null);
  // A phone in landscape: with the keyboard open, only a small strip is left.
  const { height } = useWindowDimensions();
  const isShort = height < 480;

  // Not `SlideInDown`: on Android the modal grows while it opens, and that one would keep to the old
  // place until the end and then jump.
  const below = useSharedValue(1);
  useEffect(() => {
    below.set(visible ? withTiming(0, { duration: duration.cover, easing: ease }) : 1);
  }, [visible, below]);
  const slide = useAnimatedStyle(() => ({ transform: [{ translateY: height * below.get() }] }));

  useEffect(() => {
    if (!visible || !isShort) return;
    const subscription = Keyboard.addListener('keyboardDidShow', () => {
      const field = TextInput.State.currentlyFocusedInput();
      if (!field || !content.current) return;
      field.measureLayout(content.current, (_x, y) => scroll.current?.scrollTo({ y }));
    });
    return () => subscription.remove();
  }, [visible, isShort]);

  return (
    <Modal
      visible={visible && !wait?.covered}
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      supportedOrientations={['portrait', 'landscape']}
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior="padding"
        style={styles.fill}
        onTouchStart={wait?.touch}
        onTouchMove={wait?.touch}
        onTouchEnd={wait?.touch}
      >
        <Animated.View
          entering={FadeIn.duration(duration.swapPanel).reduceMotion(ReduceMotion.System)}
          style={[StyleSheet.absoluteFill, styles.scrim]}
        />
        <Pressable
          style={styles.fill}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel={t('close')}
        />
        <Animated.View
          accessibilityViewIsModal
          onAccessibilityEscape={onClose}
          style={[
            styles.sheet,
            { backgroundColor: colors.bg, paddingBottom: Math.max(insets.bottom, space.l) },
            slide,
          ]}
        >
          <ScrollView ref={scroll} keyboardShouldPersistTaps="handled" style={styles.scroll}>
            <View ref={content} style={styles.content}>
              <AppText variant="sentence" accessibilityRole="header">
                {title}
              </AppText>
              {children}
            </View>
          </ScrollView>
          {actions && (
            <View style={[styles.actions, isShort && styles.actionsInRow]}>{actions}</View>
          )}
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  scrim: { backgroundColor: '#0B0C0E99' },
  sheet: {
    width: '100%',
    maxWidth: 560,
    maxHeight: '88%',
    alignSelf: 'center',
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
  },
  scroll: { flexGrow: 0 },
  content: { padding: space.xl, gap: space.l },
  actions: { paddingHorizontal: space.xl, paddingTop: space.s, gap: space.s },
  // The main action comes first and stays on the right.
  actionsInRow: { flexDirection: 'row-reverse', flexWrap: 'wrap' },
});
