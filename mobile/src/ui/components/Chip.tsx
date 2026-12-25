import { StyleSheet, type PressableProps } from 'react-native';

import { radius, space, useColors } from '../theme';
import { AppText } from './AppText';
import { Press } from './Press';

type Props = Pick<PressableProps, 'onLongPress' | 'accessibilityHint' | 'accessibilityActions'> & {
  label: string;
  onPress: () => void;
  /** Leave out for a chip that does something instead of being chosen. */
  selected?: boolean;
  onAccessibilityAction?: PressableProps['onAccessibilityAction'];
};

/** One choice of a small set. The chosen one is filled with the text colour. */
export function Chip({ label, selected, ...rest }: Props) {
  const colors = useColors();
  const isChoice = selected !== undefined;
  return (
    <Press
      {...rest}
      accessibilityRole={isChoice ? 'radio' : 'button'}
      accessibilityState={isChoice ? { checked: selected } : undefined}
      style={[styles.chip, { backgroundColor: selected ? colors.text : colors.card }]}
    >
      <AppText variant="label" color={selected ? 'bg' : 'text'} numberOfLines={1}>
        {label}
      </AppText>
    </Press>
  );
}

const styles = StyleSheet.create({
  chip: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.full,
    paddingHorizontal: space.l,
    paddingVertical: space.m,
    maxWidth: 240,
  },
});
