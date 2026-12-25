import { Check } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText, Press } from '../ui/components';
import { space, useColors } from '../ui/theme';

type Props = {
  label: string;
  note?: string;
  icon?: ReactNode;
  selected: boolean;
  onPress: () => void;
};

/** One row of a list where exactly one is chosen. */
export function Choice({ label, note, icon, selected, onPress }: Props) {
  const colors = useColors();
  return (
    <Press
      onPress={onPress}
      pressedScale={1}
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      style={styles.row}
    >
      {icon}
      <View style={styles.text}>
        <AppText>{label}</AppText>
        {note && (
          <AppText variant="note" color="muted">
            {note}
          </AppText>
        )}
      </View>
      <View style={styles.check}>
        {selected && <Check color={colors.text} size={24} strokeWidth={1.75} />}
      </View>
    </Press>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.m,
    minHeight: 56,
    paddingHorizontal: space.l,
    paddingVertical: space.m,
  },
  text: { flex: 1, gap: 2 },
  check: { width: 24 },
});
