import * as SplashScreen from 'expo-splash-screen';
import { makeMutable, ReduceMotion, withDelay, withTiming } from 'react-native-reanimated';

import { duration, ease } from './motion';

/** Diameter of the button on the splash screen: `imageWidth` in app.json. */
export const SPLASH_BUTTON = 180;

/** 1 = the app looks like the splash screen, 0 = like itself. */
export const splashProgress = makeMutable(1);

// No fade: nobody can tell when it starts, so the button would be there twice for a moment.
SplashScreen.setOptions({ duration: 0 });
void SplashScreen.preventAutoHideAsync();

/** Android can open a new window, splash screen included, while our code still runs from before. */
export const returnToSplash = () => splashProgress.set(1);

/** The phone needs a moment to take the splash screen away, then the button moves to its place. */
export function leaveSplash() {
  SplashScreen.hide();
  splashProgress.set(
    withDelay(
      duration.release,
      withTiming(0, { duration: duration.cover, easing: ease }),
      ReduceMotion.System,
    ),
  );
}
