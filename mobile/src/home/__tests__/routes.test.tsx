import { act, fireEvent, screen } from '@testing-library/react-native';
import { NavigationBar } from 'expo-navigation-bar';
import { router } from 'expo-router';
import { renderRouter } from 'expo-router/testing-library';
import { AppState, Platform, type AppStateStatus } from 'react-native';

import {
  EjectCall,
  type CallState,
  type EjectCallEvents,
  type Phase,
} from '../../../modules/eject-call';
import RootLayout from '../../app/_layout';
import Home from '../../app/index';
import InCall from '../../app/in-call';
import Intro from '../../app/intro';
import { showInterstitialAfterCall } from '../../services/ads';
import { maybeAskForReview } from '../../services/growth';
import { updateSettings } from '../../state/settings';

jest.mock('expo-navigation-bar', () => ({ NavigationBar: jest.fn(() => null) }));
jest.mock('../../services/ads', () => ({
  Banner: () => null,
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

function change(phase: Phase) {
  const state: CallState = {
    phase,
    trigger: 'button',
    firesAt: null,
    answeredAt: phase === 'inCall' ? Date.now() : null,
  };
  native.getState.mockReturnValue(state);
  return act(() => stateListeners.forEach((listener) => listener(state)));
}

async function finishCall() {
  await change('ringing');
  await change('inCall');
  await change('idle');
}

/** Moves the app to the front or the back. */
function enter(state: AppStateStatus) {
  AppState.currentState = state;
  return act(() => appStateListeners.forEach((listener) => listener(state)));
}

const open = () =>
  renderRouter({
    _layout: RootLayout,
    settings: () => null,
    index: Home,
    intro: Intro,
    'in-call': InCall,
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
    await finishCall();
    expect(app.getPathname()).toBe('/');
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
  updateSettings({ theme: 'system' });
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

test('iOS shows the running call in the app until it ends', async () => {
  const platform = jest.replaceProperty(Platform, 'OS', 'ios');
  const app = await open();
  await change('ringing');
  expect(app.getPathname()).toBe('/');
  await change('inCall');
  expect(app.getPathname()).toBe('/in-call');
  expect(screen.getByText('0:00')).toBeOnTheScreen();
  await act(() => jest.advanceTimersByTime(2000));
  expect(screen.getByText('0:02')).toBeOnTheScreen();

  const mute = screen.getByRole('switch', { name: 'Mute' });
  expect(mute).not.toBeChecked();
  await fireEvent.press(mute);
  expect(screen.getByRole('switch', { name: 'Mute' })).toBeChecked();

  await fireEvent.press(screen.getByRole('button', { name: 'End call' }));
  expect(native.cancel).toHaveBeenCalledTimes(1);
  await change('idle');
  expect(app.getPathname()).toBe('/');
  expect(router.canGoBack()).toBe(false);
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
  expect(app.getPathname()).toBe('/in-call');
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
  expect(app.getPathname()).toBe('/in-call');
  await change('idle');
  expect(app.getPathname()).toBe('/');
  platform.restore();
});
