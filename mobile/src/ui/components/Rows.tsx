import { ChevronRight, type LucideIcon } from 'lucide-react-native';
import { Children, type ReactNode } from 'react';
import { StyleSheet, Switch, View } from 'react-native';

import { radius, space, useColors } from '../theme';
import { AppText } from './AppText';
import { Press } from './Press';

/** A card of related rows with an optional heading. */
export function Group({ title, children }: { title?: string; children: ReactNode }) {
  const colors = useColors();
  const rows = Children.toArray(children);
  return (
    <View style={styles.group}>
      {title && (
        <AppText variant="label" color="muted" accessibilityRole="header" style={styles.heading}>
          {title}
        </AppText>
      )}
      <View style={[styles.card, { backgroundColor: colors.card }]}>
        {rows.map((row, index) => (
          <View key={index}>
            {index > 0 && <View style={[styles.line, { backgroundColor: colors.line }]} />}
            {row}
          </View>
        ))}
      </View>
    </View>
  );
}

type RowProps = {
  label: string;
  note?: string;
  icon?: LucideIcon;
  /** Current value, shown at the end of the row. */
  value?: string;
  onPress?: () => void;
  danger?: boolean;
  /** Replaces the value and the arrow. */
  trailing?: ReactNode;
};

function RowText({ label, note, danger }: Pick<RowProps, 'label' | 'note' | 'danger'>) {
  return (
    <View style={styles.text}>
      <AppText color={danger ? 'accentText' : 'text'}>{label}</AppText>
      {note && (
        <AppText variant="note" color="muted">
          {note}
        </AppText>
      )}
    </View>
  );
}

export function Row({ label, note, icon: Icon, value, onPress, danger, trailing }: RowProps) {
  const colors = useColors();
  const content = (
    <>
      {Icon && <Icon color={colors.muted} size={24} strokeWidth={1.75} />}
      <RowText label={label} note={note} danger={danger} />
      {value && (
        <AppText variant="label" color="muted" style={styles.value}>
          {value}
        </AppText>
      )}
      {trailing ??
        (onPress && !danger ? (
          <ChevronRight color={colors.muted} size={20} strokeWidth={1.75} />
        ) : null)}
    </>
  );
  if (!onPress) return <View style={styles.row}>{content}</View>;
  return (
    <Press onPress={onPress} pressedScale={1} style={styles.row}>
      {content}
    </Press>
  );
}

type SwitchRowProps = Pick<RowProps, 'label' | 'note' | 'icon'> & {
  value: boolean;
  onChange: (value: boolean) => void;
};

export function SwitchRow({ label, note, icon: Icon, value, onChange }: SwitchRowProps) {
  const colors = useColors();
  return (
    <Press
      onPress={() => onChange(!value)}
      pressedScale={1}
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      accessibilityLabel={label}
      accessibilityHint={note}
      style={styles.row}
    >
      {Icon && <Icon color={colors.muted} size={24} strokeWidth={1.75} />}
      <RowText label={label} note={note} />
      <Switch
        value={value}
        onValueChange={onChange}
        importantForAccessibility="no"
        accessibilityElementsHidden
        trackColor={{ true: colors.text, false: colors.line }}
        thumbColor={colors.card}
        ios_backgroundColor={colors.line}
      />
    </Press>
  );
}

const styles = StyleSheet.create({
  group: { gap: space.s },
  heading: { paddingHorizontal: space.l },
  card: { borderRadius: radius.card, overflow: 'hidden' },
  line: { height: StyleSheet.hairlineWidth, marginHorizontal: space.l },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.m,
    minHeight: 56,
    paddingHorizontal: space.l,
    paddingVertical: space.m,
  },
  text: { flex: 1, gap: 2 },
  value: { flexShrink: 1, textAlign: 'right' },
});
