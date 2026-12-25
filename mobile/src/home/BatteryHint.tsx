import { StyleSheet, View } from 'react-native';

import { useT } from '../i18n';
import { usePermissions } from '../settings/usePermissions';
import { AppText, Button } from '../ui/components';
import { radius, space, useColors } from '../ui/theme';

/** Offers to exempt the app from battery saving, if the phone has that and it is off. */
export function BatteryHint() {
  const t = useT();
  const colors = useColors();
  const { permissions, request } = usePermissions();
  const isDenied = permissions.some(
    ({ permission, status }) => permission === 'battery' && status === 'denied',
  );
  if (!isDenied) return null;
  return (
    <View style={[styles.card, { backgroundColor: colors.card }]}>
      <AppText variant="note" color="muted">
        {t('batteryHint')}
      </AppText>
      <Button kind="soft" label={t('batteryAction')} onPress={() => request('battery')} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.card, padding: space.l, gap: space.m },
});
