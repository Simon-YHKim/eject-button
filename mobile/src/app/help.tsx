import { Platform } from 'react-native';

import type { Permission } from '../../modules/eject-call';
import { longestWithoutAlarm } from '../home/delay';
import { formatDelay } from '../home/time';
import { useT, type TextKey } from '../i18n';
import { usePermissions } from '../settings/usePermissions';
import { AppText, Group, Row, Screen } from '../ui/components';

const TEXTS: Record<Permission, { name: TextKey; reason: TextKey }> = {
  overlay: { name: 'permissionOverlay', reason: 'permissionOverlayBody' },
  callingAccount: { name: 'permissionCallingAccount', reason: 'permissionCallingAccountBody' },
  notifications: {
    name: 'permissionNotifications',
    reason:
      Platform.OS === 'ios' ? 'permissionNotificationsBodyIos' : 'permissionNotificationsBody',
  },
  battery: { name: 'permissionBattery', reason: 'permissionBatteryBody' },
  phoneState: { name: 'permissionPhone', reason: 'permissionPhoneBody' },
  alarm: { name: 'permissionAlarm', reason: 'permissionAlarmBody' },
};

export default function HelpScreen() {
  const t = useT();
  const { permissions, request } = usePermissions();
  const overlayMissing = permissions.some(
    ({ permission, status }) => permission === 'overlay' && status === 'denied',
  );
  return (
    <Screen title={t('help')}>
      <AppText>{t(overlayMissing ? 'overlayBody' : 'introBody')}</AppText>
      <Group>
        {permissions.map(({ permission, status }) => (
          <Row
            key={permission}
            label={t(TEXTS[permission].name)}
            note={t(TEXTS[permission].reason, { time: formatDelay(longestWithoutAlarm(), t) })}
            value={t(status === 'granted' ? 'permissionOn' : 'permissionOff')}
            onPress={status === 'granted' ? undefined : () => request(permission)}
          />
        ))}
      </Group>
    </Screen>
  );
}
