import type { CallStyle } from '../../modules/eject-call';
import type { TextKey } from '../i18n';

export const STYLE_NAMES: Record<CallStyle, TextKey> = {
  auto: 'styleAuto',
  system: 'styleSystem',
  oneui: 'styleOneui',
  pixel: 'stylePixel',
  pixelTap: 'stylePixelTap',
};
