import { ArrowLeft } from 'lucide-react-native';
import { router } from 'expo-router';
import type { ReactNode, Ref } from 'react';
import { ScrollView, type ScrollViewInstance, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useT } from '../../i18n';
import { space, useColors } from '../theme';
import { AppText } from './AppText';
import { Press } from './Press';

type Props = {
  title: string;
  children: ReactNode;
  scrollRef?: Ref<ScrollViewInstance>;
};

/** A scrolling page with a back button. Every screen except home and intro. */
export function Screen({ title, children, scrollRef }: Props) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const t = useT();
  // Text must not show between the three navigation buttons of Android. It may under a gesture bar.
  const hasButtons = insets.bottom >= 40;
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: colors.bg,
        paddingTop: insets.top,
        paddingBottom: hasButtons ? insets.bottom : 0,
        paddingLeft: insets.left,
        paddingRight: insets.right,
      }}
    >
      <Press
        onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
        accessibilityLabel={t('back')}
        style={styles.back}
      >
        <ArrowLeft color={colors.text} size={24} strokeWidth={1.75} />
      </Press>
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: (hasButtons ? 0 : insets.bottom) + space.xxl },
        ]}
      >
        <AppText variant="title" accessibilityRole="header">
          {title}
        </AppText>
        {children}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  back: { width: 56, height: 56, alignItems: 'center', justifyContent: 'center' },
  content: {
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
    paddingHorizontal: space.l,
    gap: space.xl,
  },
});
