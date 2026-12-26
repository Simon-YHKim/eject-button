import * as StoreReview from 'expo-store-review';
import * as WebBrowser from 'expo-web-browser';
import { AppState, Linking, Platform, Share } from 'react-native';

import { EjectCall } from '../../modules/eject-call';
import type { Translate } from '../i18n';
import { updateSettings } from '../state/settings';

export const PACKAGE_ID = 'com.simonykim.ejectbutton';
const PLAY_STORE_URL = `https://play.google.com/store/apps/details?id=${PACKAGE_ID}`;
const PRIVACY_POLICY_URL = 'https://eject-button.hwanydanh.workers.dev/privacy-policy';

const CALLS_BEFORE_REVIEW = 3;
/** The last call may have been a real emergency. Its surroundings should be over by now. */
const CALM_AFTER_CALL = 10 * 60_000;

/** `ios.appStoreUrl` from app.json. The page opens once the app is released. */
function appStoreUrl(): string | null {
  return Platform.OS === 'ios' ? StoreReview.storeUrl() : null;
}

/**
 * Opens the share sheet. Resolves to true when the user really shared, which lifts the caller
 * limit. Android never tells whether the user picked an app, so there opening the sheet counts.
 */
export async function shareApp(t: Translate): Promise<boolean> {
  try {
    const { action } = await Share.share({
      message: `${t('shareMessage')}\n${appStoreUrl() ?? PLAY_STORE_URL}`,
    });
    if (action !== Share.sharedAction) return false;
    updateSettings({ hasShared: true });
    return true;
  } catch (error) {
    console.warn('Share sheet could not be opened', error);
    return false;
  }
}

/** Opens the store page to write a review. */
export async function rateApp(): Promise<void> {
  try {
    const appStore = appStoreUrl();
    if (appStore) await Linking.openURL(`${appStore}?action=write-review`);
    else if (Platform.OS === 'android') await Linking.openURL(PLAY_STORE_URL);
  } catch (error) {
    console.warn('Store page could not be opened', error);
  }
}

/** After the third finished call, asks for a review once, when the user is back in the app. */
export async function maybeAskForReview(): Promise<void> {
  // Native counts the calls, so the cached settings may be behind.
  const { callCount, reviewRequested } = EjectCall.getSettings();
  if (reviewRequested || callCount < CALLS_BEFORE_REVIEW) return;
  if (AppState.currentState !== 'active' || EjectCall.getState().phase !== 'idle') return;

  const [last] = EjectCall.getHistory();
  // The user may have cleared the history straight after a call.
  if (!last) return;
  const lastCallEnded = (last.at ?? 0) + last.durationSeconds * 1000;
  if (Date.now() - lastCallEnded < CALM_AFTER_CALL) return;

  updateSettings({ reviewRequested: true });
  try {
    await StoreReview.requestReview();
  } catch (error) {
    console.warn('Review could not be requested', error);
    updateSettings({ reviewRequested: false });
  }
}

export async function openPrivacyPolicy(): Promise<void> {
  try {
    await WebBrowser.openBrowserAsync(PRIVACY_POLICY_URL);
  } catch (error) {
    console.warn('Privacy policy could not be opened', error);
  }
}

/** Apple's standard agreement. App Review expects a link to it next to a subscription. */
export async function openTermsOfUse(): Promise<void> {
  try {
    await WebBrowser.openBrowserAsync(
      'https://www.apple.com/legal/internet-services/itunes/dev/stdeula/',
    );
  } catch (error) {
    console.warn('Terms of use could not be opened', error);
  }
}
