import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, ReduceMotion, SlideInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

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
  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      supportedOrientations={['portrait', 'landscape']}
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView behavior="padding" style={styles.fill}>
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
          entering={SlideInDown.duration(duration.cover)
            .easing(ease)
            .reduceMotion(ReduceMotion.System)}
          accessibilityViewIsModal
          style={[
            styles.sheet,
            { backgroundColor: colors.bg, paddingBottom: Math.max(insets.bottom, space.l) },
          ]}
        >
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.content}
            style={styles.scroll}
          >
            <AppText variant="sentence" accessibilityRole="header">
              {title}
            </AppText>
            {children}
          </ScrollView>
          {actions && <View style={styles.actions}>{actions}</View>}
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
});
