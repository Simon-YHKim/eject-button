import type { EndReason, HistoryEntry } from '../../modules/eject-call';
import { formatDelay } from '../home/time';
import type { TextKey, Translate } from '../i18n';

export type HistoryDay = {
  /** Null for entries of the old app, which saved no year. */
  title: string | null;
  rows: { id: string; name: string; result?: string; time: string }[];
};

const RESULTS: Record<EndReason, TextKey> = {
  hungUp: 'reasonAnswered',
  declined: 'reasonDeclined',
  missed: 'reasonMissed',
  realCall: 'reasonRealCall',
  cancelled: 'reasonCancelled',
  failed: 'reasonFailed',
};

/** Expects the newest entry first, as native code returns them. */
export function groupByDay(entries: HistoryEntry[], language: string, t: Translate): HistoryDay[] {
  const dayFormat = new Intl.DateTimeFormat(language, {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  const timeFormat = new Intl.DateTimeFormat(language, { hour: 'numeric', minute: '2-digit' });

  const days: HistoryDay[] = [];
  for (const { id, callerName, at, legacyDate, reason, durationSeconds } of entries) {
    const title = at === null ? null : dayFormat.format(at);
    if (days.at(-1)?.title !== title) days.push({ title, rows: [] });
    days[days.length - 1].rows.push({
      id,
      name: callerName,
      // The old app did not save how a call ended.
      result:
        at === null ? undefined : t(RESULTS[reason], { time: formatDelay(durationSeconds, t) }),
      time: at === null ? (legacyDate ?? '') : timeFormat.format(at),
    });
  }
  return days;
}
