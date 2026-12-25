import { act, render, screen, userEvent } from '@testing-library/react-native';

import { AppState } from 'react-native';

import { EjectCall } from '../../../modules/eject-call';
import CallStyleScreen from '../../app/call-style';
import { getSettings, updateSettings } from '../../state/settings';

jest.mock(
  'react-native-safe-area-context',
  () => jest.requireActual('react-native-safe-area-context/jest/mock').default,
);
jest.mock('expo-router', () => ({ router: {} }));

const user = userEvent.setup();

const preview = () => screen.container.queryAll((node) => node.type === 'CallPreview')[0].props;

beforeEach(() => updateSettings({ callStyle: 'auto', selectedCallerId: 'dad' }));

test('starts with the screen that matches this phone and the chosen caller', async () => {
  await render(<CallStyleScreen />);
  expect(screen.getByRole('radio', { name: /^Automatic/ })).toBeChecked();
  expect(screen.getByText('Matches this phone: Pixel style')).toBeOnTheScreen();
  expect(preview()).toMatchObject({ style: 'pixel', phase: 'ringing', callerName: 'Dad' });
});

test('previews and saves another style', async () => {
  await render(<CallStyleScreen />);
  await user.press(screen.getByRole('radio', { name: 'Galaxy style' }));
  await user.press(screen.getByRole('radio', { name: 'In call' }));
  expect(preview()).toMatchObject({ style: 'oneui', phase: 'inCall' });
  expect(getSettings().callStyle).toBe('oneui');
});

test('the screen of the phone itself needs a switch in the phone settings first', async () => {
  const status = jest.mocked(EjectCall.getPermission).mockReturnValue('denied');
  jest.mocked(EjectCall.requestPermission).mockResolvedValueOnce('denied');
  await render(<CallStyleScreen />);
  const choice = () => screen.getByRole('radio', { name: /^This phone's own call screen/ });

  await user.press(choice());
  await user.press(screen.getByRole('button', { name: 'Open settings' }));
  expect(EjectCall.requestPermission).toHaveBeenCalledWith('callingAccount');
  expect(getSettings().callStyle).toBe('auto');

  status.mockReturnValue('granted');
  const listeners = jest.mocked(AppState.addEventListener).mock.calls;
  await act(() => listeners.forEach(([, listener]) => listener('active')));
  expect(getSettings().callStyle).toBe('system');
  expect(choice()).toBeChecked();
  expect(screen.queryByRole('button', { name: 'Open settings' })).not.toBeOnTheScreen();
});

test('offers no choice on iOS', async () => {
  jest.mocked(EjectCall.getCapabilities).mockReturnValueOnce({
    ...EjectCall.getCapabilities(),
    callStyles: ['system'],
    autoStyle: 'system',
  });
  await render(<CallStyleScreen />);
  expect(screen.getByText(/same screen as for real calls/)).toBeOnTheScreen();
  expect(screen.queryByRole('radio')).not.toBeOnTheScreen();
  expect(preview().style).toBe('system');
});
