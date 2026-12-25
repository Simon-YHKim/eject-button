import { useSyncExternalStore } from 'react';

import { EjectCall, type CallState } from '../../modules/eject-call';

let current: CallState | null = null;

function read(): CallState {
  current ??= EjectCall.getState();
  return current;
}

function subscribe(listener: () => void): () => void {
  // The call may have changed while nothing was mounted.
  current = EjectCall.getState();
  const subscription = EjectCall.addListener('onStateChange', (state) => {
    current = state;
    listener();
  });
  return () => subscription.remove();
}

/** What the native call engine is doing right now. */
export function useCallState(): CallState {
  return useSyncExternalStore(subscribe, read);
}
