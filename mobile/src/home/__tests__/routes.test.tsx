import { act, fireEvent, screen, userEvent } from '@testing-library/react-native';
import { NavigationBar } from 'expo-navigation-bar';
import { router } from 'expo-router';
import { renderRouter } from 'expo-router/testing-library';
import { AccessibilityInfo, AppState, Platform, View, type AppStateStatus } from 'react-native';

import {
  EjectCall,
  type CallState,
  type EjectCallEvents,
  type Phase,
} from '../../../modules/eject-call';
import RootLayout from '../../app/_layout';
import CallScreen from '../../app/call';
import Home from '../../app/index';
import Intro from '../../app/intro';
import en from '../../i18n/en.json';
import { Banner, showInterstitialAfterCall } from '../../services/ads';
import { maybeAskForReview } from '../../services/growth';
import { RingtoneRow } from '../../settings/RingtoneRow';
import { updateSettings } from '../../state/settings';
import { Sheet } from '../../ui/components';

jest.mock('expo-navigation-bar', () => ({ NavigationBar: jest.fn(() => null) }));
jest.mock('../../services/ads', () => ({
  Banner: jest.fn(() => null),
  useExpectsBanner: () => false,
  showInterstitialAfterCall: jest.fn(async () => undefined),
}));
jest.mock('../../services/growth', () => ({ maybeAskForReview: jest.fn(async () => undefined) }));
jest.mock('../../services/start', () => ({ useAppServices: jest.fn() }));
// `renderRouter` replaces Reanimated by a mock without shared values outside of components.
jest.mock('../../ui/splash', () => ({
  splashProgress: { get: () => 0 },
  leaveSplash: jest.fn(),
  returnToSplash: jest.fn(),
}));

const native = jest.mocked(EjectCall);
const stateListeners = new Set<EjectCallEvents['onStateChange']>();
const appStateListeners = new Set<(state: AppStateStatus) => void>();

function change(phase: Phase, inApp?: boolean) {
  const state: CallState = {
    phase,
    trigger: 'button',
    inApp,
    firesAt: phase === 'countdown' ? Date.now() + 25_000 : null,
    answeredAt: phase === 'inCall' ? Date.now() : null,
  };
  native.getState.mockReturnValue(state);
  return act(() => stateListeners.forEach((listener) => listener(state)));
}

async function finishCall(inApp?: boolean) {
  await change('ringing', inApp);
  await change('inCall', inApp);
  await change('idle');
}

/** Moves the app to the front or the back. */
function enter(state: AppStateStatus) {
  AppState.currentState = state;
  return act(() => appStateListeners.forEach((listener) => listener(state)));
}

const open = (settings: () => React.ReactElement | null = () => null) =>
  renderRouter({
    _layout: RootLayout,
    settings,
    index: Home,
    intro: Intro,
    call: CallScreen,
  });

beforeEach(async () => {
  jest.clearAllMocks();
  stateListeners.clear();
  native.addListener.mockImplementation((name, listener) => {
    if (name === 'onStateChange') stateListeners.add(listener as EjectCallEvents['onStateChange']);
    return { remove: () => stateListeners.delete(listener as EjectCallEvents['onStateChange']) };
  });
  appStateListeners.clear();
  jest.mocked(AppState.addEventListener).mockImplementation((_name, listener) => {
    appStateListeners.add(listener);
    return { remove: () => appStateListeners.delete(listener) } as never;
  });
  await change('idle');
  AppState.currentState = 'active';
  updateSettings({ introSeen: true, delaySeconds: 0 });
});

afterEach(() => jest.useRealTimers());

test('the first start opens the intro, and skipping it opens home', async () => {
  updateSettings({ introSeen: false });
  const app = await open();
  expect(app.getPathname()).toBe('/intro');
  await fireEvent.press(screen.getByRole('button', { name: 'Look around first' }));
  expect(app.getPathname()).toBe('/');
});

test.each(['ios', 'android'] as const)(
  'the demo call of the intro ends at home on %s',
  async (os) => {
    const platform = jest.replaceProperty(Platform, 'OS', os);
    updateSettings({ introSeen: false });
    const app = await open();
    await finishCall(os === 'ios');
    expect(app.getPathname()).toBe('/');
    expect(showInterstitialAfterCall).not.toHaveBeenCalled();
    expect(router.canGoBack()).toBe(false);
    platform.restore();
  },
);

test('the navigation buttons of Android stand out in both themes', async () => {
  updateSettings({ theme: 'light' });
  await open();
  expect(NavigationBar).toHaveBeenLastCalledWith({ style: 'dark' }, undefined);
  await act(() => updateSettings({ theme: 'dark' }));
  expect(NavigationBar).toHaveBeenLastCalledWith({ style: 'light' }, undefined);
  await act(() => updateSettings({ theme: 'system' }));
});

test('later starts open home', async () => {
  const app = await open();
  expect(app.getPathname()).toBe('/');
});

test('an ad may follow an answered call, but not a missed one or the demo call', async () => {
  updateSettings({ introSeen: false });
  await open();
  await finishCall();
  expect(showInterstitialAfterCall).not.toHaveBeenCalled();

  await change('ringing');
  await change('idle');
  expect(showInterstitialAfterCall).not.toHaveBeenCalled();

  await finishCall();
  expect(showInterstitialAfterCall).toHaveBeenCalledTimes(1);
});

test('an ad waits a moment for the app, which a call screen of Android covers', async () => {
  const platform = jest.replaceProperty(Platform, 'OS', 'android');
  jest.useFakeTimers();
  await open();
  AppState.currentState = 'background';
  await finishCall();
  expect(showInterstitialAfterCall).not.toHaveBeenCalled();
  await enter('active');
  expect(showInterstitialAfterCall).toHaveBeenCalledTimes(1);
  await enter('background');
  await enter('active');
  expect(showInterstitialAfterCall).toHaveBeenCalledTimes(1);

  await enter('background');
  await finishCall();
  // Timers stand still in the background, only the clock goes on.
  jest.setSystemTime(Date.now() + 10_000);
  await enter('active');
  expect(showInterstitialAfterCall).toHaveBeenCalledTimes(1);
  platform.restore();
});

test('on iOS no ad follows a call that was answered in another app', async () => {
  const platform = jest.replaceProperty(Platform, 'OS', 'ios');
  await open();
  AppState.currentState = 'background';
  await change('ringing');
  // iOS opens our app for the answered call.
  await enter('active');
  await change('inCall');
  await change('idle');
  expect(showInterstitialAfterCall).not.toHaveBeenCalled();

  await finishCall();
  expect(showInterstitialAfterCall).toHaveBeenCalledTimes(1);
  platform.restore();
});

test('turning a trigger off is not followed by an ad', async () => {
  await open();
  await change('ringing');
  await change('inCall');
  await change('armed');
  await change('idle');
  expect(showInterstitialAfterCall).not.toHaveBeenCalled();
});

test('coming back to the app may ask for a review', async () => {
  await open();
  expect(maybeAskForReview).not.toHaveBeenCalled();
  await enter('active');
  expect(maybeAskForReview).toHaveBeenCalled();
});

test('iOS opens a system call only after it is answered', async () => {
  const platform = jest.replaceProperty(Platform, 'OS', 'ios');
  const app = await open();
  await change('ringing');
  expect(app.getPathname()).toBe('/');
  await change('inCall');
  expect(app.getPathname()).toBe('/call');
  expect(screen.getByText('00:00')).toBeOnTheScreen();
  await act(() => jest.advanceTimersByTime(2000));
  expect(screen.getByText('00:02')).toBeOnTheScreen();

  const mute = screen.getByRole('switch', { name: 'Mute' });
  expect(mute).not.toBeChecked();
  await fireEvent.press(mute);
  expect(screen.getByRole('switch', { name: 'Mute' })).toBeChecked();

  // Only drawn, so a screen reader does not offer them.
  expect(screen.getByText('Keypad', { includeHiddenElements: true })).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Keypad' })).toBeNull();

  await fireEvent.press(screen.getByRole('button', { name: 'End' }));
  expect(native.cancel).toHaveBeenCalledTimes(1);
  await change('idle');
  expect(app.getPathname()).toBe('/');
  expect(router.canGoBack()).toBe(false);
  platform.restore();
});

test('answering an in-app call keeps the screen and an ad may follow', async () => {
  const platform = jest.replaceProperty(Platform, 'OS', 'ios');
  const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibilityWithOptions');
  const app = await open();
  await change('ringing', true);
  expect(app.getPathname()).toBe('/call');
  const name = screen.getByRole('header', { name: 'Mom' });
  // Never the number: the iPhone shows only its kind for someone in the contacts.
  const label = 'Mobile';
  expect(screen.getByText(label)).toBeOnTheScreen();
  expect(announce).toHaveBeenCalledWith('Mom is calling', { queue: true });

  await fireEvent.press(screen.getByRole('button', { name: 'Accept' }));
  expect(native.answer).toHaveBeenCalledTimes(1);
  await change('inCall', true);
  expect(app.getPathname()).toBe('/call');
  expect(name).toBeOnTheScreen();
  expect(screen.queryByText(label)).not.toBeOnTheScreen();
  expect(screen.getByText('00:00')).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'End' }));
  expect(native.cancel).toHaveBeenCalledTimes(1);
  await change('idle');
  expect(app.getPathname()).toBe('/');
  expect(showInterstitialAfterCall).toHaveBeenCalledTimes(1);
  announce.mockRestore();
  platform.restore();
});

test('the chosen photo is behind an in-app call', async () => {
  const platform = jest.replaceProperty(Platform, 'OS', 'ios');
  await open();
  await change('ringing', true);
  expect(screen.queryByTestId('call-photo')).toBeNull();
  await act(() => updateSettings({ callPhoto: '/Application Support/call_photo/1.jpg' }));
  expect(screen.getByTestId('call-photo')).toHaveProp('source', {
    uri: 'file:///Application%20Support/call_photo/1.jpg',
  });
  await act(() => updateSettings({ callPhoto: null }));
  await change('idle');
  platform.restore();
});

test('declining an in-app call returns home without an ad', async () => {
  const platform = jest.replaceProperty(Platform, 'OS', 'ios');
  const app = await open();
  await change('ringing', true);
  await fireEvent.press(screen.getByRole('button', { name: 'Decline' }));
  expect(native.cancel).toHaveBeenCalledTimes(1);
  expect(native.answer).not.toHaveBeenCalled();
  await change('idle');
  expect(app.getPathname()).toBe('/');
  expect(showInterstitialAfterCall).not.toHaveBeenCalled();
  platform.restore();
});

test('Android draws the running call itself', async () => {
  const platform = jest.replaceProperty(Platform, 'OS', 'android');
  const app = await open();
  await change('inCall');
  expect(app.getPathname()).toBe('/');
  await change('idle');
  platform.restore();
});

test('after a call iOS returns to the screen that was open', async () => {
  const platform = jest.replaceProperty(Platform, 'OS', 'ios');
  const app = await open();
  await act(() => router.push('/settings'));
  await change('inCall');
  expect(app.getPathname()).toBe('/call');
  await change('idle');
  expect(app.getPathname()).toBe('/settings');
  await act(() => router.back());
  expect(app.getPathname()).toBe('/');
  expect(router.canGoBack()).toBe(false);
  platform.restore();
});

test('iOS can be opened while a call is already running', async () => {
  const platform = jest.replaceProperty(Platform, 'OS', 'ios');
  const before = await open();
  await change('inCall');
  await before.unmount();

  const app = await open();
  expect(app.getPathname()).toBe('/call');
  await change('idle');
  expect(app.getPathname()).toBe('/');
  platform.restore();
});

describe('the dark wait', () => {
  const advance = (ms: number) => act(() => jest.advanceTimersByTimeAsync(ms));
  const cover = () => screen.queryByTestId('dark-wait', { includeHiddenElements: true });
  const banner = () => screen.queryByTestId('banner', { includeHiddenElements: true });

  beforeEach(() => {
    jest.useFakeTimers();
    jest.replaceProperty(Platform, 'OS', 'ios');
    jest.spyOn(AccessibilityInfo, 'isScreenReaderEnabled').mockResolvedValue(false);
    jest.mocked(Banner).mockImplementation(() => <View testID="banner" />);
    updateSettings({ delaySeconds: 25 });
  });

  afterEach(() => {
    jest.restoreAllMocks();
    jest.mocked(Banner).mockReset();
  });

  test('five seconds from the last touch, without a banner, until a touch or a call', async () => {
    const app = await open();
    await advance(5000);
    expect(cover()).toBeNull();
    await change('countdown');
    expect(screen.getByText(en.darkWait)).toBeOnTheScreen();
    await advance(4000);
    await fireEvent(screen.getByText(en.darkWait), 'touchStart');
    await advance(4999);
    expect(cover()).toBeNull();
    expect(banner()).toBeOnTheScreen();
    await advance(1);
    expect(cover()).toBeOnTheScreen();
    expect(banner()).toBeNull();

    await fireEvent(screen.getByTestId('dark-wait'), 'touchStart');
    expect(cover()).toBeNull();
    expect(banner()).toBeOnTheScreen();
    expect(native.cancel).not.toHaveBeenCalled();
    await advance(5000);
    expect(cover()).toBeOnTheScreen();
    await change('ringing', true);
    expect(app.getPathname()).toBe('/call');
    expect(cover()).toBeOnTheScreen();
    expect(banner()).toBeNull();
    await change('idle');
    expect(app.getPathname()).toBe('/');
    expect(cover()).toBeNull();
    expect(banner()).toBeOnTheScreen();
  });

  test('stays visible on Android', async () => {
    jest.replaceProperty(Platform, 'OS', 'android');
    await open();
    await change('countdown');
    await advance(6000);
    expect(cover()).toBeNull();
    expect(screen.queryByText(en.darkWait)).toBeNull();
    expect(banner()).toBeOnTheScreen();
  });

  test('an open settings sheet gives way to the dark screen and to the call', async () => {
    const app = await open(() => (
      <Sheet visible title="Theme" onClose={jest.fn()}>
        <View />
      </Sheet>
    ));
    await change('countdown');
    await act(() => router.push('/settings'));
    await advance(4000);
    await fireEvent(screen.getByText('Theme'), 'touchStart');
    await advance(2000);
    expect(screen.getByText('Theme')).toBeOnTheScreen();
    await advance(3000);
    expect(screen.queryByText('Theme')).toBeNull();
    await fireEvent(screen.getByTestId('dark-wait'), 'touchStart');
    expect(screen.getByText('Theme')).toBeOnTheScreen();
    await change('ringing', true);
    expect(app.getPathname()).toBe('/call');
    expect(screen.queryByText('Theme', { includeHiddenElements: true })).toBeNull();
    await change('idle');
    expect(app.getPathname()).toBe('/settings');
    expect(screen.getByText('Theme')).toBeOnTheScreen();
  });

  test('waits while the user looks for a sound file', async () => {
    let answer!: (sound: null) => void;
    native.pickRingtone.mockReturnValueOnce(new Promise((resolve) => (answer = resolve)));
    await open(() => <RingtoneRow sounds={['bell']} sources={['file']} />);
    await change('countdown');
    await act(() => router.push('/settings'));
    const user = userEvent.setup();
    await user.press(screen.getByRole('button', { name: /^Ringtone/ }));
    await user.press(screen.getByRole('button', { name: en.ringtoneFromFile }));
    await advance(9000);
    expect(cover()).toBeNull();
    expect(screen.getByRole('radio', { name: en.ringtoneBell })).toBeOnTheScreen();
    await act(() => answer(null));
    await advance(4999);
    expect(cover()).toBeNull();
    await advance(1);
    expect(screen.getByTestId('dark-wait')).toBeOnTheScreen();
  });

  test('follows VoiceOver at the start and during a countdown', async () => {
    jest.mocked(AccessibilityInfo.isScreenReaderEnabled).mockResolvedValue(true);
    const events = jest.spyOn(AccessibilityInfo, 'addEventListener');
    await open();
    await change('countdown');
    const changed = events.mock.calls.find(([name]) => name === 'screenReaderChanged')![1];
    await advance(6000);
    expect(cover()).toBeNull();
    expect(screen.queryByText(en.darkWait)).toBeNull();
    await act(() => changed(false));
    await advance(5000);
    expect(cover()).toBeOnTheScreen();
    await act(() => changed(true));
    expect(cover()).toBeNull();
    await advance(6000);
    expect(cover()).toBeNull();
    expect(banner()).toBeOnTheScreen();
  });
});
