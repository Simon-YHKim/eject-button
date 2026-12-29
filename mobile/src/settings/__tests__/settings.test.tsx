import { act, render, screen, userEvent } from '@testing-library/react-native';
import { router } from 'expo-router';
import { Linking } from 'react-native';

import { EjectCall } from '../../../modules/eject-call';
import SettingsScreen from '../../app/settings';
import { useAdPrivacyRequired } from '../../services/ads';
import { getSettings, updateSettings } from '../../state/settings';

jest.mock(
  'react-native-safe-area-context',
  () => jest.requireActual('react-native-safe-area-context/jest/mock').default,
);
jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
jest.mock('../../services/ads', () => ({
  useAdPrivacyRequired: jest.fn(() => false),
  openAdPrivacy: jest.fn(),
}));
jest.mock('../../services/billing', () => ({ usePremium: () => ({ isPremium: false }) }));
jest.mock('../../services/growth', () => ({
  shareApp: jest.fn(),
  rateApp: jest.fn(),
  openPrivacyPolicy: jest.fn(),
}));

const user = userEvent.setup();

beforeEach(() =>
  updateSettings({
    theme: 'light',
    language: 'en',
    callStyle: 'auto',
    ringtone: true,
    ringtoneSound: null,
  }),
);

async function pick(row: RegExp, option: string | RegExp) {
  await user.press(screen.getByRole('button', { name: row }));
  await user.press(screen.getByRole('radio', { name: option }));
}

test('changes the theme', async () => {
  await render(<SettingsScreen />);
  await pick(/^Theme/, 'Dark');
  expect(getSettings().theme).toBe('dark');
  expect(screen.getByRole('button', { name: /^Theme/ })).toHaveTextContent(/Dark/);
  expect(screen.queryByRole('radio')).not.toBeOnTheScreen();
});

test('changes the language of the page at once, and back to the device language', async () => {
  await render(<SettingsScreen />);
  await pick(/^Language/, '한국어');
  expect(getSettings().language).toBe('ko');
  expect(screen.getByRole('header', { name: '설정' })).toBeOnTheScreen();

  await pick(/^언어/, '기기 언어');
  expect(getSettings().language).toBeNull();
});

test('marks the current choice', async () => {
  await render(<SettingsScreen />);
  await user.press(screen.getByRole('button', { name: /^Theme/ }));
  expect(screen.getByRole('radio', { name: 'Light' })).toBeChecked();
  expect(screen.getByRole('radio', { name: 'Dark' })).not.toBeChecked();
});

test('a sheet can be closed without a choice', async () => {
  await render(<SettingsScreen />);
  await user.press(screen.getByRole('button', { name: /^Theme/ }));
  await user.press(screen.getAllByRole('button', { name: 'Close' }).at(-1)!);
  expect(screen.queryByRole('radio')).not.toBeOnTheScreen();
  expect(getSettings().theme).toBe('light');
});

test('can silence vibration for calls in the iOS app', async () => {
  const capabilities = EjectCall.getCapabilities();
  jest
    .mocked(EjectCall.getCapabilities)
    .mockReturnValueOnce({ ...capabilities, autoStyle: 'system' });
  await render(<SettingsScreen />);
  const vibration = screen.getByRole('switch', { name: 'Vibration' });
  expect(vibration).toHaveProp('accessibilityHint', 'Only while the app is open.');
  await user.press(vibration);
  expect(getSettings().vibration).toBe(false);
});

test('has no sound switches while the phone app of Android rings', async () => {
  updateSettings({ callStyle: 'system' });
  await render(<SettingsScreen />);
  expect(screen.queryByRole('button', { name: /^Ringtone/ })).not.toBeOnTheScreen();
  expect(screen.queryByRole('switch')).not.toBeOnTheScreen();
});

test('brings Mom and Dad back', async () => {
  updateSettings({ hiddenPresetIds: ['mom'] });
  await render(<SettingsScreen />);
  await user.press(screen.getByRole('button', { name: 'Bring back Mom and Dad' }));
  expect(getSettings().hiddenPresetIds).toEqual([]);
  expect(screen.queryByRole('button', { name: 'Bring back Mom and Dad' })).not.toBeOnTheScreen();
});

const ringtoneRow = () => screen.getByRole('button', { name: /^Ringtone/ });
const sound = (name: string) => screen.getByRole('radio', { name });
const closeSheet = () => user.press(screen.getAllByRole('button', { name: 'Close' }).at(-1)!);

test('takes a ringtone from the list of the phone', async () => {
  const choose = jest.mocked(EjectCall.pickRingtone);
  jest.mocked(EjectCall.getRingtoneName).mockReturnValue('Over the Horizon');
  await render(<SettingsScreen />);
  expect(ringtoneRow()).toHaveTextContent(/Phone ringtone/);
  await user.press(ringtoneRow());
  expect(screen.queryByRole('button', { name: /Music app/ })).not.toBeOnTheScreen();
  const list = screen.getByRole('button', { name: 'Choose from phone ringtones' });

  choose.mockResolvedValueOnce({ ringtone: true, ringtoneSound: 'content://media/7' });
  await user.press(list);
  expect(choose).toHaveBeenLastCalledWith('phone');
  expect(getSettings().ringtoneSound).toBe('content://media/7');
  expect(EjectCall.getRingtoneName).toHaveBeenLastCalledWith('content://media/7');
  expect(sound('Over the Horizon')).toBeChecked();

  // The user went back.
  await user.press(list);
  expect(getSettings().ringtoneSound).toBe('content://media/7');

  choose.mockResolvedValueOnce({ ringtone: false, ringtoneSound: null });
  await user.press(list);
  expect(getSettings().ringtone).toBe(false);
  expect(sound('None')).toBeChecked();

  // It is still there after others were tried.
  await user.press(sound('Over the Horizon'));
  expect(getSettings()).toMatchObject({ ringtone: true, ringtoneSound: 'content://media/7' });
  await closeSheet();
  expect(ringtoneRow()).toHaveTextContent(/Over the Horizon/);
});

test('shows the default when the file of the ringtone is gone', async () => {
  updateSettings({ ringtoneSound: 'file:///gone.mp3' });
  jest.mocked(EjectCall.getRingtoneName).mockReturnValue(null);
  await render(<SettingsScreen />);
  expect(ringtoneRow()).toHaveTextContent(/Phone ringtone/);
});

test('says when a sound cannot be used', async () => {
  const choose = jest.mocked(EjectCall.pickRingtone);
  await render(<SettingsScreen />);
  await user.press(ringtoneRow());
  const files = screen.getByRole('button', { name: 'Choose from files' });

  choose.mockRejectedValueOnce(new Error('no sound'));
  await user.press(files);
  expect(choose).toHaveBeenLastCalledWith('file');
  expect(screen.getByText(/That sound could not be used/)).toBeOnTheScreen();
  expect(getSettings()).toMatchObject({ ringtone: true, ringtoneSound: null });

  await user.press(files);
  expect(screen.queryByText(/That sound could not be used/)).not.toBeOnTheScreen();
});

test('keeps the sound that the user chose while a file was being copied', async () => {
  let copied!: (sound: { ringtone: boolean; ringtoneSound: string }) => void;
  jest
    .mocked(EjectCall.pickRingtone)
    .mockReturnValueOnce(new Promise((resolve) => (copied = resolve)));
  jest.mocked(EjectCall.getRingtoneName).mockReturnValue('Long song');
  await render(<SettingsScreen />);
  await user.press(ringtoneRow());
  await user.press(screen.getByRole('button', { name: 'Choose from files' }));
  expect(screen.getByText(/^Copying/)).toBeOnTheScreen();

  await user.press(sound('Classic bell'));
  await act(() => copied({ ringtone: true, ringtoneSound: '/ringtone/Long song.mp3' }));
  expect(getSettings().ringtoneSound).toBe('bell');
  expect(sound('Long song')).not.toBeChecked();
  expect(screen.queryByText(/^Copying/)).not.toBeOnTheScreen();
});

test('takes a song on an iPhone once the user allows it', async () => {
  const capabilities = EjectCall.getCapabilities();
  jest.mocked(EjectCall.getCapabilities).mockReturnValueOnce({
    ...capabilities,
    autoStyle: 'system',
    ringtoneSources: ['music', 'file'],
  });
  jest.mocked(EjectCall.getRingtoneName).mockReturnValue('My song');
  const openSettings = jest.spyOn(Linking, 'openSettings').mockResolvedValue();
  const choose = jest.mocked(EjectCall.pickRingtone);
  await render(<SettingsScreen />);
  expect(ringtoneRow()).toHaveTextContent(/Default/);
  await user.press(ringtoneRow());
  const songs = screen.getByRole('button', { name: /^Choose from the Music app/ });

  choose.mockRejectedValueOnce(Object.assign(new Error(), { code: 'ERR_NO_MUSIC_ACCESS' }));
  await user.press(songs);
  await user.press(screen.getByRole('button', { name: 'Open settings' }));
  expect(openSettings).toHaveBeenCalled();

  choose.mockResolvedValueOnce({ ringtone: true, ringtoneSound: '/ringtone/My song.m4a' });
  await user.press(songs);
  expect(choose).toHaveBeenLastCalledWith('music');
  expect(sound('My song')).toBeChecked();
  expect(screen.queryByRole('button', { name: 'Open settings' })).not.toBeOnTheScreen();
});

test('plays the sounds of the app while the user compares them', async () => {
  await render(<SettingsScreen />);
  await user.press(ringtoneRow());
  expect(sound('Phone ringtone')).toBeChecked();
  expect(screen.getAllByRole('radio')).toHaveLength(4);

  await user.press(sound('Classic bell'));
  expect(EjectCall.playRingtone).toHaveBeenLastCalledWith('bell');
  expect(sound('Classic bell')).toBeChecked();
  expect(getSettings()).toMatchObject({ ringtone: true, ringtoneSound: 'bell' });

  jest.mocked(EjectCall.stopRingtone).mockClear();
  await user.press(sound('None'));
  expect(EjectCall.stopRingtone).toHaveBeenCalledTimes(1);
  expect(sound('None')).toBeChecked();
  expect(sound('Phone ringtone')).not.toBeChecked();
  expect(getSettings().ringtone).toBe(false);

  await user.press(sound('Phone ringtone'));
  expect(EjectCall.playRingtone).toHaveBeenLastCalledWith(null);
  await closeSheet();
  expect(EjectCall.stopRingtone).toHaveBeenCalledTimes(2);
  expect(screen.queryByRole('radio')).not.toBeOnTheScreen();
  expect(ringtoneRow()).toHaveTextContent(/Phone ringtone/);
});

test('applies a disguise and shows what the system really set', async () => {
  await render(<SettingsScreen />);
  jest.mocked(EjectCall.getDisguise).mockReturnValue('calculator');
  await pick(/^Disguise icon/, 'Calculator');
  expect(EjectCall.setDisguise).toHaveBeenCalledWith('calculator');
  expect(screen.getByRole('button', { name: /^Disguise icon/ })).toHaveTextContent(/Calculator/);

  jest.mocked(EjectCall.setDisguise).mockRejectedValueOnce(new Error('refused'));
  await pick(/^Disguise icon/, 'Weather');
  expect(screen.getByRole('button', { name: /^Disguise icon/ })).toHaveTextContent(/Calculator/);
});

test('hides the disguise where there is nothing to choose', async () => {
  jest.mocked(EjectCall.getCapabilities).mockReturnValueOnce({
    ...EjectCall.getCapabilities(),
    disguises: ['none'],
  });
  await render(<SettingsScreen />);
  expect(screen.queryByText('Disguise icon')).not.toBeOnTheScreen();
});

test('opens the pages without mounting the native preview', async () => {
  await render(<SettingsScreen />);
  expect(screen.container.queryAll((node) => node.type === 'CallPreview')).toHaveLength(0);
  await user.press(screen.getByRole('button', { name: /^Call screen/ }));
  expect(router.push).toHaveBeenCalledWith('/call-style');
});

test('offers ad privacy choices only where the law requires them', async () => {
  await render(<SettingsScreen />);
  expect(screen.queryByText('Ad privacy choices')).not.toBeOnTheScreen();

  jest.mocked(useAdPrivacyRequired).mockReturnValue(true);
  await screen.rerender(<SettingsScreen />);
  expect(screen.getByRole('button', { name: 'Ad privacy choices' })).toBeOnTheScreen();
});
