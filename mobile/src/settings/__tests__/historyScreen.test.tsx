import { render, screen, userEvent } from '@testing-library/react-native';

import { EjectCall, type HistoryEntry } from '../../../modules/eject-call';
import HistoryScreen from '../../app/history';

jest.mock(
  'react-native-safe-area-context',
  () => jest.requireActual('react-native-safe-area-context/jest/mock').default,
);
jest.mock('expo-router', () => ({ router: {} }));

const user = userEvent.setup();

const oldEntry: HistoryEntry = {
  id: '1',
  callerName: 'Dad',
  trigger: 'button',
  reason: 'missed',
  at: null,
  legacyDate: '03/02 18:40',
  durationSeconds: 0,
};

test('shows an old entry with its own date', async () => {
  jest.mocked(EjectCall.getHistory).mockReturnValue([oldEntry]);
  await render(<HistoryScreen />);
  expect(screen.getByText('Dad')).toBeOnTheScreen();
  expect(screen.getByText('03/02 18:40')).toBeOnTheScreen();
  expect(screen.queryByText('Missed')).not.toBeOnTheScreen();
});

test('clears only after a confirmation', async () => {
  let saved = [oldEntry];
  jest.mocked(EjectCall.getHistory).mockImplementation(() => saved);
  jest.mocked(EjectCall.clearHistory).mockImplementation(() => {
    saved = [];
  });
  await render(<HistoryScreen />);

  await user.press(screen.getByRole('button', { name: 'Clear history' }));
  await user.press(screen.getByRole('button', { name: 'Cancel' }));
  expect(EjectCall.clearHistory).not.toHaveBeenCalled();

  await user.press(screen.getByRole('button', { name: 'Clear history' }));
  await user.press(screen.getByRole('button', { name: 'Delete' }));
  expect(screen.getByText('No calls yet')).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Clear history' })).not.toBeOnTheScreen();
});
