import { act, render, screen, userEvent } from '@testing-library/react-native';
import { AppState } from 'react-native';

import { EjectCall, type Permission, type PermissionStatus } from '../../../modules/eject-call';
import HelpScreen from '../../app/help';

jest.mock(
  'react-native-safe-area-context',
  () => jest.requireActual('react-native-safe-area-context/jest/mock').default,
);
jest.mock('expo-router', () => ({ router: {} }));

const user = userEvent.setup();

let phone: Record<Permission, PermissionStatus>;

beforeEach(() => {
  phone = {
    overlay: 'denied',
    callingAccount: 'denied',
    notifications: 'granted',
    battery: 'denied',
    phoneState: 'denied',
    alarm: 'unavailable',
  };
  jest.mocked(EjectCall.getPermission).mockImplementation((permission) => phone[permission]);
});

test('lists what this phone has, the overlay first, and offers only what is off', async () => {
  await render(<HelpScreen />);
  const rows = screen.getAllByRole('button').slice(1);
  expect(rows).toHaveLength(3);
  expect(rows[0]).toHaveTextContent(/Display over other apps.*Needed to show the call.*Off/);
  expect(screen.getByText('Notifications')).toBeOnTheScreen();
  expect(screen.getByText('On')).toBeOnTheScreen();
  expect(screen.queryByText('Alarms')).not.toBeOnTheScreen();
});

test('asks for a permission and shows the new state', async () => {
  jest.mocked(EjectCall.requestPermission).mockImplementationOnce(async (permission) => {
    phone[permission] = 'granted';
    return 'granted';
  });
  await render(<HelpScreen />);
  await user.press(screen.getByRole('button', { name: /^Phone status/ }));
  expect(EjectCall.requestPermission).toHaveBeenCalledWith('phoneState');
  expect(screen.queryByRole('button', { name: /^Phone status/ })).not.toBeOnTheScreen();
});

test('says from which delay on the alarm permission matters', async () => {
  phone.alarm = 'denied';
  await render(<HelpScreen />);
  expect(screen.getByText('Needed for delays longer than 2 min.')).toBeOnTheScreen();
});

test('refreshes when the user comes back from the system settings', async () => {
  const listen = jest.spyOn(AppState, 'addEventListener');
  await render(<HelpScreen />);
  expect(screen.getByText(/find Eject Button in the list/)).toBeOnTheScreen();

  phone.overlay = 'granted';
  await act(async () => listen.mock.calls.forEach(([, listener]) => listener('active')));
  expect(screen.queryByText(/find Eject Button in the list/)).not.toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: /^Display over/ })).not.toBeOnTheScreen();
});
