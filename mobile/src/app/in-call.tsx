import { StatusBar } from 'expo-status-bar';
import { Mic, MicOff, Volume1, Volume2, type LucideIcon } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EjectCall } from '../../modules/eject-call';
import { formatClock, useSecondsSince } from '../home/time';
import { callStrings, getLanguage } from '../i18n';
import { useCallState } from '../state/call';
import { useCallers } from '../state/profile';
import { AppText, Press } from '../ui/components';
import { radius, space, useColors } from '../ui/theme';

/**
 * iOS only: shown when the app is opened during a call. The root layout opens and closes it.
 * Always dark, like a phone at the ear.
 */
export default function InCall() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { answeredAt } = useCallState();
  const { selected } = useCallers();
  const seconds = Math.max(0, useSecondsSince(answeredAt));
  const [muted, setMuted] = useState(false);
  const [speaker, setSpeaker] = useState(false);
  const strings = callStrings(getLanguage());

  return (
    <View
      style={[
        styles.screen,
        {
          backgroundColor: colors.cover,
          paddingTop: insets.top + space.xxl,
          paddingBottom: insets.bottom + space.xxl,
          paddingLeft: insets.left + space.xl,
          paddingRight: insets.right + space.xl,
        },
      ]}
    >
      <StatusBar style="light" />
      <View style={styles.caller}>
        <AppText variant="title" color="onAccent" accessibilityRole="header" numberOfLines={2}>
          {selected.name}
        </AppText>
        <AppText color="onAccent" tabular style={styles.time}>
          {formatClock(seconds)}
        </AppText>
      </View>
      <View style={styles.controls}>
        <View style={styles.toggles}>
          <Toggle label={strings.mute} icon={muted ? MicOff : Mic} on={muted} onChange={setMuted} />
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
    </View>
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
      <AppText variant="label" color={on ? 'cover' : 'onAccent'} style={styles.label}>
        {label}
      </AppText>
    </Press>
  );
}

const DIM = '#FFFFFF24';

const styles = StyleSheet.create({
  screen: { flex: 1, justifyContent: 'space-between' },
  /** With very large text the name gives way, not the button that ends the call. */
  caller: { alignItems: 'center', gap: space.xs, flexShrink: 1, overflow: 'hidden' },
  time: { opacity: 0.75 },
  controls: { width: '100%', maxWidth: 420, alignSelf: 'center', gap: space.m },
  toggles: { flexDirection: 'row', gap: space.m },
  toggle: { flex: 1, flexDirection: 'row', gap: space.s },
  label: { flexShrink: 1 },
  pill: {
    minHeight: 64,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.full,
    paddingHorizontal: space.l,
    paddingVertical: space.m,
  },
});
