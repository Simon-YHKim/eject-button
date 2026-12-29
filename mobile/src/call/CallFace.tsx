import {
  Ellipsis,
  Grip,
  MicOff,
  Phone,
  Video,
  Volume2,
  type LucideIcon,
} from 'lucide-react-native';
import { useState, type ComponentProps } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import type { EdgeInsets } from 'react-native-safe-area-context';

import { formatClock } from '../home/time';
import { callStrings, getLanguage, useT } from '../i18n';
import { AppText, Press } from '../ui/components';
import { space, useColors } from '../ui/theme';

type Props = {
  name: string;
  /** Of the caller, such as "Family" or a number. */
  label: string;
  /** Length of the call. `null` while the phone rings. */
  seconds: number | null;
  /** Path of the picture behind the call. */
  photo: string | null;
  insets: EdgeInsets;
  /** A phone in landscape has room for one row of buttons only. */
  short?: boolean;
  onAnswer?: () => void;
  onEnd?: () => void;
};

/**
 * The call that the app draws on iOS, for the real one and for the preview in the settings. Order
 * and sizes follow photos of the call screen of iOS 26.3.1, and the words are those of iOS 26. The
 * icons are our own.
 */
export function CallFace({
  name,
  label,
  seconds,
  photo,
  insets,
  short = false,
  onAnswer,
  onEnd,
}: Props) {
  const t = useT();
  const strings = callStrings(getLanguage());
  const [muted, setMuted] = useState(false);
  const [speaker, setSpeaker] = useState(false);
  const margin = short ? space.s : space.xxl;
  // The name is large already, and the buttons need their room.
  const maxScale = short ? 1.2 : 2;
  // For someone in the contacts, the iPhone shows the kind of number and never the number.
  const kind = NUMBER.test(label) ? t('mobile') : label;

  return (
    <View
      style={[
        styles.screen,
        {
          paddingTop: insets.top + margin,
          paddingBottom: insets.bottom + margin,
          paddingLeft: insets.left + space.l,
          paddingRight: insets.right + space.l,
        },
      ]}
    >
      {photo && (
        <Image
          testID="call-photo"
          source={{ uri: `file://${encodeURI(photo)}` }}
          resizeMode="cover"
          style={StyleSheet.absoluteFill}
        />
      )}
      <View style={styles.caller}>
        <AppText
          color="onAccent"
          tabular
          numberOfLines={1}
          adjustsFontSizeToFit
          maxFontSizeMultiplier={maxScale}
          style={styles.status}
        >
          {seconds === null ? kind : formatClock(seconds).padStart(5, '0')}
        </AppText>
        <AppText
          variant="title"
          color="onAccent"
          accessibilityRole="header"
          numberOfLines={short ? 1 : 2}
          adjustsFontSizeToFit
          maxFontSizeMultiplier={maxScale}
          style={styles.name}
        >
          {name}
        </AppText>
      </View>
      {seconds === null ? (
        <View style={[styles.row, styles.apart]}>
          <Handset label={strings.decline} color={RED} down onPress={onEnd} />
          <Handset label={t('callAccept')} color={GREEN} onPress={onAnswer} />
        </View>
      ) : (
        <View style={short ? styles.oneRow : styles.rows}>
          <View style={[styles.row, short && styles.half]}>
            <Toggle
              label={strings.speaker}
              icon={Volume2}
              filled
              on={speaker}
              onChange={setSpeaker}
            />
            <Decoration label={strings.videoCall} icon={Video} filled />
            <Toggle label={t('callMute')} icon={MicOff} on={muted} onChange={setMuted} />
          </View>
          <View style={[styles.row, short && styles.half]}>
            <Decoration label={t('callMore')} icon={Ellipsis} />
            <Handset label={t('callEnd')} color={RED} down onPress={onEnd} />
            <Decoration label={t('callKeypad')} icon={Grip} />
          </View>
        </View>
      )}
    </View>
  );
}

type RoundProps = Omit<ComponentProps<typeof Press>, 'children'> & {
  label: string;
  color: string;
  children: React.ReactNode;
};

function Round({ label, color, children, ...press }: RoundProps) {
  return (
    <Press accessibilityLabel={label} style={styles.action} {...press}>
      <View style={[styles.circle, color === GLASS && styles.rim, { backgroundColor: color }]}>
        {children}
      </View>
      <AppText
        variant="note"
        color="onAccent"
        numberOfLines={1}
        adjustsFontSizeToFit
        maxFontSizeMultiplier={1.6}
      >
        {label}
      </AppText>
    </Press>
  );
}

type HandsetProps = { label: string; color: string; down?: boolean; onPress?: () => void };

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

type IconProps = { label: string; icon: LucideIcon; filled?: boolean };

function Toggle({
  label,
  icon: Icon,
  filled,
  on,
  onChange,
}: IconProps & { on: boolean; onChange: (on: boolean) => void }) {
  const { cover, onAccent } = useColors();
  const color = on ? cover : onAccent;
  return (
    <Round
      label={label}
      color={on ? onAccent : GLASS}
      onPress={() => onChange(!on)}
      accessibilityRole="switch"
      accessibilityState={{ checked: on }}
    >
      <Icon color={color} fill={filled ? color : 'none'} size={28} strokeWidth={1.75} />
    </Round>
  );
}

/** Part of the picture. It gives way to a finger but does nothing, so a screen reader skips it. */
function Decoration({ label, icon: Icon, filled }: IconProps) {
  const { onAccent } = useColors();
  return (
    <Round label={label} color={GLASS} aria-hidden>
      <Icon color={onAccent} fill={filled ? onAccent : 'none'} size={28} strokeWidth={2} />
    </Round>
  );
}

/** Three digits or more, also full-width and Hindi ones. "Team 2" is a name. */
const NUMBER = /([\d０-９०-९].*){3}/;

const RED = '#E61923';
// Bright, with just enough contrast (3:1) for the white icon.
const GREEN = '#1FA84C';
const GLASS = '#FFFFFF2E';

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    justifyContent: 'space-between',
    gap: space.s,
    // Dark enough for white text everywhere.
    backgroundImage: 'linear-gradient(to bottom, #34507F, #4A4262 45%, #1F1824)',
  },
  caller: { alignItems: 'center', gap: space.xs, flexShrink: 1, overflow: 'hidden' },
  status: { fontSize: 17, lineHeight: 24, opacity: 0.85, textAlign: 'center' },
  name: { fontSize: 34, lineHeight: 42, textAlign: 'center', flexShrink: 1 },
  rows: { gap: space.xl },
  oneRow: { flexDirection: 'row', width: '100%', maxWidth: 680, alignSelf: 'center' },
  row: { flexDirection: 'row', width: '100%', maxWidth: 340, alignSelf: 'center' },
  half: { flex: 1 },
  apart: { justifyContent: 'space-between' },
  /** Three share a row. */
  action: { width: '33.3%', alignItems: 'center', gap: space.s },
  circle: {
    width: 74,
    height: 74,
    borderRadius: 37,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rim: { borderWidth: 1, borderColor: '#FFFFFF59' },
  down: { transform: [{ rotate: '135deg' }] },
});
