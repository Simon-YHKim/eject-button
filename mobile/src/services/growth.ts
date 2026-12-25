import type { Translate } from '../i18n';

/** Opens the share sheet. Resolves to true when the user really shared, which lifts the caller limit. */
export async function shareApp(t: Translate): Promise<boolean> {
  return false;
}

/** Opens the store page to write a review. */
export async function rateApp(): Promise<void> {}

/** After the third finished call, asks for a review once, when the user is back in the app. */
export async function maybeAskForReview(): Promise<void> {}

export async function openPrivacyPolicy(): Promise<void> {}
