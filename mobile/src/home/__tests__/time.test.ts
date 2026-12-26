import type { CallState } from '../../../modules/eject-call';
import { translate, type Translate } from '../../i18n';
import { sentence } from '../LiveSentence';
import { formatClock, formatDelay } from '../time';

const t: Translate = (key, values) => translate('en', key, values);
const ko: Translate = (key, values) => translate('ko', key, values);
const state = (phase: CallState['phase'], trigger: CallState['trigger'] = null): CallState => ({
  phase,
  trigger,
  firesAt: null,
  answeredAt: null,
});

test('delays are written exactly', () => {
  expect(formatDelay(10, t)).toBe('10 sec');
  expect(formatDelay(60, t)).toBe('1 min');
  expect(formatDelay(150, t)).toBe('2 min 30 sec');
  expect(formatDelay(150, ko)).toBe('2분 30초');
  expect(formatDelay(0, t)).toBe('0 sec');
});

test('the clock counts hours like the clock of a phone call', () => {
  expect([0, 65, 3599, 3725, 9999].map(formatClock)).toEqual([
    '0:00',
    '1:05',
    '59:59',
    '1:02:05',
    '2:46:39',
  ]);
});

test('one sentence for each state', () => {
  const say = (call: CallState, seconds: number) => sentence(call, 'Mom', seconds, t);
  expect(say(state('idle'), 0)).toBe('Mom calls you right now');
  expect(say(state('idle'), 10)).toBe('Mom calls you in 10 sec');
  expect(say(state('armed', 'shake'), 0)).toBe('Shake the phone and Mom calls');
  expect(say(state('armed', 'shake'), 10)).toBe('Shake the phone and Mom calls 10 sec later');
  expect(say(state('armed', 'volume'), 0)).toBe('Press your volume pattern and Mom calls');
  expect(say(state('countdown', 'button'), 7)).toBe('Mom calls you in 7 sec');
  expect(say(state('ringing', 'button'), 0)).toBe('Mom is calling');
  expect(say(state('inCall', 'button'), 0)).toBe('Mom is calling');
});
