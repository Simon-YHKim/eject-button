import { getLocales } from 'expo-localization';
import { router } from 'expo-router';
import { useState } from 'react';

import { useT } from '../i18n';
import { shareApp } from '../services/growth';
import { addCaller, canAddCaller } from '../state/callers';
import { formatNumber } from '../state/phoneNumbers';
import { useSettings } from '../state/settings';
import { announceOnIos } from '../ui/announce';
import { AppText, Button, Sheet } from '../ui/components';
import { Field } from './Field';
import { pickContact } from './pickContact';

export function AddCallerSheet({ onClose }: { onClose: () => void }) {
  const allowed = canAddCaller(useSettings());
  return allowed ? <CallerForm onClose={onClose} /> : <CallerLimit onClose={onClose} />;
}

function CallerForm({ onClose }: { onClose: () => void }) {
  const t = useT();
  const [name, setName] = useState('');
  const [number, setNumber] = useState('');
  const [picked, setPicked] = useState({ name: '', number: '' });
  const [nameMissing, setNameMissing] = useState(false);
  const [denied, setDenied] = useState(false);

  const changeName = (text: string) => {
    setName(text);
    setNameMissing(false);
  };

  const choose = async () => {
    const contact = await pickContact().catch(() => null);
    setDenied(contact === 'denied');
    if (!contact || contact === 'denied') return;
    const { regionCode } = getLocales()[0] ?? {};
    const chosen = { name: contact.name, number: formatNumber(contact.number, regionCode) };
    changeName(chosen.name);
    setNumber(chosen.number);
    setPicked(chosen);
  };

  const save = () => {
    if (!name.trim()) {
      setNameMissing(true);
      announceOnIos(t('nameRequired'));
      return;
    }
    const isContact = number !== '' && number === picked.number && name === picked.name;
    addCaller(name.trim(), number.trim(), isContact);
    onClose();
  };

  return (
    <Sheet
      visible
      onClose={onClose}
      title={t('addCallerTitle')}
      actions={
        <>
          <Button label={t('add')} onPress={save} />
          <Button kind="text" label={t('cancel')} onPress={onClose} />
        </>
      }
    >
      <Button kind="soft" label={t('pickContact')} onPress={choose} />
      {denied && (
        <AppText variant="note" color="muted" accessibilityLiveRegion="polite">
          {t('contactsDenied')}
        </AppText>
      )}
      <Field
        label={t('callerName')}
        error={nameMissing ? t('nameRequired') : undefined}
        value={name}
        onChangeText={changeName}
        maxLength={40}
        returnKeyType="next"
      />
      <Field
        label={t('callerNumber')}
        value={number}
        onChangeText={setNumber}
        keyboardType="phone-pad"
        maxLength={24}
        returnKeyType="done"
        onSubmitEditing={save}
      />
    </Sheet>
  );
}

function CallerLimit({ onClose }: { onClose: () => void }) {
  const t = useT();
  const openPremium = () => {
    onClose();
    router.push('/premium');
  };
  return (
    <Sheet
      visible
      onClose={onClose}
      title={t('callerLimitTitle')}
      actions={
        <>
          <Button label={t('premium')} onPress={openPremium} />
          <Button kind="soft" label={t('shareUnlock')} onPress={() => shareApp(t)} />
          <Button kind="text" label={t('later')} onPress={onClose} />
        </>
      }
    >
      <AppText>{t('callerLimitBody')}</AppText>
      <AppText color="muted">{t('premiumBody')}</AppText>
    </Sheet>
  );
}
