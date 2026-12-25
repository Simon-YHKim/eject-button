import { useEffect } from 'react';
import { AppState, View } from 'react-native';

import { EjectCall } from '../../modules/eject-call';
import { useT } from '../i18n';
import { systemScreenReady } from '../state/systemScreen';
import { AppText, Button, Group, Sheet, SwitchRow } from '../ui/components';

type Props = {
  onClose: () => void;
  /** The phone app may show our calls now. */
  onReady: () => void;
};

/** Android asks the user to switch on every app whose calls the phone app shows. */
export function SystemScreenSheet({ onClose, onReady }: Props) {
  const t = useT();
  const account = t('mobile');

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active' && systemScreenReady()) onReady();
    });
    return () => subscription.remove();
  }, [onReady]);

  const openSettings = async () => {
    const status = await EjectCall.requestPermission('callingAccount').catch(() => 'denied');
    if (status === 'granted') onReady();
  };

  return (
    <Sheet
      visible
      onClose={onClose}
      title={t('systemSetupTitle')}
      actions={
        <>
          <Button label={t('openSettings')} onPress={openSettings} />
          <Button kind="text" label={t('later')} onPress={onClose} />
        </>
      }
    >
      <AppText>{t('systemSetupBody', { name: account })}</AppText>
      {EjectCall.getPermission('phoneState') === 'denied' && (
        <AppText>{t('systemPhonePermission')}</AppText>
      )}
      <View pointerEvents="none" importantForAccessibility="no-hide-descendants" aria-hidden>
        <Group>
          <SwitchRow label={account} value onChange={() => {}} />
        </Group>
      </View>
      <AppText variant="note" color="muted">
        {t('systemNote')}
      </AppText>
    </Sheet>
  );
}
