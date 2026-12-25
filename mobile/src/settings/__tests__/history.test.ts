import type { HistoryEntry } from '../../../modules/eject-call';
import { translate, type Translate } from '../../i18n';
import { groupByDay } from '../history';

const t: Translate = (key, values) => translate('en', key, values);

const entry = (patch: Partial<HistoryEntry>): HistoryEntry => ({
  id: String(patch.at ?? patch.legacyDate),
  callerName: 'Mom',
  trigger: 'button',
  reason: 'declined',
  at: null,
  legacyDate: null,
  durationSeconds: 0,
  ...patch,
});

const at = (day: number, hour: number) => new Date(2026, 11, day, hour, 5).getTime();

test('groups calls by day, newest first', () => {
  const days = groupByDay(
    [entry({ at: at(25, 21) }), entry({ at: at(25, 9) }), entry({ at: at(24, 23) })],
    'en',
    t,
  );
  expect(days.map(({ title, rows }) => [title, rows.length])).toEqual([
    ['Friday, December 25, 2026', 2],
    ['Thursday, December 24, 2026', 1],
  ]);
  expect(days[0].rows[0].time).toMatch(/^9:05\sPM$/);
});

test('writes dates in the language of the app', () => {
  expect(groupByDay([entry({ at: at(25, 9) })], 'ko', t)[0].title).toBe('2026년 12월 25일 금요일');
});

test('says how the call ended', () => {
  const result = (patch: Partial<HistoryEntry>) =>
    groupByDay([entry({ at: at(25, 9), ...patch })], 'en', t)[0].rows[0].result;
  expect(result({ reason: 'hungUp', durationSeconds: 42 })).toBe('Answered, 42 sec');
  expect(result({ reason: 'hungUp', durationSeconds: 125 })).toBe('Answered, 2 min 5 sec');
  expect(result({ reason: 'missed' })).toBe('Missed');
  expect(result({ reason: 'realCall' })).toBe('Ended by a real call');
});

test('keeps entries of the old app in one group with their own date and no result', () => {
  const days = groupByDay(
    [
      entry({ at: at(25, 9) }),
      entry({ legacyDate: '03/02 18:40' }),
      entry({ legacyDate: '02/27 12:00' }),
    ],
    'en',
    t,
  );
  expect(days).toHaveLength(2);
  expect(days[1]).toEqual({
    title: null,
    rows: [
      { id: '03/02 18:40', name: 'Mom', result: undefined, time: '03/02 18:40' },
      { id: '02/27 12:00', name: 'Mom', result: undefined, time: '02/27 12:00' },
    ],
  });
});
