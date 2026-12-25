import { useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const clamp = (min: number, value: number, max: number) => Math.min(max, Math.max(min, value));

export type Layout = {
  /** Button on the left, choices on the right. */
  twoPane: boolean;
  /** Diameter of the main button. */
  buttonSize: number;
  /** Widest a single column of content may get. */
  maxContentWidth: number;
  /** Text is so large that rows of short items should wrap or stack. */
  largeText: boolean;
};

export function computeLayout(width: number, height: number, fontScale: number): Layout {
  const twoPane = height < 480 || width >= 840;
  const paneWidth = twoPane ? width / 2 : width;
  return {
    twoPane,
    buttonSize: clamp(132, Math.min(paneWidth * 0.56, height * (twoPane ? 0.5 : 0.32)), 260),
    maxContentWidth: 560,
    largeText: fontScale >= 1.3,
  };
}

type HomeParts = {
  /** What the button, the choices and the banner share. */
  height: number;
  button: number;
  choices: number;
  /** The tallest that may come. It counts from the start, so nothing moves when one loads. */
  banner: number;
  twoPane: boolean;
};

export function buttonPaneHeight({ height, button, choices, banner, twoPane }: HomeParts): number {
  const free = height - banner;
  return twoPane ? free : button + Math.max(0, free - button - choices) / 2;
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
