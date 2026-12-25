import { AdsConsent, type AdsConsentInfo } from 'react-native-google-mobile-ads';

import { EjectCall } from '../../../modules/eject-call';
import { initAnalytics, track } from '../analytics';
import { gatherConsent } from '../consent';

jest.mock('react-native-google-mobile-ads', () => ({
  AdsConsent: {
    requestInfoUpdate: jest.fn(),
    loadAndShowConsentFormIfRequired: jest.fn(),
    getConsentInfo: jest.fn(),
    getGdprApplies: jest.fn(),
    getPurposeConsents: jest.fn(),
  },
  AdsConsentPrivacyOptionsRequirementStatus: { REQUIRED: 'REQUIRED' },
}));

const ump = jest.mocked(AdsConsent);

async function answer(canRequestAds: boolean, gdpr: boolean, purposes = '') {
  ump.getConsentInfo.mockResolvedValue({ canRequestAds } as AdsConsentInfo);
  ump.getGdprApplies.mockResolvedValue(gdpr);
  ump.getPurposeConsents.mockResolvedValue(purposes);
  await gatherConsent();
  await initAnalytics();
}

// In order: before the first answer nothing is known, and it cannot be forgotten later.
test('keeps events until consent is known, then sends them once', async () => {
  track('onboarding_done', { step_count: 1 });
  expect(EjectCall.logEvent).not.toHaveBeenCalled();
  await answer(true, false);
  await initAnalytics();
  expect(EjectCall.logEvent).toHaveBeenCalledTimes(1);
  expect(EjectCall.logEvent).toHaveBeenCalledWith('onboarding_done', { step_count: 1 });
});

test.each([
  ['consent is missing', false, false, ''],
  ['an EEA user refused everything', true, true, ''],
  ['an EEA user refused storage', true, true, '0111111111'],
])('sends nothing when %s', async (_, canRequestAds, gdpr, purposes) => {
  await answer(canRequestAds, gdpr, purposes);
  jest.mocked(EjectCall.logEvent).mockClear();
  track('eject_fired');
  expect(EjectCall.logEvent).not.toHaveBeenCalled();
});

test('sends events when an EEA user agreed', async () => {
  await answer(true, true, '1111111111');
  track('eject_fired');
  expect(EjectCall.logEvent).toHaveBeenCalledWith('eject_fired', {});
});

test('a failing logger does not reach the caller', () => {
  jest.spyOn(console, 'warn').mockImplementation(() => undefined);
  jest.mocked(EjectCall.logEvent).mockImplementationOnce(() => {
    throw new Error('no Firebase');
  });
  expect(() => track('eject_fired')).not.toThrow();
});
