import type { ReactNode } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { useT } from '../i18n';
import type { Caller } from '../state/callers';
import { useCallers } from '../state/profile';
import { updateSettings, useSettings } from '../state/settings';
import { AppText, Chip } from '../ui/components';
import { useLayout } from '../ui/layout';
import { space } from '../ui/theme';
import { chooseDelay, maxDelay, QUICK_DELAYS } from './delay';
import { formatDelay } from './time';

type Props = {
  onAddCaller: () => void;
  onRemoveCaller: (caller: Caller) => void;
  onCustomDelay: () => void;
};

export function Choices({ onAddCaller, onRemoveCaller, onCustomDelay }: Props) {
  const t = useT();
  const { callers, selected } = useCallers();
  const { delaySeconds } = useSettings();
  const { largeText } = useLayout();
  const { width } = useWindowDimensions();

  const max = maxDelay();
  const delays = QUICK_DELAYS.filter((seconds) => seconds <= max);
  const isCustom = !delays.includes(delaySeconds);
  const half = (largeText || width < 360) && styles.half;

  return (
    <>
      <Question title={t('who')}>
        {callers.map((caller) => {
          const remove = callers.length > 1 ? () => onRemoveCaller(caller) : undefined;
          return (
            <Chip
              key={caller.id}
              label={callerLabel(caller)}
              accessibilityLabel={caller.name}
              selected={caller.id === selected.id}
              onPress={() => updateSettings({ selectedCallerId: caller.id })}
              onLongPress={remove}
              accessibilityHint={remove && t('callerActions')}
              accessibilityActions={remove && [{ name: 'delete', label: t('delete') }]}
              onAccessibilityAction={remove}
            />
          );
        })}
        <Chip label={t('add')} onPress={onAddCaller} />
      </Question>

      <Question title={t('when')}>
        {delays.map((seconds) => (
          <View key={seconds} style={[styles.delay, half]}>
            <Chip
              label={seconds === 0 ? t('now') : formatDelay(seconds, t)}
              selected={seconds === delaySeconds}
              onPress={() => chooseDelay(seconds)}
            />
          </View>
        ))}
        <View style={[styles.delay, half]}>
          <Chip
            label={isCustom ? formatDelay(delaySeconds, t) : t('custom')}
            selected={isCustom}
            lines={2}
            onPress={onCustomDelay}
          />
        </View>
      </Question>
    </>
  );
}

function callerLabel({ preset, id, name }: Caller) {
  if (preset && id === 'mom') return `👩 ${name}`;
  if (preset && id === 'dad') return `👨 ${name}`;
  return name;
}

function Question({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.question}>
      <AppText variant="label" color="muted" accessibilityRole="header">
        {title}
      </AppText>
      <View accessibilityRole="radiogroup" accessibilityLabel={title} style={styles.chips}>
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  question: { gap: space.xs },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s },
  delay: { flexGrow: 1 },
  half: { flexBasis: '45%' },
});
