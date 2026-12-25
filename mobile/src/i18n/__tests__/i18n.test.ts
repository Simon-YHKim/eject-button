import en from '../en.json';
import { LANGUAGES, callStrings, matchLanguage, translate, type TextKey } from '..';

const placeholders = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort();

describe.each(LANGUAGES)('$code', ({ code }) => {
  const keys = (Object.keys(en) as (keyof typeof en)[]).filter((k): k is TextKey => k !== 'call');

  test('has every text with the same placeholders', () => {
    for (const key of keys) {
      const text = translate(code, key);
      expect(typeof text).toBe('string');
      expect({ key, found: placeholders(text) }).toEqual({ key, found: placeholders(en[key]) });
      if (key !== 'phonePrefix') expect(text).not.toBe('');
    }
  });

  test('has every call screen text', () => {
    expect(Object.keys(callStrings(code)).sort()).toEqual(Object.keys(en.call).sort());
    expect(Object.values(callStrings(code)).every(Boolean)).toBe(true);
  });
});

test('picks the language from the device locale', () => {
  const match = (languageCode: string, languageScriptCode?: string, regionCode?: string) =>
    matchLanguage({ languageCode, languageScriptCode, regionCode });
  expect(match('ko')).toBe('ko');
  expect(match('zh', 'Hant', 'SG')).toBe('zh-TW');
  expect(match('zh', undefined, 'HK')).toBe('zh-TW');
  expect(match('zh', 'Hans', 'TW')).toBe('zh-CN');
  expect(match('fr')).toBe('en');
  expect(matchLanguage(undefined)).toBe('en');
});

test('fills placeholders', () => {
  expect(translate('en', 'sentenceDelay', { name: 'Mom', time: '10 sec' })).toBe(
    'Mom calls you in 10 sec',
  );
});
