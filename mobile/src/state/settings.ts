import { useSyncExternalStore } from 'react';

import { EjectCall, type Settings } from '../../modules/eject-call';

/** Native owns the data. This is a cached copy so React can read it while rendering. */
let current: Settings | null = null;
const listeners = new Set<() => void>();

export function getSettings(): Settings {
  current ??= EjectCall.getSettings();
  return current;
}

export function updateSettings(patch: Partial<Settings>): void {
  EjectCall.updateSettings(patch);
  current = EjectCall.getSettings();
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useSettings(): Settings {
  return useSyncExternalStore(subscribe, getSettings);
}

export function seesAds({ isPremium, adsRemoved }: Settings): boolean {
  return !isPremium && !adsRemoved;
}
