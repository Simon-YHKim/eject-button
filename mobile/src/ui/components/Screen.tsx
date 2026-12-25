import { ArrowLeft } from 'lucide-react-native';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useT } from '../../i18n';
import { space, useColors } from '../theme';
import { AppText } from './AppText';
import { Press } from './Press';

/** A scrolling page with a back button. Every screen except home and intro. */
export function Screen({ title, children }: { title: string; children: ReactNode }) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const t = useT();
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: colors.bg,
        paddingTop: insets.top,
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
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + space.xxl }]}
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
