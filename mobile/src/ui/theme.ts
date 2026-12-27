import { useColorScheme } from 'react-native';

import { useSettings } from '../state/settings';

const accent = '#BA1A20';

const light = {
  bg: '#F4F5F7',
  card: '#FFFFFF',
  fill: '#E6E7EB',
  line: '#D5D7DC',
  text: '#1A1C1E',
  muted: '#55575B',
  accent,
  selected: accent,
  accentText: accent,
  onAccent: '#FFFFFF',
  /** Covers the screen for a moment before the phone rings. */
  cover: '#0B0C0E',
};

const dark: Colors = {
  bg: '#121416',
  card: '#1E2022',
  fill: '#2A2C2F',
  line: '#3A3C40',
  text: '#E8E8EB',
  muted: '#B4B5BA',
  accent,
  selected: '#DB343A',
  accentText: '#FF7A7C',
  onAccent: '#FFFFFF',
  cover: '#0B0C0E',
};

export type Colors = typeof light;

export const space = { xs: 4, s: 8, m: 12, l: 16, xl: 24, xxl: 32 } as const;

export const radius = { card: 20, sheet: 28, full: 999 } as const;

export const type = {
  title: { fontSize: 28, lineHeight: 34, fontWeight: '700' },
  sentence: { fontSize: 20, lineHeight: 28, fontWeight: '700' },
  body: { fontSize: 16, lineHeight: 24, fontWeight: '500' },
  label: { fontSize: 14, lineHeight: 20, fontWeight: '600' },
  note: { fontSize: 13, lineHeight: 18, fontWeight: '400' },
} as const;

export const TOUCH = 48;

export function useIsDark(): boolean {
  const theme = useSettings().theme;
  const device = useColorScheme();
  return theme === 'dark' || (theme === 'system' && device === 'dark');
}

export function useColors(): Colors {
  return useIsDark() ? dark : light;
}
