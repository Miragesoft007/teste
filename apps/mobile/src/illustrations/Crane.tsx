import React from 'react';
import Svg, { Circle, Ellipse, G, Path } from 'react-native-svg';
import { palette } from '../theme';

export type CraneMood = 'neutral' | 'happy' | 'thinking';

/**
 * Mài, la grue — mascotte de l'application.
 *
 * La grue plutôt qu'un animal comique : en Chine elle signifie la longévité et
 * la réussite, et sa ligne élancée reste crédible à côté d'un lexique de
 * négociation. Elle guide, elle ne fait pas le clown.
 *
 * Tout tient dans la silhouette : cou en S, corps fuselé, pattes hautes. Un
 * corps trop rond et un cou trop court donnent une oie — c'est la limite à ne
 * pas franchir en simplifiant.
 */
export function Crane({
  size = 96,
  mood = 'neutral',
}: {
  size?: number;
  mood?: CraneMood;
}) {
  // Tête haute quand elle félicite, légèrement inclinée quand elle explique.
  const tilt = mood === 'happy' ? -6 : mood === 'thinking' ? 8 : 0;

  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      {/* Pattes — hautes et fines, elles font la moitié de la silhouette */}
      <Path
        d="M44 70 L42 82 L38 94 M56 70 L57 82 L61 94"
        stroke={palette.ink}
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      <Path
        d="M33 94 L43 94 M56 94 L66 94"
        stroke={palette.ink}
        strokeWidth="2.6"
        strokeLinecap="round"
      />

      {/* Corps fuselé, incliné vers l'arrière */}
      <Ellipse cx="48" cy="60" rx="25" ry="13" fill={palette.white} transform="rotate(-8 48 60)" />
      {/* Aile repliée */}
      <Path
        d="M36 54 Q 52 50 64 58 Q 50 64 36 60 Z"
        fill={palette.paperWarm}
      />

      {/* Plumes de queue noires, en panache vers l'arrière */}
      <Path d="M25 56 Q 10 52 4 44 Q 12 60 22 66 Z" fill={palette.ink} />
      <Path d="M26 60 Q 14 60 8 56 Q 16 66 24 67 Z" fill={palette.inkSoft} />

      <G transform={`rotate(${tilt} 62 46)`}>
        {/* Cou en S — la signature de l'oiseau */}
        <Path
          d="M62 54 Q 56 40 64 30 Q 70 24 69 18"
          stroke={palette.white}
          strokeWidth="8"
          strokeLinecap="round"
          fill="none"
        />

        {/* Tête */}
        <Ellipse cx="70" cy="16" rx="8" ry="7" fill={palette.white} />
        {/* Calotte rouge : le signe distinctif de la grue de Mandchourie */}
        <Path d="M63 12 Q 70 5 77 12 Q 70 10 63 12 Z" fill={palette.cinnabar} />
        <Circle cx="73" cy={mood === 'happy' ? 15 : 16} r="1.6" fill={palette.ink} />
        {/* Bec long et effilé */}
        <Path d="M77 15 L96 18 L77 20 Z" fill={palette.gold} />
      </G>

      {mood === 'thinking' && (
        <G opacity={0.65}>
          <Circle cx="22" cy="26" r="3" fill={palette.inkMuted} />
          <Circle cx="13" cy="17" r="4.5" fill={palette.inkMuted} />
        </G>
      )}
    </Svg>
  );
}
