import { useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/** Smaller, and it would no longer be the main thing on the screen. */
const MIN_BUTTON = 132;

const clamp = (min: number, value: number, max: number) => Math.min(max, Math.max(min, value));

export type Layout = {
  /** Button on the left, choices on the right. */
  twoPane: boolean;
  /** Side length of the main button. */
  buttonSize: number;
  /** Widest a single column of content may get. */
  maxContentWidth: number;
  /** Text is so large that rows of short items should wrap or stack. */
  largeText: boolean;
};

export function computeLayout(width: number, height: number, fontScale: number): Layout {
  const twoPane = height < 480 || (width >= 840 && width > height);
  const paneWidth = twoPane ? width / 2 : width;
  return {
    twoPane,
    buttonSize: clamp(MIN_BUTTON, Math.min(paneWidth * 0.56, height * (twoPane ? 0.5 : 0.32)), 260),
    maxContentWidth: 560,
    largeText: fontScale >= 1.3,
  };
}

/**
 * One of two equal panes in a row. Not `flex: 1`: when a style turns that on later, as on a rotation,
 * Yoga keeps the old height of the view as its share of the width.
 */
export const pane = { flexGrow: 1, width: 0 } as const;

type HomeParts = {
  /** What the button, the choices and the banner share. */
  height: number;
  /** Side length of the button when there is room. */
  size: number;
  /** What the button needs around itself. */
  around: number;
  choices: number;
  /** The tallest that may come. It counts from the start, so nothing moves when one loads. */
  banner: number;
  twoPane: boolean;
};

/** On a short screen the button gets smaller before the choices have to scroll. */
export function placeButton({ height, size, around, choices, banner, twoPane }: HomeParts) {
  const free = height - banner;
  if (twoPane) return { size, paneHeight: free };
  const fitting = clamp(MIN_BUTTON, free - choices - around, size);
  const button = fitting + around;
  return { size: fitting, paneHeight: button + Math.max(0, free - button - choices) / 2 };
}

export function useLayout(): Layout {
  const { width, height, fontScale } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  return computeLayout(
    width - insets.left - insets.right,
    height - insets.top - insets.bottom,
    fontScale,
  );
}
