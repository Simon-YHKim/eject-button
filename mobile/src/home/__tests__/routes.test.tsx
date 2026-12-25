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

test('coming back to the app may ask for a review', async () => {
  await open();
  expect(maybeAskForReview).not.toHaveBeenCalled();
  const listeners = jest.mocked(AppState.addEventListener).mock.calls;
  await act(() => listeners.forEach(([, listener]) => listener('active')));
  expect(maybeAskForReview).toHaveBeenCalled();
});
