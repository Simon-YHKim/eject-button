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

export async function initBilling(): Promise<void> {}

export function usePremium(): Premium {
  return {
    isPremium: false,
    adsRemoved: false,
    price: null,
    storeAvailable: false,
    buy: async () => 'failed',
    restore: async () => 'nothing',
    manage: async () => {},
  };
}
