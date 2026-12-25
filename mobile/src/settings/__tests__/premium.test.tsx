import { render, screen, userEvent } from '@testing-library/react-native';

import PremiumScreen from '../../app/premium';
import { usePremium, type Premium } from '../../services/billing';

jest.mock(
  'react-native-safe-area-context',
  () => jest.requireActual('react-native-safe-area-context/jest/mock').default,
);
jest.mock('expo-router', () => ({ router: {} }));
jest.mock('../../services/analytics', () => ({ track: jest.fn() }));
jest.mock('../../services/billing', () => ({ usePremium: jest.fn() }));
jest.mock('../../services/growth', () => ({ openPrivacyPolicy: jest.fn() }));

const user = userEvent.setup();

async function show(patch: Partial<Premium>) {
  const premium: Premium = {
    isPremium: false,
    adsRemoved: false,
    price: null,
    storeAvailable: true,
    buy: jest.fn(async () => 'cancelled' as const),
    restore: jest.fn(async () => 'nothing' as const),
    manage: jest.fn(async () => undefined),
    ...patch,
  };
  jest.mocked(usePremium).mockReturnValue(premium);
  await render(<PremiumScreen />);
  return premium;
}

test('waits for the price without showing a made-up one', async () => {
  await show({});
  expect(screen.getByRole('progressbar')).toBeOnTheScreen();
  expect(screen.queryByText(/Subscribe/)).not.toBeOnTheScreen();
});

test('says when the store is not available', async () => {
  await show({ storeAvailable: false });
  expect(screen.getByText('The store is not available right now.')).toBeOnTheScreen();
  expect(screen.queryByRole('progressbar')).not.toBeOnTheScreen();
});

test('subscribes at the price of the store', async () => {
  const { buy } = await show({ price: '₩1,900' });
  expect(screen.getByText(/Renews every month/)).toBeOnTheScreen();
  await user.press(screen.getByRole('button', { name: 'Subscribe for ₩1,900 a month' }));
  expect(buy).toHaveBeenCalledTimes(1);
});

test('reports the result of a restore', async () => {
  await show({ price: '₩1,900' });
  await user.press(screen.getByRole('button', { name: 'Restore purchases' }));
  expect(screen.getByText('No purchases found')).toBeOnTheScreen();
});

test('offers only the subscription management to a subscriber', async () => {
  const { manage } = await show({ isPremium: true, price: '₩1,900' });
  expect(screen.getByText('Premium is on')).toBeOnTheScreen();
  expect(screen.queryByText(/Subscribe for/)).not.toBeOnTheScreen();
  await user.press(screen.getByRole('button', { name: 'Manage subscription' }));
  expect(manage).toHaveBeenCalled();
});

test('tells owners of the old purchase that ads are gone, and still offers premium', async () => {
  await show({ adsRemoved: true, price: '₩1,900' });
  expect(screen.getByText('Ads are removed')).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: /^Subscribe/ })).toBeOnTheScreen();
});
