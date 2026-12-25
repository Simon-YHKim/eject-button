/** Asks for consent where the law requires it, then starts the ad SDK. No ads before that. */
export async function initAds(): Promise<void> {}

/** A banner for free users, or nothing. Takes only the height it really needs. */
export function Banner() {
  return null;
}

/** Shows a full-screen ad if one is ready and the limits allow it. */
export async function showInterstitialAfterCall(): Promise<void> {}

/** True where the user must be able to change the ad consent later. */
export function useAdPrivacyRequired(): boolean {
  return false;
}

export async function openAdPrivacy(): Promise<void> {}
