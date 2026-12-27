import { MicOff, Phone, Volume2, type LucideIcon } from 'lucide-react-native';
import { useEffect, useState, type ComponentProps } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EjectCall } from '../../modules/eject-call';
import { formatClock, useSecondsSince } from '../home/time';
import { callStrings, getLanguage, useT } from '../i18n';
import { useCallState } from '../state/call';
import { useCallers } from '../state/profile';
import { announceOnIos } from '../ui/announce';
import { AppText, Press } from '../ui/components';
import { space, useColors } from '../ui/theme';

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
        <View style={styles.row}>
          <Handset label={strings.decline} color={RED} down onPress={() => EjectCall.cancel()} />
          <Handset label={strings.accept} color={GREEN} onPress={() => EjectCall.answer()} />
        </View>
      ) : (
        // Three rows of a phone in portrait do not fit in landscape.
        <View style={short ? styles.row : styles.rows}>
          <View style={[styles.row, short && styles.pair]}>
            <Toggle label={strings.mute} icon={MicOff} on={muted} onChange={setMuted} />
            <Toggle label={strings.speaker} icon={Volume2} on={speaker} onChange={setSpeaker} />
          </View>
          <View style={[styles.row, short && styles.single]}>
            <Handset label={strings.endCall} color={RED} down onPress={() => EjectCall.cancel()} />
          </View>
        </View>
      )}
    </View>
  );
}

type RoundProps = ComponentProps<typeof Press> & { label: string; color: string };

function Round({ label, color, children, ...press }: RoundProps) {
  return (
    <Press accessibilityLabel={label} style={styles.action} {...press}>
      <View style={[styles.circle, { backgroundColor: color }]}>{children}</View>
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

type HandsetProps = { label: string; color: string; down?: boolean; onPress: () => void };

function Handset({ down, ...round }: HandsetProps) {
  const { onAccent } = useColors();
  return (
    <Round {...round}>
      <View style={down && styles.down}>
        <Phone color={onAccent} fill={onAccent} size={30} strokeWidth={1} />
      </View>
    </Round>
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
    <Round
      label={label}
      color={on ? colors.onAccent : DIM}
      onPress={() => onChange(!on)}
      accessibilityRole="switch"
      accessibilityState={{ checked: on }}
    >
      <Icon color={on ? colors.cover : colors.onAccent} size={28} strokeWidth={1.75} />
    </Round>
  );
}

const RED = '#D74048';
const GREEN = '#178551';
const DIM = '#FFFFFF24';

const styles = StyleSheet.create({
  screen: { flex: 1, justifyContent: 'space-between', gap: space.s },
  caller: { alignItems: 'center', gap: space.xs, flexShrink: 1, overflow: 'hidden' },
  name: { fontSize: 36, lineHeight: 44, textAlign: 'center', flexShrink: 1 },
  detail: { opacity: 0.75, textAlign: 'center' },
  rows: { gap: space.xl },
  row: { flexDirection: 'row', width: '100%', maxWidth: 420, alignSelf: 'center' },
  pair: { flex: 2 },
  single: { flex: 1 },
  action: { flex: 1, alignItems: 'center', gap: space.s },
  circle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  down: { transform: [{ rotate: '135deg' }] },
  label: { textAlign: 'center' },
});
