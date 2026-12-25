import { getLocales } from 'expo-localization';

import { getSettings, useSettings } from '../state/settings';
import en from './en.json';
import es from './es.json';
import hi from './hi.json';
import ja from './ja.json';
import ko from './ko.json';
import zhCN from './zh-CN.json';
import zhTW from './zh-TW.json';

type Table = typeof en;
/** Every plain text. The `call` group is drawn by native code: see `callStrings`. */
export type TextKey = Exclude<keyof Table, 'call'>;
type Values = Record<string, string | number>;

const tables = { en, ko, 'zh-CN': zhCN, 'zh-TW': zhTW, ja, es, hi } satisfies Record<string, Table>;
export type Language = keyof typeof tables;

/** Each language in its own words, for the language picker. */
export const LANGUAGES: { code: Language; name: string }[] = [
  { code: 'en', name: 'English' },
  { code: 'ko', name: '한국어' },
  { code: 'zh-CN', name: '简体中文' },
  { code: 'zh-TW', name: '繁體中文' },
  { code: 'ja', name: '日本語' },
  { code: 'es', name: 'Español' },
  { code: 'hi', name: 'हिन्दी' },
];

type Locale = {
  languageCode: string | null;
  languageScriptCode?: string | null;
  regionCode?: string | null;
};

export function matchLanguage(locale: Locale | undefined): Language {
  const code = locale?.languageCode ?? 'en';
  if (code === 'zh') {
    const traditional =
      locale?.languageScriptCode === 'Hant' ||
      (!locale?.languageScriptCode && ['TW', 'HK', 'MO'].includes(locale?.regionCode ?? ''));
    return traditional ? 'zh-TW' : 'zh-CN';
  }
  return code in tables ? (code as Language) : 'en';
}

function resolve(saved: string | null): Language {
  return saved && saved in tables ? (saved as Language) : matchLanguage(getLocales()[0]);
}

export function getLanguage(): Language {
  return resolve(getSettings().language);
}

export function translate(language: Language, key: TextKey, values: Values = {}): string {
  return tables[language][key].replace(/\{(\w+)\}/g, (match, name) =>
    name in values ? String(values[name]) : match,
  );
}

export function callStrings(language: Language): Table['call'] {
  return tables[language].call;
}

export type Translate = (key: TextKey, values?: Values) => string;

export function useT(): Translate {
  const language = resolve(useSettings().language);
  return (key, values) => translate(language, key, values);
}
