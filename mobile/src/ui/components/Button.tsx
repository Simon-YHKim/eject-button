import { StyleSheet } from 'react-native';

import { radius, space, useColors } from '../theme';
import { AppText } from './AppText';
import { Press } from './Press';

type Props = {
  label: string;
  onPress: () => void;
  /** `solid` = the one main action of a sheet or screen. Never red: red means "call me". */
  kind?: 'solid' | 'soft' | 'text';
  danger?: boolean;
  disabled?: boolean;
};

export function Button({ label, onPress, kind = 'solid', danger, disabled }: Props) {
  const colors = useColors();
  const background = { solid: colors.text, soft: colors.fill, text: 'transparent' }[kind];
  return (
    <Press
      onPress={onPress}
      disabled={disabled}
      accessibilityState={{ disabled }}
      style={[styles.button, { backgroundColor: background }]}
    >
      <AppText
        variant="label"
        color={danger ? 'accentText' : kind === 'solid' ? 'bg' : 'text'}
        style={styles.label}
      >
        {label}
      </AppText>
    </Press>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.full,
    paddingHorizontal: space.xl,
    paddingVertical: space.m,
  },
  label: { textAlign: 'center' },
});
