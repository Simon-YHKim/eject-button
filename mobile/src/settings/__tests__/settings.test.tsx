import { render, screen, userEvent } from '@testing-library/react-native';
import { router } from 'expo-router';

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

test('takes a ringtone from the list of the phone', async () => {
  const choose = jest.mocked(EjectCall.pickRingtone);
  jest.mocked(EjectCall.getRingtoneName).mockReturnValue('Over the Horizon');
  await render(<SettingsScreen />);
  const row = screen.getByRole('button', { name: /^Ringtone/ });
  expect(row).toHaveTextContent(/Phone ringtone/);

  choose.mockResolvedValueOnce({ ringtone: true, ringtoneSound: 'content://media/7' });
  await user.press(row);
  expect(getSettings().ringtoneSound).toBe('content://media/7');
  expect(EjectCall.getRingtoneName).toHaveBeenLastCalledWith('content://media/7');
  expect(row).toHaveTextContent(/Over the Horizon/);

  // The user went back.
  await user.press(row);
  expect(getSettings().ringtoneSound).toBe('content://media/7');

  choose.mockResolvedValueOnce({ ringtone: false, ringtoneSound: null });
  await user.press(row);
  expect(getSettings().ringtone).toBe(false);
  expect(row).toHaveTextContent(/None/);
  expect(EjectCall.playRingtone).not.toHaveBeenCalled();
});

test('a phone without a list of ringtones can still be silent', async () => {
  jest.mocked(EjectCall.pickRingtone).mockRejectedValue(new Error('no activity'));
  await render(<SettingsScreen />);
  const row = screen.getByRole('button', { name: /^Ringtone/ });
  await user.press(row);
  expect(getSettings().ringtone).toBe(false);
  await user.press(row);
  expect(getSettings().ringtone).toBe(true);
  jest.mocked(EjectCall.pickRingtone).mockResolvedValue(null);
});

test('plays the sounds of the app while the user compares them', async () => {
  const capabilities = EjectCall.getCapabilities();
  jest.mocked(EjectCall.getCapabilities).mockReturnValueOnce({
    ...capabilities,
    autoStyle: 'system',
    ringtones: ['bell', 'digital', 'chime', 'upbeat'],
  });
  const sound = (name: string) => screen.getByRole('radio', { name });
  await render(<SettingsScreen />);
  await user.press(screen.getByRole('button', { name: /^Ringtone/ }));
  expect(sound('Default')).toBeChecked();
  expect(screen.getAllByRole('radio')).toHaveLength(6);

  await user.press(sound('Classic bell'));
  expect(EjectCall.playRingtone).toHaveBeenLastCalledWith('bell');
  expect(sound('Classic bell')).toBeChecked();
  expect(getSettings()).toMatchObject({ ringtone: true, ringtoneSound: 'bell' });

  await user.press(sound('None'));
  expect(EjectCall.stopRingtone).toHaveBeenCalledTimes(1);
  expect(sound('None')).toBeChecked();
  expect(sound('Default')).not.toBeChecked();
  expect(getSettings().ringtone).toBe(false);

  await user.press(sound('Default'));
  expect(EjectCall.playRingtone).toHaveBeenLastCalledWith(null);
  await user.press(screen.getAllByRole('button', { name: 'Close' }).at(-1)!);
  expect(EjectCall.stopRingtone).toHaveBeenCalledTimes(2);
  expect(screen.queryByRole('radio')).not.toBeOnTheScreen();
  expect(screen.getByRole('button', { name: /^Ringtone/ })).toHaveTextContent(/Default/);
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
