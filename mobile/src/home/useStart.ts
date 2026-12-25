import * as Haptics from 'expo-haptics';
import { useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { EjectCall, type BackgroundTrigger, type StartResult } from '../../modules/eject-call';
import { getSettings } from '../state/settings';
import { systemScreenReady } from '../state/systemScreen';
import { duration } from '../ui/motion';

type Attempt = {
  start: () => Promise<StartResult>;
  /** Show the dark cover, because the phone rings at once. */
  cover: boolean;
  haptic: boolean;
};

export type Starter = {
  startCall: () => void;
  arm: (trigger: BackgroundTrigger) => void;
  covered: boolean;
  /** "Display over other apps" is off, so the user needs the guide. */
  needsOverlay: boolean;
  openOverlaySettings: () => void;
  dismissOverlay: () => void;
};

/** The phone's own call screen does not need it. */
const overlayMissing = () =>
  EjectCall.getPermission('overlay') === 'denied' &&
  !(getSettings().callStyle === 'system' && systemScreenReady());

/** No call is on its way or running. */
const isResting = () => ['idle', 'armed'].includes(EjectCall.getState().phase);

/** Timers stand still in the background, so a user who leaves meanwhile gets the call at once. */
const coverHasGrown = () =>
  new Promise<void>((resolve) => {
    const finish = () => {
      clearTimeout(timer);
      subscription.remove();
      resolve();
    };
    const timer = setTimeout(finish, duration.cover);
    const subscription = AppState.addEventListener('change', finish);
  });

/** Starts calls and background triggers, and asks for the one permission they cannot do without. */
export function useStart(onFail: () => void): Starter {
  const reducedMotion = useReducedMotion();
  const [covered, setCovered] = useState(false);
  const [needsOverlay, setNeedsOverlay] = useState(false);
  const waiting = useRef<Attempt | null>(null);
  /** The result of the start tells about a failure, so the history does not have to. */
  const isStarting = useRef(false);

  const askForOverlay = (attempt: Attempt) => {
    waiting.current = attempt;
    setNeedsOverlay(true);
  };

  const run = async (attempt: Attempt) => {
    if (overlayMissing()) return askForOverlay(attempt);
    setCovered(attempt.cover);
    if (attempt.haptic) void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    isStarting.current = true;
    // The call screen opens in an instant and would hide the cover.
    if (attempt.cover) await coverHasGrown();
    const result = await attempt.start().catch((): StartResult => 'unsupported');
    isStarting.current = false;
    if (result === 'ok') return;
    setCovered(false);
    if (result === 'needsOverlay') askForOverlay(attempt);
    // `busy` also stands for a real call. After a second tap our own call is already running.
    else if (result !== 'busy' || isResting()) onFail();
  };

  const continueWithOverlay = () => {
    const attempt = waiting.current;
    if (!attempt || overlayMissing()) return;
    waiting.current = null;
    setNeedsOverlay(false);
    void run(attempt);
  };

  // A call that had to wait can still be refused when it is due, for example by a Focus of iOS.
  useEffect(() => {
    const subscription = EjectCall.addListener('onHistoryChange', () => {
      if (!isStarting.current && EjectCall.getHistory()[0]?.reason === 'failed') onFail();
    });
    return () => subscription.remove();
  });

  // The user may also find the switch without our button.
  useEffect(() => {
    if (!needsOverlay) return;
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') continueWithOverlay();
    });
    return () => subscription.remove();
  });

  useEffect(() => {
    if (!covered) return;
    const uncoverAfterCall = () => {
      if (isResting()) setCovered(false);
    };
    const subscription = EjectCall.addListener('onStateChange', uncoverAfterCall);
    // In case the call never shows up: do not leave the user with a dark screen.
    const timer = setTimeout(uncoverAfterCall, 3000);
    return () => {
      subscription.remove();
      clearTimeout(timer);
    };
  }, [covered]);

  return {
    startCall: () => {
      if (!isResting() || isStarting.current) return;
      void run({
        start: () => EjectCall.startCall(),
        cover: getSettings().delaySeconds === 0 && !reducedMotion,
        haptic: true,
      });
    },
    arm: (trigger) =>
      void run({ start: () => EjectCall.arm(trigger), cover: false, haptic: false }),
    covered,
    needsOverlay,
    openOverlaySettings: () =>
      void EjectCall.requestPermission('overlay').then(continueWithOverlay, () => {}),
    dismissOverlay: () => {
      waiting.current = null;
      setNeedsOverlay(false);
    },
  };
}
