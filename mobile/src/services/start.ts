import { useEffect } from 'react';

import { initAds } from './ads';
import { initAnalytics } from './analytics';
import { initBilling } from './billing';

/** Call once from the root layout, after the first screen is visible. */
export function useAppServices(): void {
  useEffect(() => {
    void initBilling();
    void initAds().then(initAnalytics);
  }, []);
}
