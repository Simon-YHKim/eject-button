import { EjectCall } from '../../modules/eject-call';
import { getSettings, updateSettings } from '../state/settings';

export const QUICK_DELAYS = [0, 10, 60];

const LONGEST_DELAY = 9999;

/** Android keeps the phone awake for delays up to this long. iOS allows less than that. */
export const longestWithoutAlarm = () =>
  Math.min(120, EjectCall.getCapabilities().maxCallDelaySeconds);

/** What can wake the user after a longer wait, the better one first. iOS has alarms from 26.1. */
const WAKERS = ['alarm', 'notifications'] as const;

/** The best of them that the user has not refused. */
const waker = () =>
  WAKERS.find((permission) => {
    const status = EjectCall.getPermission(permission);
    return status === 'granted' || status === 'undetermined';
  });

/** The app can only wait longer than the system lets it if something can wake the user. */
export const maxDelay = () =>
  waker() ? LONGEST_DELAY : EjectCall.getCapabilities().maxCallDelaySeconds;

/** Shortens the saved delay if the user has turned off what would wake them after a longer one. */
export function checkDelay(): void {
  const { maxCallDelaySeconds } = EjectCall.getCapabilities();
  if (getSettings().delaySeconds <= maxCallDelaySeconds) return;
  if (!WAKERS.some((permission) => EjectCall.getPermission(permission) === 'granted')) {
    updateSettings({ delaySeconds: maxCallDelaySeconds });
  }
}

export function chooseDelay(delaySeconds: number): void {
  updateSettings({ delaySeconds });
  if (delaySeconds <= EjectCall.getCapabilities().maxCallDelaySeconds) return;
  // Someone who refused is not sent to the Settings app again. The help page still offers it.
  const permission = waker();
  if (permission && EjectCall.getPermission(permission) === 'undetermined') {
    // The app is active again as soon as the prompt closes. If the answer is not known by then, the
    // check at that moment has already shortened the delay.
    const settle = () => {
      updateSettings({ delaySeconds });
      checkDelay();
    };
    void EjectCall.requestPermission(permission).then(settle, settle);
  }
}
