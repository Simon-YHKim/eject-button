import { Check } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, StyleSheet, View } from 'react-native';

import { useT, type TextKey } from '../i18n';
import { track } from '../services/analytics';
import { usePremium, type BuyResult, type RestoreResult } from '../services/billing';
import { openPrivacyPolicy, openTermsOfUse } from '../services/growth';
import { announceOnIos } from '../ui/announce';
import { AppText, Button, Group, Row, Screen } from '../ui/components';
import { space, useColors } from '../ui/theme';

/** Results that need a word. After a purchase the page itself changes. */
const MESSAGES: Partial<Record<BuyResult | RestoreResult, TextKey>> = {
  failed: 'premiumUnavailable',
  pending: 'premiumPending',
  restored: 'premiumRestored',
  nothing: 'premiumNothing',
};

export default function PremiumScreen() {
  const t = useT();
  const colors = useColors();
  const { isPremium, adsRemoved, price, storeAvailable, buy, restore, manage } = usePremium();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<TextKey>();

  useEffect(() => track('premium_viewed'), []);

  const run = async (action: () => Promise<BuyResult | RestoreResult>) => {
    setBusy(true);
    setMessage(undefined);
    const result = await action();
    setBusy(false);
    const next = MESSAGES[result];
    setMessage(next);
    if (next) announceOnIos(t(next));
  };

  const check = <Check color={colors.text} size={24} strokeWidth={1.75} />;
  return (
    <Screen title={t('premium')}>
      <AppText>{t(isPremium ? 'premiumActive' : 'premiumBody')}</AppText>
      <Group>
        <Row
          label={t('premiumNoAds')}
          note={adsRemoved && !isPremium ? t('adsRemoved') : undefined}
          trailing={check}
        />
        <Row label={t('premiumCallers')} trailing={check} />
      </Group>

      <View style={styles.actions}>
        {isPremium ? (
          <Button label={t('premiumManage')} onPress={manage} />
        ) : (
          <>
            {price && (
              <>
                <Button
                  label={t('premiumSubscribe', { price })}
                  disabled={busy}
                  onPress={() => run(buy)}
                />
                <AppText variant="note" color="muted" style={styles.centered}>
                  {t('premiumTerms')}
                </AppText>
              </>
            )}
            {!price && storeAvailable && (
              <ActivityIndicator accessible accessibilityRole="progressbar" color={colors.text} />
            )}
            {!price && !storeAvailable && !message && (
              <AppText style={styles.centered}>{t('premiumUnavailable')}</AppText>
            )}
            <Button
              kind="soft"
              label={t('premiumRestore')}
              disabled={busy}
              onPress={() => run(restore)}
            />
          </>
        )}
        {message && (
          <AppText accessibilityLiveRegion="polite" style={styles.centered}>
            {t(message)}
          </AppText>
        )}
        <Button kind="text" label={t('privacyPolicy')} onPress={openPrivacyPolicy} />
        {Platform.OS === 'ios' && (
          <Button kind="text" label={t('termsOfUse')} onPress={openTermsOfUse} />
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  actions: { gap: space.m },
  centered: { textAlign: 'center' },
});
