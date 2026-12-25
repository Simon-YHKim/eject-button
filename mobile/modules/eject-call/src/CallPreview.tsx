import { requireNativeView } from 'expo';
import { StyleSheet, type ViewProps } from 'react-native';

import type { CallPreviewProps, CallStyle } from './types';

type NativeProps = Omit<CallPreviewProps, 'style'> & { callStyle: CallStyle } & ViewProps;

const NativePreview = requireNativeView<NativeProps>('EjectCall');

/** The same native call screen a real call shows, for the style picker. Fills its parent. */
export default function CallPreview({ style, ...rest }: CallPreviewProps) {
  return <NativePreview {...rest} callStyle={style} style={StyleSheet.absoluteFill} />;
}
