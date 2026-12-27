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

beforeEach(() => updateSettings({ callStyle: 'auto', callPhoto: null, selectedCallerId: 'dad' }));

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

test('a photo becomes the background of the call and can be removed', async () => {
  const pick = jest.mocked(EjectCall.pickCallPhoto);
  await render(<CallStyleScreen />);
  expect(preview().photo).toBeNull();
  expect(screen.queryByRole('button', { name: 'Back to the default' })).not.toBeOnTheScreen();

  pick.mockResolvedValueOnce('/files/call_photo/1.jpg');
  await user.press(screen.getByRole('button', { name: 'Choose a photo' }));
  expect(preview().photo).toBe('/files/call_photo/1.jpg');

  // The user left the picker without choosing.
  pick.mockResolvedValueOnce(null);
  await user.press(screen.getByRole('button', { name: 'Choose a photo' }));
  expect(getSettings().callPhoto).toBe('/files/call_photo/1.jpg');

  await user.press(screen.getByRole('button', { name: 'Back to the default' }));
  expect(preview().photo).toBeNull();
});

test('says when a photo cannot be opened', async () => {
  jest.mocked(EjectCall.pickCallPhoto).mockRejectedValueOnce(new Error());
  await render(<CallStyleScreen />);
  await user.press(screen.getByRole('button', { name: 'Choose a photo' }));
  expect(screen.getByText(/could not be opened/)).toBeOnTheScreen();
  await user.press(screen.getByRole('button', { name: 'Choose a photo' }));
  expect(screen.queryByText(/could not be opened/)).not.toBeOnTheScreen();
});

test('a double tap opens one picker', async () => {
  const pick = jest.mocked(EjectCall.pickCallPhoto);
  pick.mockClear();
  let choose = (_photo: string | null) => {};
  pick.mockReturnValueOnce(new Promise((resolve) => (choose = resolve)));
  await render(<CallStyleScreen />);
  const button = screen.getByRole('button', { name: 'Choose a photo' });
  await user.press(button);
  await user.press(button);
  expect(pick).toHaveBeenCalledTimes(1);
  await act(async () => choose('/files/call_photo/2.jpg'));
  expect(preview().photo).toBe('/files/call_photo/2.jpg');
});

test('the phone app brings its own background', async () => {
  updateSettings({ callStyle: 'system' });
  await render(<CallStyleScreen />);
  expect(screen.queryByRole('button', { name: 'Choose a photo' })).not.toBeOnTheScreen();
  expect(screen.getByText(/saved photo appears too/)).toBeOnTheScreen();
});

test('says whose name is large on a Galaxy', async () => {
  updateSettings({ callStyle: 'system' });
  jest.mocked(EjectCall.getCapabilities).mockReturnValueOnce({
    ...EjectCall.getCapabilities(),
    autoStyle: 'oneui',
  });
  await render(<CallStyleScreen />);
  expect(screen.getByText(/the number is large and the name is small/)).toBeOnTheScreen();
  expect(screen.queryByText(/saved photo appears too/)).not.toBeOnTheScreen();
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

test('iOS offers no other screen, but a photo for the call that the app draws', async () => {
  jest.mocked(EjectCall.getCapabilities).mockReturnValueOnce({
    ...EjectCall.getCapabilities(),
    callStyles: ['system'],
    autoStyle: 'system',
  });
  await render(<CallStyleScreen />);
  expect(screen.getByText(/also shows this app’s name/)).toBeOnTheScreen();
  expect(screen.queryByRole('radio', { name: /style/ })).not.toBeOnTheScreen();
  expect(screen.container.queryAll((node) => node.type === 'CallPreview')).toEqual([]);

  const hidden = { includeHiddenElements: true };
  expect(screen.getByText('Dad', hidden)).toBeOnTheScreen();
  expect(screen.getByText('Decline', hidden)).toBeOnTheScreen();
  await user.press(screen.getByRole('radio', { name: 'In call' }));
  expect(screen.getByText('00:00', hidden)).toBeOnTheScreen();

  const callFrom = (label: string) =>
    act(() =>
      updateSettings({
        customCallers: [{ id: 'custom_1', name: 'Jo', label, fromContacts: false }],
        selectedCallerId: 'custom_1',
      }),
    );
  await user.press(screen.getByRole('radio', { name: 'Ringing' }));
  for (const number of ['+82 10-1234-5678', '０９０－１２３４－５６７８']) {
    await callFrom(number);
    expect(screen.getByText('Mobile', hidden)).toBeOnTheScreen();
    expect(screen.queryByText(number, hidden)).toBeNull();
  }
  await callFrom('Team 2');
  expect(screen.getByText('Team 2', hidden)).toBeOnTheScreen();
  updateSettings({ customCallers: [], selectedCallerId: 'dad' });

  jest.mocked(EjectCall.pickCallPhoto).mockResolvedValueOnce('/call_photo/1.jpg');
  await user.press(screen.getByRole('button', { name: 'Choose a photo' }));
  expect(screen.getByTestId('call-photo', hidden)).toHaveProp('source', {
    uri: 'file:///call_photo/1.jpg',
  });
});
