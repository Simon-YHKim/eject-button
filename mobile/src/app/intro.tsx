import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EjectCall } from '../../modules/eject-call';
import { EjectButton } from '../home/EjectButton';
import { Notice } from '../home/Notice';
import { OverlaySheet } from '../home/OverlaySheet';
import { useStart } from '../home/useStart';
import { useT } from '../i18n';
import { updateSettings } from '../state/settings';
import { AppText, Button } from '../ui/components';
import { useLayout } from '../ui/layout';
import { space, useColors } from '../ui/theme';

/** The root layout goes on to the home screen as soon as this is saved. */
const finish = () => updateSettings({ introSeen: true });

/** The first start: one page with the real button. */
export default function Intro() {
  const t = useT();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { twoPane, buttonSize, maxContentWidth } = useLayout();
  const [failed, setFailed] = useState(false);
  const starter = useStart(() => setFailed(true));

  useEffect(() => {
    const subscription = EjectCall.addListener('onStateChange', ({ phase }) => {
      if (phase === 'idle') finish();
    });
    return () => subscription.remove();
  }, []);

  const skip = <Button kind="text" label={t('introSkip')} onPress={finish} />;
  return (
    <View style={[styles.fill, { backgroundColor: colors.bg }]}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          twoPane && styles.row,
          {
            paddingTop: insets.top + space.xl,
            paddingBottom: insets.bottom + space.l,
            paddingLeft: insets.left + space.xl,
            paddingRight: insets.right + space.xl,
          },
        ]}
      >
        <View style={[styles.texts, { maxWidth: maxContentWidth }, twoPane && styles.fill]}>
          <AppText variant="title" accessibilityRole="header" style={styles.centered}>
            {t('introTitle')}
          </AppText>
          <AppText color="muted" style={styles.centered}>
            {t('introBody')}
          </AppText>
          {twoPane && skip}
        </View>
        <View style={[styles.demo, twoPane && styles.fill]}>
          <EjectButton
            size={buttonSize}
            onPress={starter.startCall}
            covered={starter.covered}
            entrance
          />
          <AppText variant="label" accessible={false}>
            {t('introTry')}
          </AppText>
        </View>
        {!twoPane && skip}
      </ScrollView>
      {failed && <Notice content={{ text: t('startFailed') }} onClose={() => setFailed(false)} />}
      <OverlaySheet starter={starter} />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.xl,
  },
  row: { flexDirection: 'row-reverse' },
  texts: { gap: space.m },
  centered: { textAlign: 'center' },
  // Above the other blocks, because the cover grows out of the button.
  demo: { alignItems: 'center', gap: space.s, zIndex: 1 },
});
