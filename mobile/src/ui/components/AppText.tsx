import { Text, type TextProps } from 'react-native';

import { type, useColors, type Colors } from '../theme';

type Props = TextProps & {
  variant?: keyof typeof type;
  color?: keyof Colors;
  /** Digits keep their width, so a running number does not jump. */
  tabular?: boolean;
};

export function AppText({ variant = 'body', color = 'text', tabular, style, ...rest }: Props) {
  const colors = useColors();
  return (
    <Text
      textBreakStrategy="balanced"
      lineBreakStrategyIOS="hangul-word"
      {...rest}
      style={[
        type[variant],
        { color: colors[color] },
        tabular && { fontVariant: ['tabular-nums'] },
        style,
      ]}
    />
  );
}
