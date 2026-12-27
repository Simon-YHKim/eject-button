import { router } from 'expo-router';
import { Settings } from 'lucide-react-native';
import { useContext, useEffect, useState } from 'react';
import { AppState, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  FadeIn,
  FadeInDown,
  FadeOut,
  LayoutAnimationConfig,
  ReduceMotion,
  useReducedMotion,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EjectCall } from '../../modules/eject-call';
import { AddCallerSheet } from '../home/AddCallerSheet';
import { Choices } from '../home/Choices';
import { WaitContext } from '../home/DarkWait';
import { checkDelay } from '../home/delay';
import { DelaySheet } from '../home/DelaySheet';
import { EjectButton, RING_SPACE } from '../home/EjectButton';
import { HandsFreeSheet, isPad } from '../home/HandsFreeSheet';
import { Notice, type NoticeContent } from '../home/Notice';
import { OverlaySheet } from '../home/OverlaySheet';
import { LiveSentence } from '../home/LiveSentence';
import { Pictogram } from '../home/Pictogram';
import { useStart } from '../home/useStart';
import { useT } from '../i18n';
import { Banner, useExpectsBanner } from '../services/ads';
import { useCallState } from '../state/call';
import { removeCaller, type Caller } from '../state/callers';
import { AppText, Button, Group, Press, Row } from '../ui/components';
import { pane, placeButton, useLayout } from '../ui/layout';
import { duration, ease } from '../ui/motion';
import { BUTTON_CORNER } from '../ui/pictogram';
import { space, useColors } from '../ui/theme';

type OpenSheet = 'caller' | 'delay' | 'handsFree';

/** Room for the sentence and all choices at normal text size, so they fit without scrolling. */
const PANEL_HEIGHT = 320;
const HEADER_HEIGHT = 56;
const TILE = 28;
/** Google makes an anchored banner at most this high, and never more than a fifth of the screen. */
const MAX_BANNER_HEIGHT = 150;
/** On a phone the banner has the shape of 320 x 100 (measured on Android at 360 and 411 dp). */
const BANNER_ASPECT = 100 / 320;

export default function Home() {
  const t = useT();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { width, height, fontScale } = useWindowDimensions();
  const { twoPane, buttonSize, maxContentWidth } = useLayout();
  const { phase } = useCallState();
  const wait = useContext(WaitContext);
  const expectsBanner = useExpectsBanner();
  const [hasTriggers] = useState(() => EjectCall.getCapabilities().backgroundTriggers.length > 0);
  const [sheet, setSheet] = useState<OpenSheet | null>(null);
  const [notice, setNotice] = useState<NoticeContent | null>(null);
  const starter = useStart(() => setNotice({ text: t('startFailed') }));
  const swap = useSwapAnimation();
  useCheckedDelay();

  const button = placeButton({
    height: height - insets.top - insets.bottom - HEADER_HEIGHT,
    size: buttonSize,
    around: 2 * RING_SPACE + space.s,
    choices: PANEL_HEIGHT * fontScale,
    banner: expectsBanner ? Math.min(MAX_BANNER_HEIGHT, height * 0.2, width * BANNER_ASPECT) : 0,
    twoPane,
  });

  const closeSheet = () => setSheet(null);
  const closeNotice = () => setNotice(null);

  const remove = (caller: Caller) => {
    const undo = removeCaller(caller);
    setNotice({
      text: t('callerRemoved', { name: caller.name }),
      action: { label: t('undo'), onPress: undo },
    });
  };

  return (
    <View
      style={[
        styles.fill,
        {
          backgroundColor: colors.bg,
          paddingTop: insets.top,
          paddingBottom: insets.bottom,
          paddingLeft: insets.left,
          paddingRight: insets.right,
        },
      ]}
    >
      <View style={styles.header}>
        <View aria-hidden style={[styles.tile, { backgroundColor: colors.accent }]}>
          <Pictogram height={TILE * 0.66} />
        </View>
        <AppText
          variant="sentence"
          color="accentText"
          accessibilityRole="header"
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.7}
          maxFontSizeMultiplier={1.4}
          style={styles.fill}
        >
          {t('appName')}
        </AppText>
        <Press
          onPress={() => router.push('/settings')}
          accessibilityLabel={t('settings')}
          style={styles.settings}
        >
          <Settings color={colors.text} size={24} strokeWidth={1.75} />
        </Press>
      </View>

      <View style={[styles.body, twoPane && styles.row]}>
        <View
          style={[
            styles.buttonPane,
            twoPane ? styles.paneCentered : styles.paneAbovePanel,
            { height: button.paneHeight },
          ]}
        >
          <EjectButton size={button.size} onPress={starter.startCall} covered={starter.covered} />
        </View>
        <ScrollView
          style={styles.fill}
          contentContainerStyle={[
            styles.panelContent,
            { maxWidth: maxContentWidth },
            twoPane && styles.panelCentered,
          ]}
        >
          <LayoutAnimationConfig skipEntering>
            <LiveSentence />
            {phase === 'idle' ? (
              <Animated.View key="choices" {...swap} style={styles.choices}>
                <Choices
                  onAddCaller={() => {
                    closeNotice();
                    setSheet('caller');
                  }}
                  onRemoveCaller={remove}
                  onCustomDelay={() => setSheet('delay')}
                />
                <Group>
                  <Row
                    label={t('handsFree')}
                    note={t(
                      hasTriggers ? 'handsFreeOff' : isPad() ? 'handsFreeIpad' : 'handsFreeIos',
                    )}
                    onPress={() => setSheet('handsFree')}
                  />
                </Group>
              </Animated.View>
            ) : (
              <Animated.View key="cancel" {...swap}>
                <Button
                  label={t(phase === 'armed' ? 'stopWaiting' : 'cancel')}
                  onPress={() => EjectCall.cancel()}
                />
                {wait?.waiting && (
                  <AppText
                    variant="note"
                    color="muted"
                    style={{ textAlign: 'center', marginTop: space.s }}
                  >
                    {t('darkWait')}
                  </AppText>
                )}
              </Animated.View>
            )}
          </LayoutAnimationConfig>
        </ScrollView>
        {notice && <Notice content={notice} onClose={closeNotice} />}
      </View>

      {!wait?.covered && <Banner />}

      {sheet === 'caller' && <AddCallerSheet onClose={closeSheet} />}
      {sheet === 'delay' && <DelaySheet onClose={closeSheet} />}
      {sheet === 'handsFree' && <HandsFreeSheet onClose={closeSheet} onArm={starter.arm} />}
      <OverlaySheet starter={starter} />
    </View>
  );
}

/** The user can change permissions whenever the app is in the background. */
function useCheckedDelay() {
  useEffect(() => {
    checkDelay();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') checkDelay();
    });
    return () => subscription.remove();
  }, []);
}

/** The choices and the cancel control trade places with a fade and a small shift. */
function useSwapAnimation() {
  const reducedMotion = useReducedMotion();
  const fadeIn = FadeIn.duration(duration.swapPanel).reduceMotion(ReduceMotion.Never);
  const shiftIn = FadeInDown.duration(duration.swapPanel)
    .easing(ease)
    .withInitialValues({ transform: [{ translateY: 8 }] });
  return {
    entering: reducedMotion ? fadeIn : shiftIn,
    exiting: FadeOut.duration(duration.press).reduceMotion(ReduceMotion.Never),
  };
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    height: HEADER_HEIGHT,
    paddingLeft: space.l,
    paddingRight: space.xs,
  },
  tile: {
    width: TILE,
    height: TILE,
    borderRadius: TILE * BUTTON_CORNER,
    marginRight: space.s,
    alignItems: 'center',
    justifyContent: 'center',
  },
  settings: { alignItems: 'center', justifyContent: 'center' },
  // The cover of an immediate call grows out of the button over everything else.
  body: { flex: 1, zIndex: 1 },
  row: { flexDirection: 'row' },
  buttonPane: { alignItems: 'center', zIndex: 1 },
  paneCentered: { ...pane, justifyContent: 'center' },
  paneAbovePanel: { justifyContent: 'flex-end', paddingBottom: space.s },
  panelContent: {
    width: '100%',
    alignSelf: 'center',
    paddingHorizontal: space.l,
    paddingBottom: space.l,
    gap: space.l,
  },
  panelCentered: { flexGrow: 1, justifyContent: 'center' },
  choices: { gap: space.m },
});
