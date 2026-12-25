import type { ReactNode } from 'react';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';

import type { Disguise } from '../../modules/eject-call';
import { PICTOGRAM } from '../ui/pictogram';

const WHITE = '#FFFFFF';

/** Background colours of the launcher icons in the app package. */
const BACKGROUND: Record<Disguise, string> = {
  none: '#B71720',
  calculator: '#279B52',
  memo: '#FEBD00',
  weather: '#0C6CFE',
  clock: '#7B2BF5',
};

const ART: Record<Disguise, ReactNode> = {
  none: (
    <G transform="translate(22.3 15) scale(0.5)">
      <Path d={PICTOGRAM.doorFrame} fill={WHITE} />
      <Path d={PICTOGRAM.doorLeaf} fill={WHITE} />
      <G fill={BACKGROUND.none}>
        <Path d={PICTOGRAM.head} />
        <Path d={PICTOGRAM.body} />
        <Path d={PICTOGRAM.signalInner} />
        <Path d={PICTOGRAM.signalOuter} />
      </G>
    </G>
  ),
  calculator: (
    <>
      <Rect x={22} y={16} width={36} height={48} rx={5} fill={WHITE} />
      <G fill={BACKGROUND.calculator}>
        <Rect x={26} y={20} width={28} height={11} rx={2} />
        <Rect x={26} y={35} width={12} height={11} rx={2} />
        <Rect x={42} y={35} width={12} height={11} rx={2} />
        <Rect x={26} y={49} width={12} height={11} rx={2} />
        <Rect x={42} y={49} width={12} height={11} rx={2} />
      </G>
    </>
  ),
  memo: (
    <>
      <Path
        d="M25 18H55A4 4 0 0 1 59 22V50H49A2 2 0 0 0 47 52V62H25A4 4 0 0 1 21 58V22A4 4 0 0 1 25 18Z"
        fill={WHITE}
      />
      <Path
        d="M28 29H52M28 38H52M28 47H42"
        stroke={BACKGROUND.memo}
        strokeWidth={3}
        strokeLinecap="round"
      />
    </>
  ),
  weather: (
    <G transform="translate(-4 4)">
      <Circle cx={47} cy={32} r={10} fill={WHITE} />
      <Path
        d="M47 13V17M60.5 18.5L57.5 21.5M66 32H62M33.5 18.5L36.5 21.5"
        stroke={WHITE}
        strokeWidth={3}
        strokeLinecap="round"
      />
      <Path
        d="M27 59A10 10 0 0 1 25.5 39.1A12 12 0 0 1 48.5 41.3A9 9 0 0 1 48 59Z"
        fill={WHITE}
        stroke={BACKGROUND.weather}
        strokeWidth={3}
      />
    </G>
  ),
  clock: (
    <>
      <Circle cx={40} cy={40} r={22} fill="none" stroke={WHITE} strokeWidth={4} />
      <Path d="M40 40L30 30M40 40L48 32" stroke={WHITE} strokeWidth={4} strokeLinecap="round" />
    </>
  ),
};

/** What the home screen will show, as a small app icon. */
export function DisguiseIcon({ disguise }: { disguise: Disguise }) {
  return (
    <Svg width={40} height={40} viewBox="0 0 80 80">
      <Rect width={80} height={80} rx={20} fill={BACKGROUND[disguise]} />
      {ART[disguise]}
    </Svg>
  );
}
