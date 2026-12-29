import { useContext, useRef, useState } from 'react';
import { Linking } from 'react-native';

import {
  EjectCall,
  type Capabilities,
  type RingtoneSource,
  type Settings,
} from '../../modules/eject-call';
import { WaitContext } from '../home/DarkWait';
import { useT, type TextKey } from '../i18n';
import { updateSettings, useSettings } from '../state/settings';
import { AppText, Button, Group, Row, Sheet } from '../ui/components';
import { Choice } from './Choice';

const SOUND_NAMES: Record<string, TextKey> = {
  bell: 'ringtoneBell',
  digital: 'ringtoneDigital',
  chime: 'ringtoneChime',
  upbeat: 'ringtoneUpbeat',
  xylophone: 'ringtoneXylophone',
  musicbox: 'ringtoneMusicbox',
  guitar: 'ringtoneGuitar',
  piano: 'ringtonePiano',
  harp: 'ringtoneHarp',
  flute: 'ringtoneFlute',
  pulse: 'ringtonePulse',
  retro: 'ringtoneRetro',
};

const SOURCE_NAMES: Record<RingtoneSource, TextKey> = {
  phone: 'ringtoneFromPhone',
  music: 'ringtoneFromMusic',
  file: 'ringtoneFromFile',
};

type Props = {
  /** The sounds of the app. */
  sounds: Capabilities['ringtones'];
  sources: RingtoneSource[];
};
type Sound = Pick<Settings, 'ringtone' | 'ringtoneSound'>;
type Option = Sound & { label: string };

/** Empty if the file of the sound is gone. Then the default rings. */
function ownOption(sound: string): Option[] {
  const label = EjectCall.getRingtoneName(sound);
  return label ? [{ ringtone: true, ringtoneSound: sound, label }] : [];
}

/**
 * The ringtone, from the app or from the user. The sheet stays open after a tap, so that the user
 * can compare the sounds.
 */
export function RingtoneRow({ sounds, sources }: Props) {
  const t = useT();
  const { ringtone, ringtoneSound } = useSettings();
  const [open, setOpen] = useState(false);
  const wait = useContext(WaitContext);
  const [note, setNote] = useState<'ringtoneCopying' | 'ringtoneFailed' | 'musicDenied'>();
  // Only one picker can hand over its sound.
  const picking = useRef(false);
  // The user may choose another sound while a long file is still being copied.
  const changedMind = useRef(false);

  // The sound that the user brought stays in the list while others are tried.
  const [own, setOwn] = useState(() =>
    ringtoneSound && !sounds.includes(ringtoneSound) ? ownOption(ringtoneSound) : [],
  );
  const options: Option[] = [
    ...own,
    {
      ringtone: true,
      ringtoneSound: null,
      label: t(sources.includes('phone') ? 'ringtonePhone' : 'ringtoneDefault'),
    },
    ...sounds.map((sound) => ({
      ringtone: true,
      ringtoneSound: sound,
      label: t(SOUND_NAMES[sound]),
    })),
    { ringtone: false, ringtoneSound: null, label: t('ringtoneNone') },
  ];
  const isGone = !options.some((option) => option.ringtoneSound === ringtoneSound);
  const isChosen = (option: Sound) =>
    option.ringtone === ringtone &&
    (!ringtone || option.ringtoneSound === (isGone ? null : ringtoneSound));

  const choose = ({ ringtone, ringtoneSound }: Sound) => {
    changedMind.current = true;
    setNote(undefined);
    updateSettings({ ringtone, ringtoneSound });
    if (ringtone) EjectCall.playRingtone(ringtoneSound);
    else EjectCall.stopRingtone();
  };
  const pick = async (source: RingtoneSource) => {
    if (picking.current) return;
    picking.current = true;
    changedMind.current = false;
    setNote('ringtoneCopying');
    wait?.hold(true);
    EjectCall.stopRingtone();
    try {
      const sound = await EjectCall.pickRingtone(source);
      if (sound?.ringtoneSound) setOwn(ownOption(sound.ringtoneSound));
      if (sound && !changedMind.current) updateSettings(sound);
      setNote(undefined);
    } catch (error) {
      const denied = (error as { code?: string }).code === 'ERR_NO_MUSIC_ACCESS';
      setNote(denied ? 'musicDenied' : 'ringtoneFailed');
    } finally {
      picking.current = false;
      wait?.hold(false);
    }
  };
  const close = () => {
    EjectCall.stopRingtone();
    setNote(undefined);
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
        {!sources.includes('phone') && <AppText color="muted">{t('ringtoneNoteIos')}</AppText>}
        <Group>
          {sources.map((source) => (
            <Row
              key={source}
              label={t(SOURCE_NAMES[source])}
              note={source === 'music' ? t('ringtoneFromMusicNote') : undefined}
              onPress={() => pick(source)}
            />
          ))}
        </Group>
        {note && <AppText accessibilityLiveRegion="polite">{t(note)}</AppText>}
        {note === 'musicDenied' && (
          <Button kind="text" label={t('openSettings')} onPress={() => Linking.openSettings()} />
        )}
        <Group>
          {options.map((option) => (
            <Choice
              key={option.ringtone ? (option.ringtoneSound ?? 'default') : 'none'}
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
