import { useCallback, useRef, useState } from 'react';
import { type ScrollViewInstance, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaInsetsContext, useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  CallPreview,
  EjectCall,
  type CallPreviewProps,
  type CallStyle,
} from '../../modules/eject-call';
import { callStrings, getLanguage, useT } from '../i18n';
import { CallBackground } from '../settings/CallBackground';
import { STYLE_NAMES } from '../settings/callStyles';
import { Choice } from '../settings/Choice';
import { SystemScreenSheet } from '../settings/SystemScreenSheet';
import { useCallers } from '../state/profile';
import { updateSettings, useSettings } from '../state/settings';
import { systemScreenReady } from '../state/systemScreen';
import { AppText, Chip, Group, Screen } from '../ui/components';
import { useLayout } from '../ui/layout';
import { radius, space, useColors } from '../ui/theme';

/** Width to height of the phone that the native preview draws. */
const PHONE_ASPECT = 412 / 892;

export default function CallStyleScreen() {
  const t = useT();
  const colors = useColors();
  const settings = useSettings();
  const { selected: caller } = useCallers();
  const { twoPane } = useLayout();
  const window = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [{ callStyles, autoStyle }] = useState(() => EjectCall.getCapabilities());
  const [phase, setPhase] = useState<CallPreviewProps['phase']>('ringing');

  const [settingUp, setSettingUp] = useState(false);
  const scroll = useRef<ScrollViewInstance>(null);

  // iOS has only its own call screen, so there is nothing to choose.
  const onlySystem = autoStyle === 'system';
  const usesSystem = onlySystem || settings.callStyle === 'system';
  const shownStyle = onlySystem || settings.callStyle === 'auto' ? autoStyle : settings.callStyle;
  const height = twoPane
    ? Math.min(window.height - insets.top - insets.bottom - space.xxl, 640)
    : Math.min(Math.max(window.height * 0.5, 280), 520);

  const choose = (callStyle: CallStyle) => {
    if (callStyle === 'system' && !systemScreenReady()) setSettingUp(true);
    else updateSettings({ callStyle });
  };
  const useSystem = useCallback(() => {
    updateSettings({ callStyle: 'system' });
    setSettingUp(false);
  }, []);

  const notes: Partial<Record<CallStyle, string>> = {
    auto: t('styleAutoBody', { style: t(STYLE_NAMES[autoStyle]) }),
    system: t('styleSystemBody'),
  };

  // The phone app cannot be previewed.
  const preview =
    usesSystem && !onlySystem ? null : (
      <View
        accessible
        accessibilityRole="image"
        accessibilityLabel={t(STYLE_NAMES[shownStyle])}
        style={[styles.phone, { height, backgroundColor: colors.line }]}
      >
        <CallPreview
          style={shownStyle}
          callerName={caller.name}
          callerLabel={caller.labels[0]}
          photo={settings.callPhoto}
          phase={phase}
          strings={callStrings(getLanguage())}
        />
      </View>
    );

  const choices = onlySystem ? (
    <>
      <AppText>{t('styleSystemBody')}</AppText>
      <AppText color="muted">{t('systemContactHint')}</AppText>
    </>
  ) : (
    <>
      {preview && (
        <View accessibilityRole="radiogroup" style={styles.phases}>
          <Chip
            label={t('previewRinging')}
            selected={phase === 'ringing'}
            onPress={() => setPhase('ringing')}
          />
          <Chip
            label={t('previewInCall')}
            selected={phase === 'inCall'}
            onPress={() => setPhase('inCall')}
          />
        </View>
      )}
      <Group>
        {callStyles.map((callStyle) => (
          <Choice
            key={callStyle}
            label={t(STYLE_NAMES[callStyle])}
            note={notes[callStyle]}
            selected={settings.callStyle === callStyle}
            onPress={() => choose(callStyle)}
          />
        ))}
      </Group>
      {usesSystem ? (
        <>
          <AppText color="muted">
            {t(autoStyle === 'oneui' ? 'systemContactHintGalaxy' : 'systemContactHint')}
          </AppText>
          <AppText color="muted">{t('systemNote')}</AppText>
        </>
      ) : (
        <>
          <CallBackground onChange={() => scroll.current?.scrollTo({ y: 0 })} />
          {callStyles.includes('system') && (
            <AppText variant="note" color="muted">
              {t('callBackgroundNote', { style: t('styleSystem') })}
            </AppText>
          )}
        </>
      )}
      {settingUp && <SystemScreenSheet onClose={() => setSettingUp(false)} onReady={useSystem} />}
    </>
  );

  if (!twoPane || !preview) {
    return (
      <Screen title={t('callScreen')} scrollRef={scroll}>
        {preview}
        {choices}
      </Screen>
    );
  }
  return (
    <View style={[styles.panes, { backgroundColor: colors.bg }]}>
      <SafeAreaInsetsContext.Provider value={{ ...insets, right: 0 }}>
        <View style={styles.pane}>
          <Screen title={t('callScreen')}>{choices}</Screen>
        </View>
      </SafeAreaInsetsContext.Provider>
      <View
        style={[
          styles.pane,
          styles.previewPane,
          { paddingTop: insets.top, paddingBottom: insets.bottom, paddingRight: insets.right },
        ]}
      >
        {preview}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  phone: {
    aspectRatio: PHONE_ASPECT,
    alignSelf: 'center',
    borderRadius: radius.card,
    overflow: 'hidden',
  },
  phases: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: space.s },
  panes: { flex: 1, flexDirection: 'row' },
  pane: { flex: 1 },
  previewPane: { justifyContent: 'center' },
});
