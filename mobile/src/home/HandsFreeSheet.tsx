import { useEffect, useState, type ReactNode } from 'react';
import { Linking, StyleSheet, View } from 'react-native';

import { EjectCall, type BackgroundTrigger, type VolumeStep } from '../../modules/eject-call';
import { useT } from '../i18n';
import { usePermissions } from '../settings/usePermissions';
import { updateSettings, useSettings } from '../state/settings';
import { AppText, Button, Row, Sheet } from '../ui/components';
import { radius, space, useColors } from '../ui/theme';

const MIN_STEPS = 2;
const MAX_STEPS = 5;

type Props = {
  onClose: () => void;
  onArm: (trigger: BackgroundTrigger) => void;
};

/** Ways to get a call while the phone is in a pocket. What is offered depends on the platform. */
export function HandsFreeSheet({ onClose, onArm }: Props) {
  const t = useT();
  const [{ backgroundTriggers }] = useState(() => EjectCall.getCapabilities());
  const { permissions, request } = usePermissions();
  const batteryDenied = permissions.some(
    ({ permission, status }) => permission === 'battery' && status === 'denied',
  );
  const arm = (trigger: BackgroundTrigger) => {
    onClose();
    onArm(trigger);
  };

  return (
    <Sheet
      visible
      onClose={onClose}
      title={t('handsFreeTitle')}
      actions={<Button kind="soft" label={t('close')} onPress={onClose} />}
    >
      <AppText color="muted">{t('handsFreeBody')}</AppText>
      {backgroundTriggers.includes('shake') && (
        <Way title={t('shakeTitle')} body={t('shakeBody')}>
          <Button label={t('turnOn')} onPress={() => arm('shake')} />
        </Way>
      )}
      {backgroundTriggers.includes('volume') && <VolumeWay onArm={() => arm('volume')} />}
      {backgroundTriggers.length === 0 && (
        <Way title={t('shortcutTitle')} body={t('shortcutBody')}>
          <Button
            label={t('shortcutAction')}
            onPress={() => void Linking.openURL('shortcuts://').catch(() => {})}
          />
        </Way>
      )}
      {backgroundTriggers.length > 0 && batteryDenied && (
        <Way body={t('batteryHint')}>
          <Button kind="soft" label={t('batteryAction')} onPress={() => request('battery')} />
        </Way>
      )}
    </Sheet>
  );
}

function VolumeWay({ onArm }: { onArm: () => void }) {
  const t = useT();
  const { volumePattern } = useSettings();
  const [recording, setRecording] = useState(false);
  const describe = (steps: VolumeStep[]) =>
    steps.map((step) => t(step === 'UP' ? 'volumeUp' : 'volumeDown')).join(' · ');

  return (
    <Way title={t('volumeTitle')} body={t('volumeBody')}>
      {recording ? (
        <Recorder describe={describe} onClose={() => setRecording(false)} />
      ) : (
        <>
          <View style={styles.row}>
            <Row
              label={t('volumePattern')}
              value={describe(volumePattern)}
              onPress={() => setRecording(true)}
            />
          </View>
          <Button
            label={t('turnOn')}
            onPress={volumePattern.length >= MIN_STEPS ? onArm : () => setRecording(true)}
          />
        </>
      )}
    </Way>
  );
}

type RecorderProps = {
  describe: (steps: VolumeStep[]) => string;
  onClose: () => void;
};

function Recorder({ describe, onClose }: RecorderProps) {
  const t = useT();
  const [steps, setSteps] = useState<VolumeStep[]>([]);

  useEffect(() => {
    const subscription = EjectCall.addListener('onVolumeStep', ({ step }) =>
      setSteps((previous) => [...previous, step].slice(0, MAX_STEPS)),
    );
    EjectCall.setVolumeRecording(true);
    return () => {
      EjectCall.setVolumeRecording(false);
      subscription.remove();
    };
  }, []);

  const save = () => {
    updateSettings({ volumePattern: steps });
    onClose();
  };
  return (
    <>
      <View accessibilityLiveRegion="polite" style={styles.steps}>
        <AppText>{describe(steps) || t('volumeRecord')}</AppText>
        <AppText variant="note" color="muted">
          {t('volumeRecordHint')}
        </AppText>
      </View>
      <Button label={t('save')} onPress={save} disabled={steps.length < MIN_STEPS} />
      <Button kind="text" label={t('cancel')} onPress={onClose} />
    </>
  );
}

function Way({ title, body, children }: { title?: string; body: string; children: ReactNode }) {
  const colors = useColors();
  return (
    <View style={[styles.way, { backgroundColor: colors.card }]}>
      <View style={styles.texts}>
        {title && <AppText accessibilityRole="header">{title}</AppText>}
        <AppText variant="note" color="muted">
          {body}
        </AppText>
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  way: { borderRadius: radius.card, padding: space.l, gap: space.m },
  texts: { gap: space.xs },
  row: { marginHorizontal: -space.l },
  steps: { alignItems: 'center', gap: space.xs, paddingVertical: space.m },
});
