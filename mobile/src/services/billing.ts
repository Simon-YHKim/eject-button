import {
  deepLinkToSubscriptions,
  ErrorCode,
  fetchProducts,
  finishTransaction,
  getAvailablePurchases,
  initConnection,
  purchaseErrorListener,
  purchaseUpdatedListener,
  requestPurchase,
  restorePurchases,
  type Purchase,
} from 'expo-iap';
import { AppState } from 'react-native';

import { updateSettings, useSettings } from '../state/settings';
import { track } from './analytics';
import { PACKAGE_ID } from './growth';
import { observable } from './observable';

export type BuyResult = 'bought' | 'cancelled' | 'pending' | 'failed';
export type RestoreResult = 'restored' | 'nothing' | 'failed';

export type Premium = {
  isPremium: boolean;
  /** Old lifetime purchase that only removes ads. */
  adsRemoved: boolean;
  /** Localized monthly price. `null` while loading or when the store is not available. */
  price: string | null;
  storeAvailable: boolean;
  buy: () => Promise<BuyResult>;
  restore: () => Promise<RestoreResult>;
  manage: () => Promise<void>;
};

const PREMIUM = 'eject_premium_monthly';
/** Not sold any more. Past buyers keep it. */
const REMOVE_ADS = 'eject_remove_ads_lifetime';

/** No price while the store counts as available means that the price is still loading. */
const offer = observable<Pick<Premium, 'price' | 'storeAvailable'>>({
  price: null,
  storeAvailable: true,
});

/** Goes up with every purchase, so that an older answer from the store cannot undo it. */
let purchaseCount = 0;

/** Why the last purchase failed. Android tells only the listener, just before the request ends. */
let purchaseError: { code?: ErrorCode } | undefined;

export async function initBilling(): Promise<void> {
  // Also reports purchases that finish later, for example after a slow payment.
  purchaseUpdatedListener((purchase) => void accept(purchase));
  purchaseErrorListener((error) => {
    purchaseError = error;
  });
  AppState.addEventListener('change', (state) => {
    if (state === 'active') void refresh();
  });
  await refresh();
}

async function refresh(): Promise<void> {
  await Promise.all([
    loadOffer(),
    syncPurchases().catch((error) => console.warn('Purchases could not be checked', error)),
  ]);
}

/** Every call uses the same connection. It is opened again if it was lost. */
async function connect(): Promise<void> {
  if (!(await initConnection())) throw new Error('No connection to the store');
}

async function loadOffer(): Promise<void> {
  try {
    await connect();
    const products = await fetchProducts({ skus: [PREMIUM], type: 'subs' });
    const price = products?.[0]?.displayPrice || null;
    offer.set({ price, storeAvailable: price !== null });
  } catch (error) {
    console.warn('Price could not be loaded', error);
    offer.set({ ...offer.get(), storeAvailable: false });
  }
}

function isOwned(purchase: Purchase): boolean {
  const suspended = 'isSuspendedAndroid' in purchase && purchase.isSuspendedAndroid;
  return (
    [PREMIUM, REMOVE_ADS].includes(purchase.productId) &&
    purchase.purchaseState === 'purchased' &&
    !suspended
  );
}

/**
 * Makes the saved rights match the store and returns whether anything is owned. Throws when the
 * store gives no answer, for example offline, and then the saved rights stay as they are.
 */
async function syncPurchases(): Promise<boolean> {
  await connect();
  const countBefore = purchaseCount;
  const owned = (await getAvailablePurchases()).filter(isOwned);
  if (purchaseCount !== countBefore) return true;

  const owns = (id: string) => owned.some(({ productId }) => productId === id);
  updateSettings({ isPremium: owns(PREMIUM), adsRemoved: owns(REMOVE_ADS) });
  await Promise.all(owned.map(finish));
  return owned.length > 0;
}

/** Unlocks what was bought. A purchase that is not paid yet comes again when it is. */
async function accept(purchase: Purchase): Promise<void> {
  if (!isOwned(purchase)) return;
  purchaseCount += 1;
  updateSettings(purchase.productId === PREMIUM ? { isPremium: true } : { adsRemoved: true });
  await finish(purchase);
}

/** Google refunds a purchase that is not acknowledged within three days. */
async function finish(purchase: Purchase): Promise<void> {
  if ('isAcknowledgedAndroid' in purchase && purchase.isAcknowledgedAndroid) return;
  try {
    await finishTransaction({ purchase, isConsumable: false });
  } catch (error) {
    // The next check of the purchases tries again.
    console.warn('Purchase could not be finished', error);
  }
}

async function buy(): Promise<BuyResult> {
  try {
    await connect();
    purchaseError = undefined;
    const result = await requestPurchase({
      type: 'subs',
      request: { apple: { sku: PREMIUM }, google: { skus: [PREMIUM] } },
    });
    const purchase = [result].flat().find((item) => item?.productId === PREMIUM);
    if (!purchase) throw purchaseError ?? new Error('The store returned no purchase');
    if (purchase.purchaseState === 'pending') return 'pending';
    if (!isOwned(purchase)) return 'failed';
    // The listener from initBilling gets the same purchase and unlocks it.
    track('premium_purchased', { product_id: PREMIUM });
    return 'bought';
  } catch (error) {
    const { code } = error as { code?: ErrorCode };
    if (code === ErrorCode.UserCancelled) return 'cancelled';
    // iOS: a parent has to approve the purchase first.
    if (code === ErrorCode.DeferredPayment) return 'pending';
    console.warn('Purchase failed', error);
    return 'failed';
  }
}

async function restore(): Promise<RestoreResult> {
  try {
    await connect();
    await restorePurchases();
    return (await syncPurchases()) ? 'restored' : 'nothing';
  } catch (error) {
    console.warn('Purchases could not be restored', error);
    return 'failed';
  }
}

async function manage(): Promise<void> {
  try {
    await deepLinkToSubscriptions({ skuAndroid: PREMIUM, packageNameAndroid: PACKAGE_ID });
  } catch (error) {
    console.warn('Subscription page could not be opened', error);
  }
}

export function usePremium(): Premium {
  const { isPremium, adsRemoved } = useSettings();
  return { isPremium, adsRemoved, ...offer.useValue(), buy, restore, manage };
}
