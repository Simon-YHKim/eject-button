import { useEffect } from 'react';

import { initAds } from './ads';
import { initAnalytics } from './analytics';
import { initBilling } from './billing';

/** A service that fails is skipped until the next start. Calls do not need any of them. */
function skip(error: unknown): void {
  console.warn('Service did not start', error);
}

/** Call once from the root layout, after the first screen is visible. */
export function useAppServices(): void {
  useEffect(() => {
    void initBilling().catch(skip);
    // Consent is asked inside initAds, and analytics may only start after the answer.
    void initAds().catch(skip).then(initAnalytics);
  }, []);
}
