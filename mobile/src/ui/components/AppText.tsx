import { Platform, Text, type TextProps } from 'react-native';

import { type, useColors, type Colors } from '../theme';

type Props = TextProps & {
  variant?: keyof typeof type;
  color?: keyof Colors;
  /** Digits keep their width, so a running number does not jump. */
  tabular?: boolean;
};

/**
 * Android breaks a line inside a Korean word. An invisible word joiner before each syllable that
 * does not start a word prevents that. iOS has `lineBreakStrategyIOS` for it.
 */
const keepKoreanWords = (text: string) => text.replace(/(\S)(?=[가-힣])/gu, '$1\u2060');

export function AppText({
  variant = 'body',
  color = 'text',
  tabular,
  style,
  children,
  ...rest
}: Props) {
  const colors = useColors();
  const joined =
    Platform.OS === 'android' && typeof children === 'string'
      ? keepKoreanWords(children)
      : children;
  return (
    <Text
      textBreakStrategy="balanced"
      lineBreakStrategyIOS="hangul-word"
      accessibilityLabel={joined === children ? undefined : (children as string)}
      {...rest}
      style={[
        type[variant],
        { color: colors[color] },
        tabular && { fontVariant: ['tabular-nums'] },
        style,
      ]}
    >
      {joined}
    </Text>
  );
}
