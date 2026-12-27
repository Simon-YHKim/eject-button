import { requireNativeView } from 'expo';
import { Platform, StyleSheet, type ViewProps } from 'react-native';

import type { CallPreviewProps, CallStyle } from './types';

type NativeProps = Omit<CallPreviewProps, 'style'> & { callStyle: CallStyle } & ViewProps;

const NativePreview =
  Platform.OS === 'android' ? requireNativeView<NativeProps>('EjectCall') : null;

/**
 * Android: the same native call screen a real call shows, for the style picker. Fills its parent.
 * On iOS the app draws its call in React.
 */
export default function CallPreview({ style, ...rest }: CallPreviewProps) {
  return (
    NativePreview && <NativePreview {...rest} callStyle={style} style={StyleSheet.absoluteFill} />
  );
}
