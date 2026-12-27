import { useState } from 'react';

import { useT } from '../i18n';
import { getSettings, updateSettings } from '../state/settings';
import { Button, Sheet } from '../ui/components';
import { BatteryHint } from './BatteryHint';
import { chooseDelay, longestWithoutAlarm, maxDelay } from './delay';
import { Field } from './Field';

export function DelaySheet({ onClose }: { onClose: () => void }) {
  const t = useT();
  const [max] = useState(maxDelay);
  const [last] = useState(() => String(Math.min(getSettings().customDelaySeconds, max)));
  const [text, setText] = useState('');
  const seconds = Number(text || last);
  const valid = seconds >= 1 && seconds <= max;

  const save = () => {
    if (!valid) return;
    updateSettings({ customDelaySeconds: seconds });
    chooseDelay(seconds);
    onClose();
  };

  return (
    <Sheet
      visible
      onClose={onClose}
      title={t('delayTitle')}
      actions={
        <>
          <Button label={t('save')} onPress={save} disabled={!valid} />
          <Button kind="text" label={t('cancel')} onPress={onClose} />
        </>
      }
    >
      <Field
        label={t('delaySecondsLabel')}
        note={t('delayRange', { max })}
        value={text}
        // A number to delete first would be in the way, and iOS does not select it.
        placeholder={last}
        onChangeText={(input) => setText(input.replace(/\D/g, ''))}
        keyboardType="number-pad"
        maxLength={4}
        autoFocus
        returnKeyType="done"
        onSubmitEditing={save}
      />
      {seconds > longestWithoutAlarm() && <BatteryHint />}
    </Sheet>
  );
}
