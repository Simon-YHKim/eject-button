import { EjectCall } from '../../modules/eject-call';
import { updateSettings } from '../state/settings';

export const QUICK_DELAYS = [0, 10, 60];

const LONGEST_DELAY = 9999;

/** Where the system can wake the app with an alarm, the delay may be longer than a real-looking call allows. */
export function maxDelay(): number {
  return EjectCall.getPermission('alarm') === 'unavailable'
    ? EjectCall.getCapabilities().maxCallDelaySeconds
    : LONGEST_DELAY;
}

export function chooseDelay(delaySeconds: number): void {
  updateSettings({ delaySeconds });
  const needsAlarm = delaySeconds > EjectCall.getCapabilities().maxCallDelaySeconds;
  // Someone who refused is not sent to the Settings app again. The help page still offers it.
  if (needsAlarm && EjectCall.getPermission('alarm') === 'undetermined') {
    void EjectCall.requestPermission('alarm').catch(() => {});
  }
}
