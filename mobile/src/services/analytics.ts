import { EjectCall } from '../../modules/eject-call';
import { consent } from './consent';

type Params = Record<string, string | number | boolean>;

/** Events from before the consent answer. They are sent or dropped once it is known. */
const early: [event: string, params: Params][] = [];

/** Never pass names or phone numbers. */
export function track(event: string, params: Params = {}): void {
  const answer = consent.get();
  if (!answer) {
    early.push([event, params]);
  } else if (answer.analytics) {
    try {
      EjectCall.logEvent(event, params);
    } catch (error) {
      // Callers start calls right after tracking, so this must not stop them.
      console.warn('Event was not logged', error);
    }
  }
}

/**
 * Call when the consent answer is known. Microsoft Clarity, which the old app used, is left out:
 * it records the screen, and its React Native SDK cannot hide the names of contacts there.
 */
export async function initAnalytics(): Promise<void> {
  early.splice(0).forEach(([event, params]) => track(event, params));
}
