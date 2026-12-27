import { useEffect } from 'react';
import { useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EjectCall } from '../../modules/eject-call';
import { CallFace } from '../call/CallFace';
import { useSecondsSince } from '../home/time';
import { useT } from '../i18n';
import { useCallState } from '../state/call';
import { useCallers } from '../state/profile';
import { useSettings } from '../state/settings';
import { announceOnIos } from '../ui/announce';

export default function CallScreen() {
  const t = useT();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const { phase, answeredAt } = useCallState();
  const { callPhoto } = useSettings();
  const { selected } = useCallers();
  const seconds = Math.max(0, useSecondsSince(answeredAt));
  const ringing = phase === 'ringing';
  const announcement = t('sentenceRinging', { name: selected.name });

  useEffect(() => {
    if (ringing) announceOnIos(announcement);
  }, [ringing, announcement]);

  return (
    <CallFace
      name={selected.name}
      label={selected.labels[0]}
      seconds={ringing ? null : seconds}
      photo={callPhoto}
      insets={insets}
      short={height < 480}
      onAnswer={() => EjectCall.answer()}
      onEnd={() => EjectCall.cancel()}
    />
  );
}
