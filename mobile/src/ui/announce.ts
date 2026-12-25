import { AccessibilityInfo, Platform } from 'react-native';

/** For text that appears by itself. Android reads a live region, which iOS does not have. */
export function announceOnIos(text: string): void {
  if (Platform.OS !== 'ios') return;
  // Without a queue, VoiceOver drops it when the focus moves at the same moment.
  AccessibilityInfo.announceForAccessibilityWithOptions(text, { queue: true });
}
