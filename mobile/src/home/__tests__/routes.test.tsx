import { act, fireEvent, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import { renderRouter } from 'expo-router/testing-library';
import { AppState, Platform } from 'react-native';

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

jest.mock('../../services/ads', () => ({
  Banner: () => null,
  showInterstitialAfterCall: jest.fn(async () => undefined),
}));
jest.mock('../../services/growth', () => ({ maybeAskForReview: jest.fn(async () => undefined) }));
jest.mock('../../services/start', () => ({ useAppServices: jest.fn() }));

const native = jest.mocked(EjectCall);
const stateListeners = new Set<EjectCallEvents['onStateChange']>();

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

  AppState.currentState = 'background';
  await finishCall();
  expect(showInterstitialAfterCall).toHaveBeenCalledTimes(1);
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
  const listeners = jest.mocked(AppState.addEventListener).mock.calls;
  await act(() => listeners.forEach(([, listener]) => listener('active')));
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
