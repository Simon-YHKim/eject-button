import {
  Mic,
  MicOff,
  Phone,
  PhoneOff,
  Volume1,
  Volume2,
  type LucideIcon,
} from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EjectCall } from '../../modules/eject-call';
import { formatClock, useSecondsSince } from '../home/time';
import { callStrings, getLanguage, useT } from '../i18n';
import { useCallState } from '../state/call';
import { useCallers } from '../state/profile';
import { announceOnIos } from '../ui/announce';
import { AppText, Press } from '../ui/components';
import { radius, space, useColors } from '../ui/theme';

export default function CallScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const short = useWindowDimensions().height < 480;
  const padding = short ? space.s : space.xxl;
  const { phase, inApp, answeredAt } = useCallState();
  const ringing = phase === 'ringing';
  const { selected } = useCallers();
  const seconds = Math.max(0, useSecondsSince(answeredAt));
  const [muted, setMuted] = useState(false);
  const [speaker, setSpeaker] = useState(false);
  const strings = callStrings(getLanguage());
  const t = useT();
  const announcement = t('sentenceRinging', { name: selected.name });

  useEffect(() => {
    if (ringing) announceOnIos(announcement);
  }, [ringing, announcement]);

  return (
    <View
      style={[
        styles.screen,
        {
          backgroundColor: colors.cover,
          paddingTop: insets.top + padding,
          paddingBottom: insets.bottom + padding,
          paddingLeft: insets.left + space.l,
          paddingRight: insets.right + space.l,
        },
      ]}
    >
      <View style={styles.caller}>
        <AppText
          variant="title"
          color="onAccent"
          accessibilityRole="header"
          numberOfLines={short ? 1 : 2}
          adjustsFontSizeToFit
          style={styles.name}
        >
          {selected.name}
        </AppText>
        {inApp && (
          <AppText
            color="onAccent"
            variant={short ? 'label' : 'body'}
            numberOfLines={1}
            adjustsFontSizeToFit
            style={styles.detail}
          >
            {selected.labels[0]}
          </AppText>
        )}
        <AppText
          color="onAccent"
          variant={short ? 'label' : 'body'}
          tabular
          numberOfLines={1}
          adjustsFontSizeToFit
          style={styles.detail}
        >
          {ringing ? strings.incomingCall : formatClock(seconds)}
        </AppText>
      </View>
      {ringing ? (
        <View style={[styles.controls, styles.row]}>
          <RingButton label={strings.decline} />
          <RingButton label={strings.accept} answer />
        </View>
      ) : (
        <View style={styles.controls}>
          <View style={styles.row}>
            <Toggle
              label={strings.mute}
              icon={muted ? MicOff : Mic}
              on={muted}
              onChange={setMuted}
            />
            <Toggle
              label={strings.speaker}
              icon={speaker ? Volume2 : Volume1}
              on={speaker}
              onChange={setSpeaker}
            />
          </View>
          <Press
            onPress={() => EjectCall.cancel()}
            style={[styles.pill, { backgroundColor: colors.onAccent }]}
          >
            <AppText color="cover">{strings.endCall}</AppText>
          </Press>
        </View>
      )}
    </View>
  );
}

function RingButton({ label, answer }: { label: string; answer?: boolean }) {
  const colors = useColors();
  const Icon = answer ? Phone : PhoneOff;
  return (
    <Press
      accessibilityLabel={label}
      onPress={() => (answer ? EjectCall.answer() : EjectCall.cancel())}
      style={styles.action}
    >
      <View style={[styles.circle, answer ? styles.accept : styles.decline]}>
        <Icon color={colors.onAccent} size={24} strokeWidth={1.75} />
      </View>
      <AppText
        variant="label"
        color="onAccent"
        numberOfLines={1}
        adjustsFontSizeToFit
        style={styles.label}
      >
        {label}
      </AppText>
    </Press>
  );
}

type ToggleProps = {
  label: string;
  icon: LucideIcon;
  on: boolean;
  onChange: (on: boolean) => void;
};

function Toggle({ label, icon: Icon, on, onChange }: ToggleProps) {
  const colors = useColors();
  return (
    <Press
      onPress={() => onChange(!on)}
      accessibilityRole="switch"
      accessibilityState={{ checked: on }}
      accessibilityLabel={label}
      style={[styles.pill, styles.toggle, { backgroundColor: on ? colors.onAccent : DIM }]}
    >
      <Icon color={on ? colors.cover : colors.onAccent} size={24} strokeWidth={1.75} />
      <AppText
        variant="label"
        color={on ? 'cover' : 'onAccent'}
        numberOfLines={1}
        adjustsFontSizeToFit
        style={styles.label}
      >
        {label}
      </AppText>
    </Press>
  );
}

const DIM = '#FFFFFF24';

const styles = StyleSheet.create({
  screen: { flex: 1, justifyContent: 'space-between', gap: space.s },
  caller: { alignItems: 'center', gap: space.xs, flexShrink: 1, overflow: 'hidden' },
  name: { fontSize: 36, lineHeight: 44, textAlign: 'center', flexShrink: 1 },
  detail: { opacity: 0.75, textAlign: 'center' },
  controls: { width: '100%', maxWidth: 420, alignSelf: 'center', gap: space.m },
  row: { flexDirection: 'row', gap: space.m },
  action: { flex: 1, alignItems: 'center', gap: space.s },
  circle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  decline: { backgroundColor: '#D74048' },
  accept: { backgroundColor: '#178551' },
  toggle: { flex: 1, flexDirection: 'row', gap: space.s },
  label: { flexShrink: 1, textAlign: 'center' },
  pill: {
    minHeight: 64,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.full,
    paddingHorizontal: space.l,
    paddingVertical: space.m,
  },
});
