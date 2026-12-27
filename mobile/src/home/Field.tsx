import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { AppText } from '../ui/components';
import { radius, space, type, useColors } from '../ui/theme';

type Props = Pick<
  TextInputProps,
  | 'value'
  | 'onChangeText'
  | 'keyboardType'
  | 'maxLength'
  | 'autoFocus'
  | 'placeholder'
  | 'returnKeyType'
  | 'onSubmitEditing'
> & {
  label: string;
  note?: string;
  error?: string;
};

export function Field({ label, note, error, ...input }: Props) {
  const colors = useColors();
  return (
    <View style={styles.field}>
      <AppText variant="label" accessible={false}>
        {label}
      </AppText>
      <TextInput
        {...input}
        accessibilityLabel={label}
        accessibilityHint={error ?? note}
        autoCorrect={false}
        placeholderTextColor={colors.muted}
        cursorColor={colors.text}
        selectionColor={colors.muted}
        style={[
          type.body,
          styles.input,
          {
            color: colors.text,
            backgroundColor: colors.card,
            borderColor: error ? colors.accentText : colors.muted,
          },
        ]}
      />
      {(error ?? note) && (
        <AppText
          variant="note"
          color={error ? 'accentText' : 'muted'}
          accessibilityLiveRegion={error ? 'polite' : 'none'}
        >
          {error ?? note}
        </AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: space.xs },
  input: {
    minHeight: 52,
    // A fixed line height cuts off tall scripts in a text field on Android.
    lineHeight: undefined,
    borderWidth: 1,
    borderRadius: radius.card,
    paddingHorizontal: space.l,
    paddingVertical: space.m,
  },
});
