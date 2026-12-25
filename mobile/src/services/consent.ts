import {
  AdsConsent,
  AdsConsentPrivacyOptionsRequirementStatus,
} from 'react-native-google-mobile-ads';

import { EjectCall, type Settings } from '../../modules/eject-call';
import { observable } from './observable';

type Consent = {
  /** Google's consent SDK allows ad requests. */
  ads: boolean;
  analytics: boolean;
  /** The user must be able to change the choice later. */
  changeable: boolean;
};

/** `null` until this start of the app has an answer. */
export const consent = observable<Consent | null>(null);

export function seesAds({ isPremium, adsRemoved }: Settings): boolean {
  return !isPremium && !adsRemoved;
}

/**
 * Someone who opens the app for the first time may need a call right now, so nothing is asked
 * before the first call. On iOS the same form also leads to the system tracking prompt, if an
 * IDFA message is set up in AdMob; the app never asks for tracking by itself.
 */
function mayShowForm(): boolean {
  const settings = EjectCall.getSettings();
  return seesAds(settings) && settings.callCount > 0 && EjectCall.getState().phase === 'idle';
}

export async function gatherConsent(): Promise<void> {
  try {
    await AdsConsent.requestInfoUpdate();
    if (mayShowForm()) await AdsConsent.loadAndShowConsentFormIfRequired();
  } catch (error) {
    // Offline: the choice made on an earlier start still counts.
    console.warn('Consent could not be updated', error);
  }
  await readConsent();
}

export async function changeConsent(): Promise<void> {
  await AdsConsent.showPrivacyOptionsForm();
  await readConsent();
}

/** Native code also sends events, so it has to know the answer too. */
function apply(answer: Consent): void {
  EjectCall.setAnalyticsEnabled(answer.analytics);
  consent.set(answer);
}

async function readConsent(): Promise<void> {
  try {
    const info = await AdsConsent.getConsentInfo();
    // `canRequestAds` is also true for a user who refused everything, so analytics needs a closer
    // look: in the EEA and UK purpose 1 is the permission to store data on the device.
    const mayStoreData =
      !(await AdsConsent.getGdprApplies()) ||
      (await AdsConsent.getPurposeConsents()).startsWith('1');
    apply({
      ads: info.canRequestAds,
      analytics: info.canRequestAds && mayStoreData,
      changeable:
        info.privacyOptionsRequirementStatus === AdsConsentPrivacyOptionsRequirementStatus.REQUIRED,
    });
  } catch (error) {
    console.warn('Consent could not be read', error);
    apply({ ads: false, analytics: false, changeable: false });
  }
}
