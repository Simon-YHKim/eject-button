import { act, render } from '@testing-library/react-native';
import { AppState } from 'react-native';
import {
  AdsConsent,
  InterstitialAd,
  MobileAds,
  type AdsConsentInfo,
} from 'react-native-google-mobile-ads';

import { EjectCall, type HistoryEntry } from '../../../modules/eject-call';
import { updateSettings } from '../../state/settings';
import { Banner, initAds, openAdPrivacy, showInterstitialAfterCall } from '../ads';

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('react-native-google-mobile-ads', () => {
  const sdk = { initialize: jest.fn(async () => []) };
  const interstitial = {
    loaded: true,
    load: jest.fn(),
    show: jest.fn(async () => undefined),
    destroy: jest.fn(),
    addAdEventListener: (_type: string, listener: () => void) => {
      interstitial.onClosed = listener;
    },
    onClosed: () => undefined as void,
  };
  return {
    AdEventType: { CLOSED: 'closed' },
    AdsConsent: {
      requestInfoUpdate: jest.fn(),
      loadAndShowConsentFormIfRequired: jest.fn(),
      showPrivacyOptionsForm: jest.fn(),
      getConsentInfo: jest.fn(),
      getGdprApplies: jest.fn(async () => false),
      getPurposeConsents: jest.fn(async () => ''),
    },
    AdsConsentPrivacyOptionsRequirementStatus: { REQUIRED: 'REQUIRED' },
    BannerAd: 'BannerAd',
    BannerAdSize: { LARGE_ANCHORED_ADAPTIVE_BANNER: 'LARGE_ANCHORED_ADAPTIVE_BANNER' },
    InterstitialAd: { createForAdRequest: jest.fn(() => interstitial) },
    MobileAds: () => sdk,
    TestIds: { ADAPTIVE_BANNER: 'test-banner', INTERSTITIAL: 'test-interstitial' },
    useForeground: jest.fn(),
  };
});

const MINUTE = 60_000;
const NOON = Date.UTC(2027, 0, 15, 12);

const ump = jest.mocked(AdsConsent);
const native = jest.mocked(EjectCall);
const createAd = jest.mocked(InterstitialAd.createForAdRequest);
const startSdk = jest.mocked(MobileAds().initialize);
/** The mock returns this same object for every request. */
const ad = createAd('') as unknown as {
  loaded: boolean;
  load: jest.Mock;
  show: jest.Mock;
  onClosed: () => void;
};

function answerConsent(canRequestAds: boolean) {
  ump.getConsentInfo.mockResolvedValue({ canRequestAds } as AdsConsentInfo);
}

let history: HistoryEntry[] = [];
/** Ends an answered call now and gives the app a chance to show an ad. */
async function finishCall(reason: HistoryEntry['reason'] = 'hungUp') {
  const entry = { reason, at: Date.now(), durationSeconds: 0 } as HistoryEntry;
  history = [entry, ...history];
  await showInterstitialAfterCall();
}

async function bannerIsShown() {
  const { toJSON, unmount } = await render(<Banner />);
  const shown = toJSON() !== null;
  await unmount();
  return shown;
}

beforeEach(() => {
  jest.useFakeTimers({ now: NOON, doNotFake: ['queueMicrotask', 'setImmediate', 'nextTick'] });
  jest.spyOn(console, 'warn').mockImplementation(() => undefined);
  jest.clearAllMocks();
  AppState.currentState = 'active';
  native.getHistory.mockImplementation(() => history);
  updateSettings({ isPremium: false, adsRemoved: false, callCount: 5 });
});

// The tests below run in order, like one long session of the app.
describe('before ads are allowed', () => {
  afterEach(async () => {
    expect(startSdk).not.toHaveBeenCalled();
    expect(createAd).not.toHaveBeenCalled();
    expect(await bannerIsShown()).toBe(false);
  });

  test('nothing happens without consent', async () => {
    answerConsent(false);
    await initAds();
    expect(ump.loadAndShowConsentFormIfRequired).toHaveBeenCalled();
  });

  test('nothing happens when the consent state cannot be read', async () => {
    ump.getConsentInfo.mockRejectedValue(new Error('no answer'));
    await initAds();
  });

  test('the form waits until the first call was made', async () => {
    answerConsent(false);
    updateSettings({ callCount: 0 });
    await initAds();
    expect(ump.requestInfoUpdate).toHaveBeenCalled();
    expect(ump.loadAndShowConsentFormIfRequired).not.toHaveBeenCalled();
  });

  test('the form does not cover a running countdown', async () => {
    answerConsent(false);
    native.getState.mockReturnValueOnce({
      phase: 'countdown',
      trigger: 'button',
      firesAt: NOON,
      answeredAt: null,
    });
    await initAds();
    expect(ump.loadAndShowConsentFormIfRequired).not.toHaveBeenCalled();
  });

  test.each([{ isPremium: true }, { adsRemoved: true }])(
    '%p users are left alone',
    async (paid) => {
      answerConsent(true);
      updateSettings(paid);
      await initAds();
      expect(ump.loadAndShowConsentFormIfRequired).not.toHaveBeenCalled();
    },
  );
});

describe('with consent', () => {
  test('starts the SDK once, loads one full-screen ad and shows the banner', async () => {
    answerConsent(true);
    // Offline: the consent from an earlier start is enough.
    ump.requestInfoUpdate.mockRejectedValueOnce(new Error('offline'));
    await initAds();
    await openAdPrivacy();
    expect(startSdk).toHaveBeenCalledTimes(1);
    expect(createAd).toHaveBeenCalledTimes(1);
    expect(createAd).toHaveBeenCalledWith('test-interstitial');
    expect(await bannerIsShown()).toBe(true);
  });

  test('a release build uses its own unit IDs and shows no banner without them', async () => {
    const globals = globalThis as unknown as { __DEV__: boolean };
    globals.__DEV__ = false;
    expect(await bannerIsShown()).toBe(false);
    process.env.EXPO_PUBLIC_ADMOB_BANNER_IOS = 'real-banner';
    const { toJSON } = await render(<Banner />);
    expect(toJSON()?.props.unitId).toBe('real-banner');
    globals.__DEV__ = true;
  });

  test('the banner goes away as soon as the user pays', async () => {
    const { toJSON } = await render(<Banner />);
    expect(toJSON()).not.toBeNull();
    await act(async () => updateSettings({ isPremium: true }));
    expect(toJSON()).toBeNull();
  });

  test.each([{ isPremium: true }, { adsRemoved: true }])(
    'no full-screen ad for %p',
    async (paid) => {
      updateSettings(paid);
      await finishCall();
      expect(ad.show).not.toHaveBeenCalled();
    },
  );

  test('no full-screen ad after a declined call or a real call', async () => {
    await finishCall('declined');
    await finishCall('realCall');
    expect(ad.show).not.toHaveBeenCalled();
  });

  test('no full-screen ad long after the call or outside the app', async () => {
    AppState.currentState = 'background';
    await finishCall();
    AppState.currentState = 'active';
    jest.setSystemTime(NOON + 2 * MINUTE);
    await showInterstitialAfterCall();
    expect(ad.show).not.toHaveBeenCalled();
  });

  test('loads again instead of showing when no ad is ready', async () => {
    ad.loaded = false;
    await finishCall();
    ad.loaded = true;
    expect(ad.show).not.toHaveBeenCalled();
    expect(ad.load).toHaveBeenCalled();
  });

  test('drops an ad that is older than an hour', async () => {
    jest.setSystemTime(NOON + 61 * MINUTE);
    await finishCall();
    expect(ad.show).not.toHaveBeenCalled();
    expect(createAd).toHaveBeenCalledTimes(1);
  });

  test('shows at most one per minute and ten per UTC day', async () => {
    const midnight = Date.UTC(2027, 0, 16);
    const showsAt = async (time: number) => {
      jest.setSystemTime(time);
      ad.onClosed(); // loads a fresh ad
      ad.show.mockClear();
      await finishCall();
      return ad.show.mock.calls.length > 0;
    };
    history = [];
    expect(await showsAt(midnight)).toBe(true);
    expect(await showsAt(midnight + MINUTE / 2)).toBe(false);

    history = history.slice(0, 1);
    for (let n = 1; n < 10; n++) expect(await showsAt(midnight + n * MINUTE)).toBe(true);
    expect(await showsAt(midnight + 10 * MINUTE)).toBe(false);

    history = []; // cleared by the user
    expect(await showsAt(midnight + 11 * MINUTE)).toBe(false);
    expect(await showsAt(midnight + 24 * 60 * MINUTE)).toBe(true);
  });

  test('the history keeps the daily limit when the app was restarted', async () => {
    jest.setSystemTime(Date.UTC(2027, 0, 20, 12));
    ad.onClosed();
    history = Array.from({ length: 10 }, (_, n) => ({
      ...({ reason: 'hungUp', durationSeconds: 0 } as HistoryEntry),
      at: Date.now() - (n + 5) * MINUTE,
    }));
    await finishCall();
    expect(ad.show).not.toHaveBeenCalled();
  });
});
