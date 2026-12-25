import { EjectCall } from '../../modules/eject-call';
import { getSettings, updateSettings } from '../state/settings';

export const QUICK_DELAYS = [0, 10, 60];

const LONGEST_DELAY = 9999;

/** Android keeps the phone awake for delays up to this long. iOS allows less than that. */
export const longestWithoutAlarm = () =>
  Math.min(120, EjectCall.getCapabilities().maxCallDelaySeconds);

/** The app can only wait longer than the system lets it if an alarm or a notification can wake the user. */
export function maxDelay(): number {
  const alarm = EjectCall.getPermission('alarm');
  const canWake =
    alarm === 'granted' ||
    alarm === 'undetermined' ||
    EjectCall.getPermission('notifications') === 'granted';
  return canWake ? LONGEST_DELAY : EjectCall.getCapabilities().maxCallDelaySeconds;
}

/** Shortens the saved delay if the user has turned off what would wake them after a longer one. */
export function checkDelay(): void {
  const { maxCallDelaySeconds } = EjectCall.getCapabilities();
  if (getSettings().delaySeconds <= maxCallDelaySeconds) return;
  const canWake = (['alarm', 'notifications'] as const).some(
    (permission) => EjectCall.getPermission(permission) === 'granted',
  );
  if (!canWake) updateSettings({ delaySeconds: maxCallDelaySeconds });
}

export function chooseDelay(delaySeconds: number): void {
  updateSettings({ delaySeconds });
  const needsAlarm = delaySeconds > EjectCall.getCapabilities().maxCallDelaySeconds;
  // Someone who refused is not sent to the Settings app again. The help page still offers it.
  if (needsAlarm && EjectCall.getPermission('alarm') === 'undetermined') {
    const shorten = () => updateSettings({ delaySeconds: Math.min(delaySeconds, maxDelay()) });
    void EjectCall.requestPermission('alarm').then(shorten, shorten);
  }
}
