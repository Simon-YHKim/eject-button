import { requireNativeView } from 'expo';
import type { ViewProps } from 'react-native';

import type { CallPreviewProps } from './types';

/** The same native call screen a real call shows, for the style picker. Not interactive. */
const CallPreview = requireNativeView<CallPreviewProps & ViewProps>('EjectCall');

export default CallPreview;
