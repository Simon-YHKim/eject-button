import { View } from 'react-native';

import { useT } from '../i18n';
import { AppText, Button, Group, Sheet, SwitchRow } from '../ui/components';
import type { Starter } from './useStart';

/** Android opens a long list of apps, so show what to look for in it. */
export function OverlaySheet({ starter }: { starter: Starter }) {
  const t = useT();
  return (
    <Sheet
      visible={starter.needsOverlay}
      onClose={starter.dismissOverlay}
      title={t('overlayTitle')}
      actions={
        <>
          <Button label={t('openSettings')} onPress={starter.openOverlaySettings} />
          <Button kind="text" label={t('later')} onPress={starter.dismissOverlay} />
        </>
      }
    >
      <AppText>{t('overlayBody')}</AppText>
      <View pointerEvents="none" importantForAccessibility="no-hide-descendants" aria-hidden>
        <Group>
          <SwitchRow label={t('appName')} value onChange={() => {}} />
        </Group>
      </View>
    </Sheet>
  );
}
