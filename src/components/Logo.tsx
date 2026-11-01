import React from 'react';
import Svg, { Path, Rect } from 'react-native-svg';

type Props = { size?: number };

export function Logo({ size = 32 }: Props) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" accessibilityLabel="String">
      <Rect width={64} height={64} rx={20} fill="#18181B" />
      <Path d="M44 20c-3-4-7-6-13-6-7 0-12 4-12 10 0 13 25 5 25 17 0 6-5 10-13 10-6 0-11-2-14-7" fill="none" stroke="#FFFFFF" strokeWidth={5} strokeLinecap="round" />
    </Svg>
  );
}

export const HarborLogo = Logo;
