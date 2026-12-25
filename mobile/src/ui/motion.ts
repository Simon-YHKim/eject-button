import { Easing } from 'react-native-reanimated';

/** One easing for the whole app. No springs, no bounce. */
export const ease = Easing.bezier(0.2, 0, 0, 1);

/** Milliseconds. See the motion table in DESIGN.md. */
export const duration = {
  press: 100,
  select: 140,
  swapText: 160,
  release: 180,
  swapPanel: 200,
  cover: 240,
  intro: 700,
} as const;
