import { act, fireEvent, render, screen, userEvent, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import { AccessibilityInfo, AppState, Platform, StyleSheet, type ViewStyle } from 'react-native';
import type { TestInstance } from 'test-renderer';

import {
  EjectCall,
  type CallState,
  type EjectCallEvents,
  type PermissionStatus,
  type VolumeStep,
} from '../../../modules/eject-call';
import Home from '../../app/index';
import Intro from '../../app/intro';
import en from '../../i18n/en.json';
import { shareApp } from '../../services/growth';
import { getSettings, updateSettings } from '../../state/settings';
import { pickContact } from '../pickContact';

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
jest.mock(
  'react-native-safe-area-context',
  () => jest.requireActual('react-native-safe-area-context/jest/mock').default,
);
jest.mock('../../services/ads', () => ({ Banner: () => null, useExpectsBanner: () => false }));
jest.mock('../../services/growth', () => ({ shareApp: jest.fn(async () => false) }));
jest.mock('../pickContact', () => ({ pickContact: jest.fn(async () => null) }));

const IDLE: CallState = { phase: 'idle', trigger: null, firesAt: null, answeredAt: null };
const native = jest.mocked(EjectCall);
const user = userEvent.setup();

let listeners: { [Name in keyof EjectCallEvents]?: Set<(event: never) => void> };
const emit = (name: keyof EjectCallEvents, event: unknown) =>
  act(() => listeners[name]?.forEach((listener) => listener(event as never)));

/** What native code does: changes its state, then tells everyone. */
function change(state: Partial<CallState>) {
  native.getState.mockReturnValue({ ...IDLE, ...state });
  return emit('onStateChange', { ...IDLE, ...state });
}

/** The dark cover that grows over the screen. */
const isCover = (node: TestInstance) =>
  (StyleSheet.flatten(node.props.style) as ViewStyle | undefined)?.backgroundColor === '#0B0C0E';

const START_FAILED = en.startFailed;
const button = () => screen.getByRole('button', { name: 'Call me now' });
/** The call waits until the dark cover has grown. */
const callStarts = () => waitFor(() => expect(native.startCall).toHaveBeenCalledTimes(1));
const chip = (name: string) => screen.getByRole('radio', { name });

beforeEach(() => {
  jest.clearAllMocks();
  listeners = {};
  native.addListener.mockImplementation((name, listener) => {
    const all = (listeners[name] ??= new Set());
    all.add(listener as (event: never) => void);
    return { remove: () => all.delete(listener as (event: never) => void) };
  });
  native.getState.mockReturnValue(IDLE);
  native.startCall.mockResolvedValue('ok');
  native.getPermission.mockReturnValue('granted');
  updateSettings({
    introSeen: true,
    language: 'en',
    delaySeconds: 0,
    customDelaySeconds: 30,
    selectedCallerId: null,
    customCallers: [],
    hiddenPresetIds: [],
    volumePattern: [],
    hasShared: false,
    isPremium: false,
  });
});

describe('choices', () => {
  test('only preset chips show emoji and screen readers get the names alone', async () => {
    updateSettings({ customCallers: [{ id: 'sam', name: 'Sam', label: '', fromContacts: false }] });
    await render(<Home />);
    expect(chip('Mom')).toHaveTextContent('👩 Mom');
    expect(chip('Dad')).toHaveTextContent('👨 Dad');
    expect(chip('Sam')).toHaveTextContent(/^Sam$/);
  });

  test('change the settings and the sentence', async () => {
    await render(<Home />);
    expect(screen.getByLabelText('Mom calls you right now')).toBeOnTheScreen();
    expect(chip('Mom')).toBeChecked();

    await user.press(chip('Dad'));
    await user.press(chip('10 sec'));
    expect(getSettings()).toMatchObject({ selectedCallerId: 'dad', delaySeconds: 10 });
    expect(chip('Dad')).toBeChecked();
    expect(chip('Mom')).not.toBeChecked();
    expect(screen.getByLabelText('Dad calls you in 10 sec')).toBeOnTheScreen();
  });

  test('a custom delay must be within the limits and is shown on its chip', async () => {
    await render(<Home />);
    await user.press(chip('Custom'));
    const field = screen.getByLabelText('Seconds');
    // Nothing to delete first, and saving without typing keeps the last delay.
    expect(field).toHaveDisplayValue('');
    expect(field).toHaveProp('placeholder', '30');
    expect(screen.getByRole('button', { name: 'Save' })).toBeEnabled();

    await fireEvent.changeText(field, '0');
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
    await fireEvent.changeText(field, '4x5');
    await user.press(screen.getByRole('button', { name: 'Save' }));
    expect(getSettings()).toMatchObject({ delaySeconds: 45, customDelaySeconds: 45 });
    expect(chip('45 sec')).toBeChecked();
  });

  test('a long delay offers to let the app run in the background', async () => {
    native.getPermission.mockImplementation((name) => (name === 'battery' ? 'denied' : 'granted'));
    await render(<Home />);
    await user.press(chip('Custom'));
    expect(screen.queryByRole('button', { name: 'Allow' })).not.toBeOnTheScreen();
    await fireEvent.changeText(screen.getByLabelText('Seconds'), '600');
    await user.press(screen.getByRole('button', { name: 'Allow' }));
    expect(native.requestPermission).toHaveBeenCalledWith('battery');
  });

  test('without alarms nothing longer than a real-looking call allows is offered', async () => {
    native.getPermission.mockReturnValue('unavailable');
    const capabilities = { ...EjectCall.getCapabilities(), maxCallDelaySeconds: 25 };
    native.getCapabilities.mockReturnValue(capabilities);
    await render(<Home />);
    expect(screen.queryByRole('radio', { name: '1 min' })).not.toBeOnTheScreen();
    await user.press(chip('Custom'));
    expect(screen.getByText('1 to 25 seconds')).toBeOnTheScreen();
    native.getCapabilities.mockReturnValue({ ...capabilities, maxCallDelaySeconds: 9999 });
  });

  test('a caller is removed by long press or by a screen reader action, with undo', async () => {
    await render(<Home />);
    await user.longPress(chip('Dad'));
    expect(screen.queryByRole('radio', { name: 'Dad' })).not.toBeOnTheScreen();
    expect(screen.getByText('Dad removed')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Undo' }));
    expect(chip('Dad')).toBeOnTheScreen();

    await fireEvent(chip('Mom'), 'accessibilityAction', { nativeEvent: { actionName: 'delete' } });
    expect(screen.queryByRole('radio', { name: 'Mom' })).not.toBeOnTheScreen();
    // The last one stays.
    expect(chip('Dad')).toBeChecked();
    await user.longPress(chip('Dad'));
    expect(chip('Dad')).toBeOnTheScreen();
  });
});

describe('a refused alarm', () => {
  const answers = (alarm: PermissionStatus, notifications: PermissionStatus) =>
    native.getPermission.mockImplementation((permission) => {
      if (permission === 'alarm') return alarm;
      return permission === 'notifications' ? notifications : 'granted';
    });
  const capabilities = EjectCall.getCapabilities();
  beforeEach(() =>
    native.getCapabilities.mockReturnValue({ ...capabilities, maxCallDelaySeconds: 25 }),
  );
  afterEach(() => native.getCapabilities.mockReturnValue(capabilities));
  const becomeActive = () =>
    jest.mocked(AppState.addEventListener).mock.calls.forEach(([, listen]) => listen('active'));

  test('shortens the delay, and the next try asks for notifications', async () => {
    answers('undetermined', 'undetermined');
    native.requestPermission.mockImplementationOnce(async () => {
      answers('denied', 'undetermined');
      return 'denied';
    });
    await render(<Home />);
    await user.press(chip('1 min'));
    expect(native.requestPermission).toHaveBeenLastCalledWith('alarm');
    expect(getSettings().delaySeconds).toBe(25);

    native.requestPermission.mockImplementationOnce(async () => {
      answers('denied', 'denied');
      return 'denied';
    });
    await user.press(chip('1 min'));
    expect(native.requestPermission).toHaveBeenLastCalledWith('notifications');
    expect(getSettings().delaySeconds).toBe(25);
    expect(screen.queryByRole('radio', { name: '1 min' })).not.toBeOnTheScreen();
  });

  test('is no obstacle before iOS 26.1, where a notification takes its place', async () => {
    answers('unavailable', 'undetermined');
    native.requestPermission.mockImplementationOnce(async () => {
      answers('unavailable', 'granted');
      return 'granted';
    });
    await render(<Home />);
    await user.press(chip('1 min'));
    expect(native.requestPermission).toHaveBeenLastCalledWith('notifications');
    expect(getSettings().delaySeconds).toBe(60);
  });

  test('is not assumed when the app is active again before the answer is known', async () => {
    answers('undetermined', 'undetermined');
    native.requestPermission.mockImplementationOnce(async () => {
      becomeActive();
      answers('granted', 'undetermined');
      return 'granted';
    });
    await render(<Home />);
    await user.press(chip('1 min'));
    expect(getSettings().delaySeconds).toBe(60);
  });

  test('shortens a saved delay too, once the notifications were turned off', async () => {
    updateSettings({ delaySeconds: 60 });
    answers('unavailable', 'granted');
    await render(<Home />);
    expect(getSettings().delaySeconds).toBe(60);
    answers('unavailable', 'denied');
    await act(becomeActive);
    expect(getSettings().delaySeconds).toBe(25);
    expect(screen.getByLabelText('Mom calls you in 25 sec')).toBeOnTheScreen();

    updateSettings({ delaySeconds: 60 });
    answers('undetermined', 'denied');
    await render(<Home />);
    expect(getSettings().delaySeconds).toBe(25);
  });

  test('does not matter when notifications can tell the user', async () => {
    answers('denied', 'granted');
    await render(<Home />);
    await user.press(chip('1 min'));
    expect(getSettings().delaySeconds).toBe(60);
  });
});

describe('a message', () => {
  test('tells that a delayed call was refused when it was due', async () => {
    updateSettings({ delaySeconds: 10 });
    await render(<Home />);
    await user.press(button());
    const entry = { id: '1', callerName: 'Mom', trigger: 'button' as const, at: 1 };
    const history = { ...entry, legacyDate: null, durationSeconds: 0 };
    native.getHistory.mockReturnValue([{ ...history, reason: 'missed' }]);
    await emit('onHistoryChange', {});
    expect(screen.queryByText(START_FAILED)).not.toBeOnTheScreen();
    native.getHistory.mockReturnValue([{ ...history, reason: 'failed' }]);
    await emit('onHistoryChange', {});
    expect(screen.getByText(START_FAILED)).toBeOnTheScreen();
    native.getHistory.mockReturnValue([]);
  });

  test('is read out on iOS and stays longer with a screen reader', async () => {
    const platform = jest.replaceProperty(Platform, 'OS', 'ios');
    const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibilityWithOptions');
    jest.spyOn(AccessibilityInfo, 'isScreenReaderEnabled').mockResolvedValue(true);
    jest.useFakeTimers();
    await render(<Home />);
    await fireEvent(chip('Dad'), 'accessibilityAction', { nativeEvent: { actionName: 'delete' } });
    expect(announce).toHaveBeenCalledWith('Dad removed', { queue: true });
    await act(() => jest.advanceTimersByTimeAsync(10_000));
    expect(screen.getByRole('button', { name: 'Undo' })).toBeOnTheScreen();
    await act(() => jest.advanceTimersByTimeAsync(30_000));
    expect(screen.queryByRole('button', { name: 'Undo' })).not.toBeOnTheScreen();
    jest.useRealTimers();
    platform.restore();
  });
});

test.each([
  [false, 'Action button, Back Tap or Siri'],
  [true, 'Shortcuts or Siri'],
])('names only the ways an iOS device has (iPad: %s)', async (isPad, ways) => {
  const platform = jest.replaceProperty(Platform, 'OS', 'ios');
  Object.defineProperty(Platform, 'isPad', { value: isPad, configurable: true });
  native.getCapabilities.mockReturnValueOnce({
    ...native.getCapabilities(),
    backgroundTriggers: [],
  });
  await render(<Home />);
  expect(screen.getByText(ways)).toBeOnTheScreen();
  delete (Platform as { isPad?: boolean }).isPad;
  platform.restore();
});

describe('adding a caller', () => {
  const openSheet = () => user.press(screen.getByRole('button', { name: 'Add' }));
  const save = async () => user.press(screen.getAllByRole('button', { name: 'Add' }).at(-1)!);

  test('needs a name', async () => {
    await render(<Home />);
    await openSheet();
    await save();
    expect(screen.getByText('Enter a name')).toBeOnTheScreen();

    await fireEvent.changeText(screen.getByLabelText('Name'), ' Sam ');
    await save();
    expect(getSettings().customCallers).toMatchObject([{ name: 'Sam', label: '' }]);
    expect(chip('Sam')).toBeChecked();
  });

  test('can start from a contact', async () => {
    jest.mocked(pickContact).mockResolvedValueOnce({ name: 'Boss', number: '4155550123' });
    await render(<Home />);
    await openSheet();
    await user.press(screen.getByRole('button', { name: 'Choose from contacts' }));
    await save();
    expect(getSettings().customCallers).toMatchObject([
      { name: 'Boss', label: '(415) 555-0123', fromContacts: true },
    ]);
  });

  test('a contact with another name is no contact, or the phone app would show the real name', async () => {
    jest.mocked(pickContact).mockResolvedValueOnce({ name: 'Kim ', number: '4155550123' });
    await render(<Home />);
    await openSheet();
    await user.press(screen.getByRole('button', { name: 'Choose from contacts' }));
    await fireEvent.changeText(screen.getByLabelText('Name'), 'Boss');
    await save();
    expect(getSettings().customCallers).toMatchObject([
      { name: 'Boss', label: '(415) 555-0123', fromContacts: false },
    ]);
  });

  test('says why the contacts do not open', async () => {
    jest.mocked(pickContact).mockResolvedValueOnce('denied');
    await render(<Home />);
    await openSheet();
    await user.press(screen.getByRole('button', { name: 'Choose from contacts' }));
    expect(screen.getByText(/The app may not open your contacts/)).toBeOnTheScreen();
  });

  test('beyond the free limit offers premium and sharing', async () => {
    updateSettings({ customCallers: [{ id: 'sam', name: 'Sam', label: '', fromContacts: false }] });
    await render(<Home />);
    await openSheet();
    expect(screen.queryByLabelText('Name')).not.toBeOnTheScreen();

    jest.mocked(shareApp).mockImplementationOnce(async () => {
      updateSettings({ hasShared: true });
      return true;
    });
    await user.press(screen.getByRole('button', { name: 'Share the app to unlock' }));
    expect(screen.getByLabelText('Name')).toBeOnTheScreen();

    await act(() => updateSettings({ hasShared: false }));
    await user.press(screen.getByRole('button', { name: 'Premium' }));
    expect(router.push).toHaveBeenCalledWith('/premium');
  });
});

describe('the red button', () => {
  test('starts one call after the cover has grown, also when tapped twice', async () => {
    jest.useFakeTimers();
    await render(<Home />);
    await user.press(button());
    await user.press(button());
    expect(native.startCall).not.toHaveBeenCalled();
    await act(() => jest.advanceTimersByTimeAsync(1000));
    expect(native.startCall).toHaveBeenCalledTimes(1);
    jest.useRealTimers();
  });

  test('starts the call at once when the user leaves the app', async () => {
    jest.useFakeTimers();
    await render(<Home />);
    await user.press(button());
    expect(native.startCall).not.toHaveBeenCalled();
    await act(() => jest.mocked(AppState.addEventListener).mock.lastCall?.[1]('background'));
    expect(native.startCall).toHaveBeenCalledTimes(1);
    jest.useRealTimers();
  });

  test('never becomes cancel: a separate control replaces the choices', async () => {
    updateSettings({ delaySeconds: 10 });
    await render(<Home />);
    await change({ phase: 'countdown', trigger: 'button', firesAt: Date.now() + 10_000 });
    expect(screen.queryByRole('radio')).not.toBeOnTheScreen();
    expect(screen.queryByText('Without opening the app')).not.toBeOnTheScreen();

    expect(button()).toBeDisabled();
    await user.press(button());
    expect(native.startCall).not.toHaveBeenCalled();
    expect(native.cancel).not.toHaveBeenCalled();

    await user.press(screen.getByRole('button', { name: 'Cancel' }));
    expect(native.cancel).toHaveBeenCalledTimes(1);
    await change(IDLE);
    expect(chip('10 sec')).toBeChecked();
  });

  test('leaves no dark screen behind while a trigger is armed', async () => {
    native.getState.mockReturnValue({ ...IDLE, phase: 'armed', trigger: 'shake' });
    await render(<Home />);
    const before = screen.container.queryAll(isCover).length;
    await user.press(button());
    expect(screen.container.queryAll(isCover)).toHaveLength(before + 1);
    await callStarts();
    await change({ phase: 'ringing', trigger: 'button' });
    await change({ phase: 'armed', trigger: 'shake' });
    expect(screen.container.queryAll(isCover)).toHaveLength(before);
  });

  test('says that it did not start during a real call', async () => {
    native.startCall.mockResolvedValueOnce('busy');
    await render(<Home />);
    await user.press(button());
    expect(
      await screen.findByText('The call could not start. Please try again.'),
    ).toBeOnTheScreen();
  });

  test('says why nothing happened when the start fails', async () => {
    native.startCall.mockResolvedValueOnce('unsupported');
    await render(<Home />);
    await user.press(button());
    expect(
      await screen.findByText('The call could not start. Please try again.'),
    ).toBeOnTheScreen();
  });

  test('shows the seconds that are left', async () => {
    jest.useFakeTimers();
    updateSettings({ delaySeconds: 10 });
    await render(<Home />);
    await change({ phase: 'countdown', trigger: 'button', firesAt: Date.now() + 10_000 });
    expect(screen.getByText('10', { includeHiddenElements: true })).toBeOnTheScreen();
    await act(() => jest.advanceTimersByTime(3000));
    expect(screen.getByText('7', { includeHiddenElements: true })).toBeOnTheScreen();
    expect(
      screen.getByText('Mom calls you in 7 sec', { includeHiddenElements: true }),
    ).toBeOnTheScreen();
    // A screen reader is not interrupted every second.
    expect(screen.getByLabelText('Mom calls you in 10 sec')).toBeOnTheScreen();
    jest.useRealTimers();
  });
});

describe('a missing overlay permission', () => {
  const GUIDE = 'One switch, then you are set';

  test('opens the guide and the call starts when the user comes back with it', async () => {
    native.getPermission.mockReturnValue('denied');
    // The user is in the system settings and this only ends later.
    native.requestPermission.mockReturnValueOnce(new Promise(() => {}));
    await render(<Home />);
    await user.press(button());
    expect(screen.getByText(GUIDE)).toBeOnTheScreen();
    expect(native.startCall).not.toHaveBeenCalled();

    await user.press(screen.getByRole('button', { name: 'Open settings' }));
    expect(native.requestPermission).toHaveBeenCalledWith('overlay');
    const comeBack = () =>
      act(() => jest.mocked(AppState.addEventListener).mock.lastCall?.[1]('active'));

    await comeBack();
    expect(native.startCall).not.toHaveBeenCalled();

    native.getPermission.mockReturnValue('granted');
    await comeBack();
    await callStarts();
    expect(screen.queryByText(GUIDE)).not.toBeOnTheScreen();
  });

  test('is not asked again after "not now"', async () => {
    native.getPermission.mockReturnValue('denied');
    await render(<Home />);
    await user.press(button());
    await user.press(screen.getByRole('button', { name: 'Not now' }));
    expect(screen.queryByText(GUIDE)).not.toBeOnTheScreen();
    expect(native.startCall).not.toHaveBeenCalled();
  });

  test('other permissions never block', async () => {
    native.getPermission.mockImplementation((name) => (name === 'overlay' ? 'granted' : 'denied'));
    await render(<Home />);
    await user.press(button());
    await callStarts();
  });
});

describe('without opening the app', () => {
  const open = () => user.press(screen.getByRole('button', { name: /^Without opening the app/ }));
  const turnOn = (index: number) =>
    user.press(screen.getAllByRole('button', { name: 'Turn on' })[index]);

  test('shake arms the phone and can be turned off', async () => {
    await render(<Home />);
    await open();
    await turnOn(0);
    expect(native.arm).toHaveBeenCalledWith('shake');
    await change({ phase: 'armed', trigger: 'shake' });
    expect(screen.getByLabelText('Shake the phone and Mom calls')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Turn off' }));
    expect(native.cancel).toHaveBeenCalled();
  });

  test('the sentence says that the delay applies to a shake too', async () => {
    updateSettings({ delaySeconds: 60 });
    native.getState.mockReturnValue({ ...IDLE, phase: 'armed', trigger: 'shake' });
    await render(<Home />);
    expect(screen.getByLabelText('Shake the phone and Mom calls 1 min later')).toBeOnTheScreen();
  });

  test('volume buttons need a pattern of at least two presses first', async () => {
    const press = (step: VolumeStep) => emit('onVolumeStep', { step });
    await render(<Home />);
    await open();
    await turnOn(1);
    expect(native.arm).not.toHaveBeenCalled();
    expect(native.setVolumeRecording).toHaveBeenLastCalledWith(true);

    await press('UP');
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
    await press('DOWN');
    expect(screen.getByText('Up · Down')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Save' }));
    expect(native.setVolumeRecording).toHaveBeenLastCalledWith(false);
    expect(getSettings().volumePattern).toEqual(['UP', 'DOWN']);

    await turnOn(1);
    expect(native.arm).toHaveBeenCalledWith('volume');
  });

  test('iOS explains shortcuts instead', async () => {
    const capabilities = EjectCall.getCapabilities();
    native.getCapabilities.mockReturnValue({ ...capabilities, backgroundTriggers: [] });
    await render(<Home />);
    await open();
    expect(screen.getByRole('button', { name: 'Open Shortcuts' })).toBeOnTheScreen();
    expect(screen.queryByText('Shake')).not.toBeOnTheScreen();
    native.getCapabilities.mockReturnValue(capabilities);
  });
});

describe('the intro', () => {
  beforeEach(() => updateSettings({ introSeen: false }));

  test('can be skipped', async () => {
    await render(<Intro />);
    await user.press(screen.getByRole('button', { name: 'Look around first' }));
    expect(getSettings().introSeen).toBe(true);
  });

  test('ends after the demo call', async () => {
    await render(<Intro />);
    await user.press(button());
    await callStarts();
    await change({ phase: 'ringing', trigger: 'button' });
    expect(getSettings().introSeen).toBe(false);
    await change(IDLE);
    expect(getSettings().introSeen).toBe(true);
  });
});
