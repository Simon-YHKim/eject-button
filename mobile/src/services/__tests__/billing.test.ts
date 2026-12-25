import { act, renderHook } from '@testing-library/react-native';
import {
  ErrorCode,
  fetchProducts,
  finishTransaction,
  getAvailablePurchases,
  initConnection,
  purchaseErrorListener,
  purchaseUpdatedListener,
  requestPurchase,
  type Purchase,
  type PurchaseAndroid,
} from 'expo-iap';
import { AppState } from 'react-native';

import { getSettings, updateSettings } from '../../state/settings';
import { track } from '../analytics';
import { initBilling, usePremium } from '../billing';

jest.mock('expo-iap', () => ({
  ErrorCode: { UserCancelled: 'user-cancelled', DeferredPayment: 'deferred-payment' },
  deepLinkToSubscriptions: jest.fn(),
  fetchProducts: jest.fn(),
  finishTransaction: jest.fn(),
  getAvailablePurchases: jest.fn(),
  initConnection: jest.fn(),
  purchaseErrorListener: jest.fn(),
  purchaseUpdatedListener: jest.fn(),
  requestPurchase: jest.fn(),
  restorePurchases: jest.fn(),
}));
jest.mock('../analytics', () => ({ track: jest.fn() }));
jest.mock('../growth', () => ({ PACKAGE_ID: 'com.simonykim.ejectbutton' }));

const PREMIUM = 'eject_premium_monthly';
const REMOVE_ADS = 'eject_remove_ads_lifetime';

function purchase(productId: string, more: Partial<PurchaseAndroid> = {}): Purchase {
  return {
    productId,
    purchaseState: 'purchased',
    isAcknowledgedAndroid: true,
    ...more,
  } as Purchase;
}

const store = {
  connect: jest.mocked(initConnection),
  products: jest.mocked(fetchProducts),
  purchases: jest.mocked(getAvailablePurchases),
  request: jest.mocked(requestPurchase),
  finish: jest.mocked(finishTransaction),
};

const offline = Object.assign(new Error('offline'), { code: 'network-error' });
let deliver: (purchase: Purchase) => void;
let report: Parameters<typeof purchaseErrorListener>[0];
let appState: (state: 'active' | 'background') => void;

async function premium() {
  const { result } = await renderHook(() => usePremium());
  return result;
}

function rights() {
  const { isPremium, adsRemoved } = getSettings();
  return { isPremium, adsRemoved };
}

beforeEach(async () => {
  jest.clearAllMocks();
  jest.spyOn(console, 'warn').mockImplementation(() => undefined);
  jest.mocked(purchaseUpdatedListener).mockImplementation((listener) => {
    deliver = listener;
    return { remove: jest.fn() };
  });
  jest.mocked(purchaseErrorListener).mockImplementation((listener) => {
    report = listener;
    return { remove: jest.fn() };
  });
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_, listener) => {
    appState = listener as typeof appState;
    return { remove: jest.fn() };
  });
  store.connect.mockResolvedValue(true);
  store.products.mockResolvedValue([{ id: PREMIUM, displayPrice: '₩1,900' }] as never);
  store.purchases.mockResolvedValue([]);
  updateSettings({ isPremium: false, adsRemoved: false });
});

describe('at start', () => {
  test('restores what the store knows and shows its price', async () => {
    store.purchases.mockResolvedValue([purchase(PREMIUM), purchase(REMOVE_ADS)]);
    await initBilling();
    expect((await premium()).current).toMatchObject({
      isPremium: true,
      adsRemoved: true,
      price: '₩1,900',
      storeAvailable: true,
    });
  });

  test('takes premium away when the store answers that there is no purchase', async () => {
    updateSettings({ isPremium: true, adsRemoved: true });
    store.purchases.mockResolvedValue([purchase(REMOVE_ADS)]);
    await initBilling();
    expect(rights()).toEqual({ isPremium: false, adsRemoved: true });
  });

  test.each([
    ['there is no connection', () => store.connect.mockRejectedValue(offline)],
    ['the connection is refused', () => store.connect.mockResolvedValue(false)],
    ['the purchases cannot be read', () => store.purchases.mockRejectedValue(offline)],
  ])('keeps premium when %s', async (_, fail) => {
    updateSettings({ isPremium: true, adsRemoved: true });
    fail();
    await initBilling();
    expect(rights()).toEqual({ isPremium: true, adsRemoved: true });
  });

  test('says that the store is not available when there is nothing to sell', async () => {
    store.products.mockResolvedValue([]);
    await initBilling();
    expect((await premium()).current).toMatchObject({ price: null, storeAvailable: false });
  });

  test.each([
    ['pending', purchase(PREMIUM, { purchaseState: 'pending', isAcknowledgedAndroid: false })],
    ['suspended', purchase(PREMIUM, { isSuspendedAndroid: true })],
    ['unknown', purchase('something_else', { isAcknowledgedAndroid: false })],
  ])('a purchase that is %s unlocks nothing and is not finished', async (_, item) => {
    store.purchases.mockResolvedValue([item]);
    await initBilling();
    deliver(item);
    expect(rights()).toEqual({ isPremium: false, adsRemoved: false });
    expect(store.finish).not.toHaveBeenCalled();
  });

  test('acknowledges what is not acknowledged yet, and never consumes', async () => {
    const old = purchase(REMOVE_ADS, { isAcknowledgedAndroid: false });
    store.purchases.mockResolvedValue([purchase(PREMIUM), old]);
    store.finish.mockRejectedValue(offline); // the next start tries again
    await initBilling();
    expect(store.finish.mock.calls).toEqual([[{ purchase: old, isConsumable: false }]]);
    expect(rights().adsRemoved).toBe(true);
  });
});

test('checks again when the user comes back to the app', async () => {
  await initBilling();
  store.purchases.mockResolvedValue([purchase(PREMIUM)]);
  await act(async () => appState('active'));
  expect(rights().isPremium).toBe(true);
});

test('an older answer from the store does not undo a purchase', async () => {
  await initBilling();
  let answer: (purchases: Purchase[]) => void = () => undefined;
  store.purchases.mockReturnValue(new Promise((resolve) => (answer = resolve)));
  await act(async () => appState('active'));
  await act(async () => deliver(purchase(PREMIUM)));
  await act(async () => answer([]));
  expect(rights().isPremium).toBe(true);
});

describe('buying', () => {
  test('unlocks premium', async () => {
    const bought = purchase(PREMIUM, { isAcknowledgedAndroid: false });
    store.request.mockImplementation(async () => {
      deliver(bought);
      return [bought];
    });
    await initBilling();
    const result = await premium();
    await act(async () => expect(await result.current.buy()).toBe('bought'));
    expect(result.current.isPremium).toBe(true);
    expect(store.finish).toHaveBeenCalledTimes(1);
    expect(track).toHaveBeenCalledWith('premium_purchased', { product_id: PREMIUM });
  });

  test('a pending purchase does not unlock premium until it is paid', async () => {
    const pending = purchase(PREMIUM, { purchaseState: 'pending', isAcknowledgedAndroid: false });
    store.request.mockImplementation(async () => {
      deliver(pending);
      return [pending];
    });
    await initBilling();
    const result = await premium();
    await act(async () => expect(await result.current.buy()).toBe('pending'));
    expect(result.current.isPremium).toBe(false);
    expect(track).not.toHaveBeenCalled();

    await act(async () => deliver(purchase(PREMIUM, { isAcknowledgedAndroid: false })));
    expect(result.current.isPremium).toBe(true);
  });

  const outcomes = [
    ['cancelled', { code: ErrorCode.UserCancelled }],
    ['pending', { code: ErrorCode.DeferredPayment }],
    ['failed', offline],
  ] as const;

  test.each(outcomes)('reports %s on iOS, where the request throws', async (expected, error) => {
    await initBilling();
    store.request.mockRejectedValue(error);
    expect(await (await premium()).current.buy()).toBe(expected);
    expect(rights().isPremium).toBe(false);
  });

  test.each(outcomes)('reports %s on Android, where only the listener hears it', async (expected, error) => {
    await initBilling();
    store.request.mockImplementation(async () => {
      report(error as Parameters<typeof report>[0]);
      return [];
    });
    expect(await (await premium()).current.buy()).toBe(expected);
    expect(rights().isPremium).toBe(false);
  });

  test('an old error does not explain a new purchase that ends with nothing', async () => {
    await initBilling();
    report({ code: ErrorCode.UserCancelled } as Parameters<typeof report>[0]);
    store.request.mockResolvedValue([]);
    expect(await (await premium()).current.buy()).toBe('failed');
  });
});

test('restores on demand', async () => {
  await initBilling();
  const { restore } = (await premium()).current;
  await act(async () => expect(await restore()).toBe('nothing'));
  store.purchases.mockResolvedValue([purchase(REMOVE_ADS)]);
  await act(async () => expect(await restore()).toBe('restored'));
  store.purchases.mockRejectedValue(offline);
  expect(await restore()).toBe('failed');
  expect(rights().adsRemoved).toBe(true);
});
