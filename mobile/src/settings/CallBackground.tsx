import { useRef, useState } from 'react';

import { EjectCall } from '../../modules/eject-call';
import { useT } from '../i18n';
import { updateSettings, useSettings } from '../state/settings';
import { AppText, Group, Row } from '../ui/components';

/** The picture behind the calls that we draw. */
export function CallBackground({ onChange }: { onChange: () => void }) {
  const t = useT();
  const { callPhoto } = useSettings();
  const [failed, setFailed] = useState(false);
  // Only one picker can hand over its photo.
  const picking = useRef(false);

  const set = (photo: string | null) => {
    updateSettings({ callPhoto: photo });
    onChange();
  };
  const pick = async () => {
    if (picking.current) return;
    picking.current = true;
    setFailed(false);
    try {
      const photo = await EjectCall.pickCallPhoto();
      if (photo) set(photo);
    } catch {
      setFailed(true);
    } finally {
      picking.current = false;
    }
  };

  return (
    <>
      <Group title={t('callBackground')}>
        <Row label={t('pickPhoto')} onPress={pick} />
        {callPhoto && (
          // A photo that is still being copied would come back.
          <Row label={t('removePhoto')} onPress={() => !picking.current && set(null)} />
        )}
      </Group>
      {failed && <AppText accessibilityLiveRegion="polite">{t('photoFailed')}</AppText>}
    </>
  );
}
