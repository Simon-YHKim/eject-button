import { useMemo, useRef, useState } from 'react';

import { EjectCall, type Settings } from '../../modules/eject-call';
import { useT, type TextKey } from '../i18n';
import { updateSettings, useSettings } from '../state/settings';
import { AppText, Button, Group, Row, Sheet } from '../ui/components';
import { Choice } from './Choice';

const SOUND_NAMES: Record<string, TextKey> = {
  bell: 'ringtoneBell',
  digital: 'ringtoneDigital',
  chime: 'ringtoneChime',
  upbeat: 'ringtoneUpbeat',
};

/** `sounds` are those of the app. Without any, the phone has a list of its own ringtones. */
export function RingtoneRow({ sounds }: { sounds: string[] }) {
  return sounds.length ? <AppRingtone sounds={sounds} /> : <PhoneRingtone />;
}

function PhoneRingtone() {
  const t = useT();
  const { ringtone, ringtoneSound } = useSettings();
  const name = useMemo(
    () => (ringtoneSound ? EjectCall.getRingtoneName(ringtoneSound) : null),
    [ringtoneSound],
  );
  const picking = useRef(false);

  const pick = async () => {
    if (picking.current) return;
    picking.current = true;
    // Without such a list, a tap turns the ringtone on or off.
    const toggled = { ringtone: !ringtone, ringtoneSound: null };
    const choice = await EjectCall.pickRingtone().catch(() => toggled);
    picking.current = false;
    if (choice) updateSettings(choice);
  };

  return (
    <Row
      label={t('ringtone')}
      value={ringtone ? (name ?? t('ringtonePhone')) : t('ringtoneNone')}
      onPress={pick}
    />
  );
}

type Sound = Pick<Settings, 'ringtone' | 'ringtoneSound'>;

/** The sheet stays open after a tap, so that the user can compare the sounds. */
function AppRingtone({ sounds }: { sounds: string[] }) {
  const t = useT();
  const { ringtone, ringtoneSound } = useSettings();
  const [open, setOpen] = useState(false);

  const options: (Sound & { label: string })[] = [
    { ringtone: true, ringtoneSound: null, label: t('ringtoneDefault') },
    ...sounds.map((sound) => ({
      ringtone: true,
      ringtoneSound: sound,
      label: t(SOUND_NAMES[sound]),
    })),
    { ringtone: false, ringtoneSound: null, label: t('ringtoneNone') },
  ];
  const isChosen = (option: Sound) =>
    option.ringtone === ringtone && (!ringtone || option.ringtoneSound === ringtoneSound);
  const choose = ({ ringtone, ringtoneSound }: Sound) => {
    updateSettings({ ringtone, ringtoneSound });
    if (ringtone) EjectCall.playRingtone(ringtoneSound);
    else EjectCall.stopRingtone();
  };
  const close = () => {
    EjectCall.stopRingtone();
    setOpen(false);
  };

  return (
    <>
      <Row
        label={t('ringtone')}
        value={options.find(isChosen)?.label}
        onPress={() => setOpen(true)}
      />
      <Sheet
        visible={open}
        onClose={close}
        title={t('ringtone')}
        actions={<Button kind="text" label={t('close')} onPress={close} />}
      >
        <AppText color="muted">{t('ringtoneNoteIos')}</AppText>
        <Group>
          {options.map((option) => (
            <Choice
              key={option.label}
              label={option.label}
              selected={isChosen(option)}
              onPress={() => choose(option)}
            />
          ))}
        </Group>
      </Sheet>
    </>
  );
}
