import * as StoreReview from 'expo-store-review';
import { AppState, Linking, Platform, Share } from 'react-native';

import { EjectCall, type HistoryEntry } from '../../../modules/eject-call';
import { translate, type Translate } from '../../i18n';
import { getSettings, updateSettings } from '../../state/settings';
import { maybeAskForReview, rateApp, shareApp } from '../growth';

jest.mock('expo-store-review', () => ({ requestReview: jest.fn(), storeUrl: jest.fn() }));
jest.mock('expo-web-browser', () => ({ openBrowserAsync: jest.fn() }));

const PLAY_STORE = 'https://play.google.com/store/apps/details?id=com.simonykim.ejectbutton';
const APP_STORE = 'https://apps.apple.com/app/id1';
const t: Translate = (key) => translate('en', key);

const shared = { action: Share.sharedAction as string, activityType: undefined };
const share = jest.spyOn(Share, 'share');
const openURL = jest.spyOn(Linking, 'openURL');
const storeUrl = jest.mocked(StoreReview.storeUrl);
const requestReview = jest.mocked(StoreReview.requestReview);

beforeEach(() => {
  jest.clearAllMocks();
  jest.spyOn(console, 'warn').mockImplementation(() => undefined);
  jest.replaceProperty(Platform, 'OS', 'android');
  storeUrl.mockReturnValue(null);
  openURL.mockResolvedValue(undefined);
  updateSettings({ hasShared: false });
});

describe('sharing', () => {
  test('sends the link to the real store page and lifts the limit', async () => {
    share.mockResolvedValue(shared);
    expect(await shareApp(t)).toBe(true);
    expect(share).toHaveBeenCalledWith({ message: `${t('shareMessage')}\n${PLAY_STORE}` });
    expect(getSettings().hasShared).toBe(true);
  });

  test.each([
    [
      'closes the sheet',
      () => share.mockResolvedValue({ ...shared, action: Share.dismissedAction }),
    ],
    ['gets an error', () => share.mockRejectedValue(new Error('no app'))],
  ])('changes nothing when the user %s', async (_, prepare) => {
    prepare();
    expect(await shareApp(t)).toBe(false);
    expect(getSettings().hasShared).toBe(false);
  });

  test('uses the App Store page on iOS once there is one', async () => {
    jest.replaceProperty(Platform, 'OS', 'ios');
    storeUrl.mockReturnValue(APP_STORE);
    share.mockResolvedValue(shared);
    await shareApp(t);
    expect(share.mock.calls[0][0]).toEqual({ message: `${t('shareMessage')}\n${APP_STORE}` });
  });
});

test('opens the store page to rate the app', async () => {
  await rateApp();
  expect(openURL).toHaveBeenLastCalledWith(PLAY_STORE);

  jest.replaceProperty(Platform, 'OS', 'ios');
  storeUrl.mockReturnValue(APP_STORE);
  await rateApp();
  expect(openURL).toHaveBeenLastCalledWith(`${APP_STORE}?action=write-review`);
});

describe('asking for a review', () => {
  const HOUR = 60 * 60_000;
  const lastCall = (endedAgo: number) =>
    jest
      .mocked(EjectCall.getHistory)
      .mockReturnValue([{ at: Date.now() - endedAgo - 5000, durationSeconds: 5 } as HistoryEntry]);

  beforeEach(() => {
    AppState.currentState = 'active';
    updateSettings({ callCount: 3, reviewRequested: false });
    lastCall(HOUR);
    requestReview.mockResolvedValue(undefined);
  });

  test('happens once, from the third call on', async () => {
    updateSettings({ callCount: 2 });
    await maybeAskForReview();
    expect(requestReview).not.toHaveBeenCalled();

    updateSettings({ callCount: 4 });
    await maybeAskForReview();
    await maybeAskForReview();
    expect(requestReview).toHaveBeenCalledTimes(1);
  });

  test('counts calls that native added since the settings were read', async () => {
    updateSettings({ callCount: 2 });
    EjectCall.updateSettings({ callCount: 3 });
    await maybeAskForReview();
    expect(requestReview).toHaveBeenCalledTimes(1);
  });

  test('never happens straight after a call', async () => {
    lastCall(60_000);
    await maybeAskForReview();
    expect(requestReview).not.toHaveBeenCalled();
  });

  test('waits for the next call when the history was cleared', async () => {
    jest.mocked(EjectCall.getHistory).mockReturnValue([]);
    await maybeAskForReview();
    expect(requestReview).not.toHaveBeenCalled();
  });

  test('never happens outside the app or while something runs', async () => {
    AppState.currentState = 'background';
    await maybeAskForReview();
    AppState.currentState = 'active';
    jest.mocked(EjectCall.getState).mockReturnValueOnce({
      phase: 'armed',
      trigger: 'shake',
      firesAt: null,
      answeredAt: null,
    });
    await maybeAskForReview();
    expect(requestReview).not.toHaveBeenCalled();
  });

  test('is tried again later when the store does not answer', async () => {
    requestReview.mockRejectedValueOnce(new Error('offline'));
    await maybeAskForReview();
    expect(getSettings().reviewRequested).toBe(false);
  });
});
