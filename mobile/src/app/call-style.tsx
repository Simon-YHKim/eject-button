import { useCallback, useRef, useState } from 'react';
import { type ScrollViewInstance, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaInsetsContext, useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  CallPreview,
  EjectCall,
  type CallPreviewProps,
  type CallStyle,
} from '../../modules/eject-call';
import { CallFace } from '../call/CallFace';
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

/** The phone in the preview. */
const PHONE = { width: 412, height: 892 };
/** The status bar and the home indicator of a recent iPhone. */
const PHONE_INSETS = { top: 59, bottom: 34, left: 0, right: 0 };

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

  // iOS chooses the screen when the phone rings.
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
        accessibilityLabel={t(STYLE_NAMES[onlySystem ? 'auto' : shownStyle])}
        style={[styles.phone, { height, backgroundColor: colors.line }]}
      >
        {onlySystem ? (
          <View
            pointerEvents="none"
            style={[
              PHONE,
              { transformOrigin: 'top left', transform: [{ scale: height / PHONE.height }] },
            ]}
          >
            <CallFace
              name={caller.name}
              label={caller.labels[0]}
              seconds={phase === 'inCall' ? 0 : null}
              photo={settings.callPhoto}
              insets={PHONE_INSETS}
            />
          </View>
        ) : (
          <CallPreview
            style={shownStyle}
            callerName={caller.name}
            callerLabel={caller.labels[0]}
            photo={settings.callPhoto}
            phase={phase}
            strings={callStrings(getLanguage())}
          />
        )}
      </View>
    );

  const choices = (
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
      {!onlySystem && (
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
      )}
      {onlySystem ? (
        <>
          <CallBackground onChange={() => scroll.current?.scrollTo({ y: 0 })} />
          <AppText variant="note" color="muted">
            {t('callBackgroundNoteIos')}
          </AppText>
          <AppText color="muted">{t('callScreenIos')}</AppText>
          <AppText color="muted">{t('systemContactHint')}</AppText>
        </>
      ) : usesSystem ? (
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
    aspectRatio: PHONE.width / PHONE.height,
    alignSelf: 'center',
    borderRadius: radius.card,
    overflow: 'hidden',
  },
  phases: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: space.s },
  panes: { flex: 1, flexDirection: 'row' },
  pane: { flex: 1 },
  previewPane: { justifyContent: 'center' },
});
