import { useCallback, useSyncExternalStore } from 'react';

import type { Translate } from '../i18n';

/**
 * Whole seconds since `epoch`, negative before it. Renders again at every full
 * second. Counted from the clock, so it is right again after a pause in the background.
 */
export function useSecondsSince(epoch: number | null): number {
  const subscribe = useCallback(
    (onChange: () => void) => {
      if (epoch === null) return () => {};
      let timer: ReturnType<typeof setTimeout>;
      const waitForNextSecond = () => {
        const intoSecond = (((Date.now() - epoch) % 1000) + 1000) % 1000;
        timer = setTimeout(() => {
          onChange();
          waitForNextSecond();
        }, 1000 - intoSecond);
      };
      waitForNextSecond();
      return () => clearTimeout(timer);
    },
    [epoch],
  );
  return useSyncExternalStore(subscribe, () =>
    epoch === null ? 0 : Math.floor((Date.now() - epoch) / 1000),
  );
}

/** Seconds until `epoch`, rounded up. */
export function useSecondsUntil(epoch: number | null): number {
  return Math.max(0, -useSecondsSince(epoch));
}

/** "10 sec", "2 min", "2 min 30 sec" */
export function formatDelay(seconds: number, t: Translate): string {
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return [
    minutes > 0 && t('minutes', { n: minutes }),
    (rest > 0 || minutes === 0) && t('seconds', { n: rest }),
  ]
    .filter(Boolean)
    .join(' ');
}

/** "2:05", "1:02:05" */
export function formatClock(seconds: number): string {
  const twoDigits = (value: number) => String(value).padStart(2, '0');
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const start = hours > 0 ? `${hours}:${twoDigits(minutes)}` : minutes;
  return `${start}:${twoDigits(seconds % 60)}`;
}
