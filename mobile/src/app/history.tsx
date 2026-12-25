import { useEffect, useState } from 'react';

import { EjectCall } from '../../modules/eject-call';
import { getLanguage, useT } from '../i18n';
import { groupByDay } from '../settings/history';
import { AppText, Button, Group, Row, Screen, Sheet } from '../ui/components';

export default function HistoryScreen() {
  const t = useT();
  const [entries, setEntries] = useState(() => EjectCall.getHistory());
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    const subscription = EjectCall.addListener('onHistoryChange', () =>
      setEntries(EjectCall.getHistory()),
    );
    return () => subscription.remove();
  }, []);

  const clear = () => {
    EjectCall.clearHistory();
    setEntries(EjectCall.getHistory());
    setConfirming(false);
  };

  return (
    <Screen title={t('history')}>
      {entries.length === 0 ? (
        <AppText color="muted" accessibilityLiveRegion="polite">
          {t('historyEmpty')}
        </AppText>
      ) : (
        <>
          {groupByDay(entries, getLanguage(), t).map((day) => (
            <Group key={day.rows[0].id} title={day.title ?? undefined}>
              {day.rows.map((row) => (
                <Row key={row.id} label={row.name} note={row.result} value={row.time} />
              ))}
            </Group>
          ))}
          <Button
            kind="soft"
            danger
            label={t('historyClear')}
            onPress={() => setConfirming(true)}
          />
        </>
      )}
      <Sheet
        visible={confirming}
        onClose={() => setConfirming(false)}
        title={t('historyClear')}
        actions={
          <>
            <Button kind="soft" danger label={t('delete')} onPress={clear} />
            <Button kind="text" label={t('cancel')} onPress={() => setConfirming(false)} />
          </>
        }
      >
        <AppText>{t('historyClearBody')}</AppText>
      </Sheet>
    </Screen>
  );
}
