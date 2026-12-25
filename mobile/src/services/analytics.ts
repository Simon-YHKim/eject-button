import { EjectCall } from '../../modules/eject-call';

type Params = Record<string, string | number | boolean>;

/** Never pass names or phone numbers. */
export function track(event: string, params: Params = {}): void {
  EjectCall.logEvent(event, params);
}

export async function initAnalytics(): Promise<void> {}
