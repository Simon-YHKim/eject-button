import { useRef } from 'react';
import { AppState, Platform, useWindowDimensions } from 'react-native';
import {
  AdEventType,
  BannerAd,
  BannerAdSize,
  InterstitialAd,
  MobileAds,
  TestIds,
  useForeground,
} from 'react-native-google-mobile-ads';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EjectCall } from '../../modules/eject-call';
import { getSettings, seesAds, useSettings } from '../state/settings';
import { initAnalytics } from './analytics';
import { changeConsent, consent, gatherConsent } from './consent';
import { observable } from './observable';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

const MIN_INTERVAL = MINUTE;
const MAX_PER_DAY = 10;
/** Later than this after hanging up, an ad would only surprise. */
const MAX_WAIT_AFTER_CALL = MINUTE;
/** Google does not pay for ads that are older. */
const MAX_AD_AGE = HOUR;

function unitIds(): { banner?: string; interstitial?: string } {
  if (__DEV__) return { banner: TestIds.ADAPTIVE_BANNER, interstitial: TestIds.INTERSTITIAL };
  if (Platform.OS === 'ios') {
    return {
      banner: process.env.EXPO_PUBLIC_ADMOB_BANNER_IOS,
      interstitial: process.env.EXPO_PUBLIC_ADMOB_INTERSTITIAL_IOS,
    };
  }
  return {
    banner: process.env.EXPO_PUBLIC_ADMOB_BANNER_ANDROID,
    interstitial: process.env.EXPO_PUBLIC_ADMOB_INTERSTITIAL_ANDROID,
  };
}

/** True once consent allows ads and the SDK runs. Nothing requests an ad before that. */
const started = observable(false);

/** Asks for consent where the law requires it, then starts the ad SDK. No ads before that. */
export async function initAds(): Promise<void> {
  await gatherConsent();
  await startSdk();
}

async function startSdk(): Promise<void> {
  if (started.get() || !consent.get()?.ads || !seesAds(getSettings())) return;
  await MobileAds().initialize();
  started.set(true);
  loadInterstitial();
}

/** Whether to keep room for a banner. It may still take a while, or not come at all. */
export function useExpectsBanner(): boolean {
  return seesAds(useSettings()) && !!unitIds().banner;
}

/** A banner for free users, or nothing. Takes only the height it really needs. */
export function Banner() {
  const window = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const isExpected = useExpectsBanner();
  const ready = started.useValue();
  const ref = useRef<BannerAd>(null);

  // iOS may drop the content of a banner while the app is suspended and would show a blank one.
  useForeground(() => {
    if (Platform.OS === 'ios') ref.current?.load();
  });

  const unitId = unitIds().banner;
  if (!isExpected || !ready || !unitId) return null;
  return (
    <BannerAd
      ref={ref}
      unitId={unitId}
      size={BannerAdSize.LARGE_ANCHORED_ADAPTIVE_BANNER}
      width={Math.floor(window.width - insets.left - insets.right)}
    />
  );
}

let interstitial: { ad: InterstitialAd; requestedAt: number } | null = null;
/** When interstitials were shown since the app started. */
const shownAt: number[] = [];

function loadInterstitial(): void {
  const unitId = unitIds().interstitial;
  if (!unitId) return;
  interstitial?.ad.destroy();
  const ad = InterstitialAd.createForAdRequest(unitId);
  ad.addAdEventListener(AdEventType.CLOSED, loadInterstitial);
  ad.load();
  interstitial = { ad, requestedAt: Date.now() };
}

/** Only after a call the user ended, not after a real call that interrupted it. */
function justHungUp(): boolean {
  const [last] = EjectCall.getHistory();
  if (last?.reason !== 'hungUp' || last.at === null) return false;
  return Date.now() - (last.at + last.durationSeconds * 1000) < MAX_WAIT_AFTER_CALL;
}

/**
 * The saved settings have no place for an ad counter. The history stands in for it after a
 * restart: each answered call brings at most one ad, so only the first ten of a day may.
 */
function withinLimits(): boolean {
  const now = Date.now();
  const isToday = (time: number | null) =>
    time !== null && Math.floor(time / DAY) === Math.floor(now / DAY);
  const answeredToday = EjectCall.getHistory().filter(
    ({ reason, at }) => reason === 'hungUp' && isToday(at),
  );
  return (
    now - (shownAt.at(-1) ?? 0) >= MIN_INTERVAL &&
    shownAt.filter(isToday).length < MAX_PER_DAY &&
    answeredToday.length <= MAX_PER_DAY
  );
}

/** Shows a full-screen ad if one is ready and the limits allow it. */
export async function showInterstitialAfterCall(): Promise<void> {
  const calm = AppState.currentState === 'active' && EjectCall.getState().phase === 'idle';
  if (!interstitial || !calm || !seesAds(getSettings())) return;
  if (!justHungUp() || !withinLimits()) return;

  const { ad, requestedAt } = interstitial;
  if (!ad.loaded) {
    // Tries again after a failure. Does nothing while the first request is still running.
    ad.load();
  } else if (Date.now() - requestedAt > MAX_AD_AGE) {
    loadInterstitial();
  } else {
    shownAt.push(Date.now());
    await ad.show().catch(loadInterstitial);
  }
}

/** True where the user must be able to change the ad consent later. */
export function useAdPrivacyRequired(): boolean {
  return consent.useValue()?.changeable ?? false;
}

export async function openAdPrivacy(): Promise<void> {
  try {
    await changeConsent();
    await initAnalytics();
    await startSdk();
  } catch (error) {
    console.warn('Ad privacy choices could not be opened', error);
  }
}
