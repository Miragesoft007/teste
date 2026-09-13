import React from 'react';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  LinearGradient,
  Path,
  Rect,
  Stop,
} from 'react-native-svg';
import type { SceneKey } from '@maijia/content';
import { palette } from '../theme';

/**
 * Scènes d'unité.
 *
 * Chaque unité s'ouvre sur une situation professionnelle dessinée, pas sur une
 * icône. Le dessin vectoriel plutôt que l'image bitmap : il reste net sur
 * n'importe quel écran, il pèse quelques kilo-octets, et la couleur d'accent de
 * l'unité le traverse sans retouche.
 *
 * Toutes les scènes partagent le même cadre 320×190 et la même grammaire :
 * un aplat dégradé, un disque en retrait qui rappelle le sceau, des figures
 * géométriques sans visage — on s'y projette mieux que dans un personnage
 * caractérisé.
 */

const W = 320;
const H = 190;

interface SceneProps {
  scene: SceneKey;
  width?: number;
}

const SKIN = '#E8C4A8';
const SKIN_ALT = '#C99268';
const SUIT = '#1B2735';
const SUIT_ALT = '#3C5068';

/**
 * Fond commun : dégradé + disque du sceau.
 *
 * `id` doit être unique par scène. Les identifiants SVG sont globaux au
 * document : deux scènes affichées côte à côte avec le même `id` de dégradé
 * prennent toutes deux la première définition — et toutes les unités finissent
 * de la même couleur.
 */
function Backdrop({
  id,
  from,
  to,
  discOpacity = 0.14,
}: {
  id: string;
  from: string;
  to: string;
  discOpacity?: number;
}) {
  const gradientId = `maijia-bg-${id}`;
  return (
    <>
      <Defs>
        <LinearGradient id={gradientId} x1="0" y1="0" x2="0.6" y2="1">
          <Stop offset="0" stopColor={from} />
          <Stop offset="1" stopColor={to} />
        </LinearGradient>
      </Defs>
      <Rect width={W} height={H} rx="20" fill={`url(#${gradientId})`} />
      <Circle cx="258" cy="46" r="52" fill={palette.white} opacity={discOpacity} />
    </>
  );
}

/** Buste stylisé, vu de face. */
function Bust({ x, suit, skin }: { x: number; suit: string; skin: string }) {
  return (
    <G>
      <Path
        d={`M${x - 25} ${H} L${x - 25} 105 Q${x - 25} 87 ${x} 84 Q${x + 25} 87 ${x + 25} 105 L${x + 25} ${H} Z`}
        fill={suit}
      />
      {/* Chemise et revers */}
      <Path d={`M${x} 84 L${x - 9} 108 L${x} 126 L${x + 9} 108 Z`} fill={palette.paper} />
      <Path d={`M${x} 84 L${x - 9} 108 L${x - 3} 106 Z`} fill={suit} opacity={0.55} />
      <Path d={`M${x} 84 L${x + 9} 108 L${x + 3} 106 Z`} fill={suit} opacity={0.55} />
      <Circle cx={x} cy="62" r="17" fill={skin} />
      <Path
        d={`M${x - 17} 58 Q${x} 40 ${x + 17} 58 Q${x} 48 ${x - 17} 58 Z`}
        fill={palette.ink}
      />
    </G>
  );
}

function Handshake() {
  return (
    <G>
      <Backdrop id="handshake" from={palette.cinnabar} to="#9E3524" />
      <Circle cx="160" cy="132" r="34" fill={palette.white} opacity={0.12} />
      <Bust x={95} suit={SUIT} skin={SKIN} />
      <Bust x={225} suit={SUIT_ALT} skin={SKIN_ALT} />
      {/* Bras tendus */}
      <Path
        d="M117 108 L152 131"
        stroke={SUIT}
        strokeWidth="14"
        strokeLinecap="round"
      />
      <Path
        d="M203 108 L168 131"
        stroke={SUIT_ALT}
        strokeWidth="14"
        strokeLinecap="round"
      />
      {/* Poignée de main */}
      <Circle cx="152" cy="132" r="11" fill={SKIN} />
      <Circle cx="168" cy="132" r="11" fill={SKIN_ALT} />
      <Rect x="150" y="124" width="20" height="16" rx="7" fill={SKIN} opacity={0.9} />
      {/* Carte de visite qui passe */}
      <Rect
        x="140"
        y="158"
        width="40"
        height="24"
        rx="3"
        fill={palette.paper}
        transform="rotate(-8 160 170)"
      />
      <Rect x="146" y="164" width="20" height="2.5" rx="1" fill={palette.inkMuted} transform="rotate(-8 160 170)" />
      <Rect x="146" y="170" width="28" height="2.5" rx="1" fill={palette.paperEdge} transform="rotate(-8 160 170)" />
    </G>
  );
}

function Office() {
  const skyline = [
    { x: 44, h: 34 },
    { x: 64, h: 52 },
    { x: 86, h: 26 },
    { x: 104, h: 44 },
    { x: 126, h: 60 },
    { x: 148, h: 30 },
  ];
  return (
    <G>
      <Backdrop id="office" from={palette.slate} to="#1D4C80" />
      {/* Fenêtre */}
      <Rect x="34" y="24" width="140" height="92" rx="6" fill="#BFD9EF" />
      {skyline.map((b) => (
        <Rect
          key={b.x}
          x={b.x}
          y={116 - b.h}
          width="16"
          height={b.h}
          fill="#6E96BC"
          rx="1"
        />
      ))}
      <Rect x="34" y="24" width="140" height="92" rx="6" fill="none" stroke={palette.paper} strokeWidth="5" />
      <Path d="M104 24 L104 116" stroke={palette.paper} strokeWidth="4" />

      {/* Écran */}
      <Rect x="196" y="56" width="98" height="64" rx="7" fill={SUIT} />
      <Rect x="203" y="63" width="84" height="50" rx="3" fill="#DCE9F4" />
      <Path
        d="M210 104 L228 88 L244 96 L262 72 L280 80"
        stroke={palette.jade}
        strokeWidth="3.5"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Rect x="235" y="120" width="20" height="10" fill={SUIT} />
      <Rect x="220" y="130" width="50" height="6" rx="3" fill={SUIT} />

      {/* Bureau */}
      <Rect x="0" y="140" width={W} height="50" fill="#8A5A3B" />
      <Rect x="0" y="140" width={W} height="8" fill="#A4714F" />

      {/* Plante */}
      <Path d="M56 140 L64 118 L72 140 Z" fill="#7E5233" />
      <Path d="M64 122 Q 48 108 52 92 Q 66 100 64 122 Z" fill={palette.jade} />
      <Path d="M64 122 Q 82 110 80 94 Q 64 104 64 122 Z" fill="#2BA88A" />

      {/* Tasse */}
      <Rect x="128" y="124" width="20" height="16" rx="3" fill={palette.paper} />
      <Path d="M148 128 Q 156 132 148 136" stroke={palette.paper} strokeWidth="3" fill="none" />
    </G>
  );
}

function Boardroom() {
  const seats = [72, 112, 208, 248];
  return (
    <G>
      <Backdrop id="boardroom" from="#2AA183" to={palette.jade} />
      {/* Écran de présentation */}
      <Rect x="104" y="18" width="112" height="66" rx="5" fill={palette.paper} />
      {[0, 1, 2, 3].map((i) => (
        <Rect
          key={i}
          x={120 + i * 22}
          y={70 - (i % 2 === 0 ? 28 : 40)}
          width="14"
          height={i % 2 === 0 ? 28 : 40}
          rx="2"
          fill={i === 3 ? palette.cinnabar : '#9FC4BA'}
        />
      ))}
      <Rect x="112" y="70" width="96" height="3" rx="1.5" fill={palette.paperEdge} />

      {/* Table en perspective */}
      <Path d="M52 128 L268 128 L296 176 L24 176 Z" fill="#F0E4D0" />
      <Path d="M52 128 L268 128 L272 134 L48 134 Z" fill={palette.paperEdge} />

      {/* Sièges */}
      {seats.map((x, i) => (
        <G key={x}>
          <Circle cx={x} cy="104" r="13" fill={i % 2 === 0 ? SKIN : SKIN_ALT} />
          <Path
            d={`M${x - 20} 128 L${x - 20} 118 Q${x - 20} 108 ${x} 106 Q${x + 20} 108 ${x + 20} 118 L${x + 20} 128 Z`}
            fill={i % 2 === 0 ? SUIT : SUIT_ALT}
          />
        </G>
      ))}

      {/* Documents sur la table */}
      <Rect x="96" y="142" width="44" height="26" rx="2" fill={palette.white} transform="rotate(-5 118 155)" />
      <Rect x="178" y="144" width="44" height="26" rx="2" fill={palette.white} transform="rotate(6 200 157)" />
      <Circle cx="160" cy="152" r="9" fill={palette.gold} />
    </G>
  );
}

function Negotiation() {
  return (
    <G>
      <Backdrop id="negotiation" from="#E0A63A" to={palette.gold} />
      {/* Deux négociateurs de profil */}
      <G>
        <Circle cx="62" cy="66" r="18" fill={SKIN} />
        <Path d="M44 62 Q 62 42 80 62 Q 62 50 44 62 Z" fill={palette.ink} />
        <Path d="M30 140 L30 106 Q 30 88 62 86 Q 90 88 90 106 L90 140 Z" fill={SUIT} />
        <Path d="M62 86 L54 108 L62 122 L70 108 Z" fill={palette.paper} />
        {/* Bras posé sur la table */}
        <Path d="M86 112 L124 134" stroke={SUIT} strokeWidth="13" strokeLinecap="round" />
      </G>
      <G>
        <Circle cx="258" cy="66" r="18" fill={SKIN_ALT} />
        <Path d="M240 62 Q 258 42 276 62 Q 258 50 240 62 Z" fill="#3A2A1E" />
        <Path d="M230 140 L230 106 Q 230 88 258 86 Q 290 88 290 106 L290 140 Z" fill={SUIT_ALT} />
        <Path d="M258 86 L250 108 L258 122 L266 108 Z" fill={palette.paper} />
        {/* Main levée : la contre-proposition */}
        <Path d="M234 112 L198 120" stroke={SUIT_ALT} strokeWidth="13" strokeLinecap="round" />
        <Circle cx="194" cy="120" r="9" fill={SKIN_ALT} />
      </G>

      {/* Table */}
      <Rect x="0" y="140" width={W} height="50" fill="#6B4A2E" />
      <Rect x="0" y="140" width={W} height="7" fill="#8A6340" />

      {/* Le contrat au centre, tampon rouge */}
      <Rect x="126" y="126" width="68" height="34" rx="3" fill={palette.paper} />
      {[0, 1, 2].map((i) => (
        <Rect key={i} x="134" y={134 + i * 7} width={44 - i * 10} height="2.5" rx="1.2" fill={palette.paperEdge} />
      ))}
      <Circle cx="182" cy="150" r="7" fill={palette.cinnabar} opacity={0.85} />
    </G>
  );
}

function Banquet() {
  const dishes = [
    { x: 116, y: 128 },
    { x: 160, y: 120 },
    { x: 204, y: 128 },
    { x: 138, y: 146 },
    { x: 182, y: 146 },
  ];
  return (
    <G>
      <Backdrop id="banquet" from="#A8302A" to="#6E1D1A" discOpacity={0.1} />
      {/* Lanternes */}
      {[52, 268].map((x, i) => (
        <G key={x}>
          <Path d={`M${x} 0 L${x} 22`} stroke={palette.gold} strokeWidth="2" />
          <Ellipse cx={x} cy={38 + i * 8} rx="17" ry="21" fill={palette.cinnabarSoft} />
          <Ellipse cx={x} cy={38 + i * 8} rx="6" ry="21" fill={palette.cinnabar} opacity={0.5} />
          <Rect x={x - 8} y={16 + i * 8} width="16" height="5" rx="2" fill={palette.gold} />
          <Rect x={x - 8} y={56 + i * 8} width="16" height="5" rx="2" fill={palette.gold} />
        </G>
      ))}

      {/* Table ronde */}
      <Ellipse cx="160" cy="140" rx="118" ry="46" fill="#F2E6D2" />
      <Ellipse cx="160" cy="136" rx="70" ry="27" fill={palette.paperEdge} opacity={0.6} />

      {/* Plats */}
      {dishes.map((d) => (
        <G key={`${d.x}-${d.y}`}>
          <Ellipse cx={d.x} cy={d.y} rx="15" ry="8" fill={palette.white} />
          <Ellipse cx={d.x} cy={d.y - 1} rx="9" ry="4.5" fill="#D9A25E" />
        </G>
      ))}

      {/* Théière */}
      <Ellipse cx="160" cy="112" rx="17" ry="13" fill={palette.jade} />
      <Path d="M177 108 Q 188 112 177 118" stroke={palette.jade} strokeWidth="4" fill="none" />
      <Path d="M143 110 L132 104" stroke={palette.jade} strokeWidth="4" strokeLinecap="round" />
      <Rect x="156" y="97" width="8" height="5" rx="2" fill={palette.gold} />

      {/* Le toast */}
      {[92, 228].map((x, i) => (
        <G key={x}>
          <Path
            d={`M${x - 7} 74 L${x + 7} 74 L${x + 4} 90 L${x - 4} 90 Z`}
            fill={palette.paper}
            opacity={0.95}
          />
          <Path d={`M${x - 5} 78 L${x + 5} 78 L${x + 3.6} 88 L${x - 3.6} 88 Z`} fill={palette.gold} />
          <Path d={`M${x} 90 L${x} 100 M${x - 6} 100 L${x + 6} 100`} stroke={palette.paper} strokeWidth="2.5" />
          <Circle cx={x} cy={i === 0 ? 60 : 58} r="3" fill={palette.gold} opacity={0.8} />
        </G>
      ))}
    </G>
  );
}

function Airport() {
  const stars = [
    [40, 26],
    [88, 16],
    [132, 34],
    [286, 30],
    [252, 18],
  ];
  return (
    <G>
      <Backdrop id="airport" from="#22364E" to={palette.ink} discOpacity={0.08} />
      {stars.map(([x, y]) => (
        <Circle key={`${x}-${y}`} cx={x} cy={y} r="1.8" fill={palette.paper} opacity={0.7} />
      ))}

      {/* Avion */}
      <G transform="translate(0 -6)">
        <Path d="M150 62 L242 50 Q 262 48 262 56 Q 262 64 242 66 L150 74 Z" fill={palette.paper} />
        <Path d="M186 62 L168 32 L182 32 L212 58 Z" fill={palette.paperEdge} />
        <Path d="M186 70 L172 92 L186 92 L208 72 Z" fill={palette.paperEdge} />
        <Circle cx="238" cy="58" r="3" fill={palette.slate} />
        <Circle cx="224" cy="59" r="3" fill={palette.slate} />
        <Circle cx="210" cy="61" r="3" fill={palette.slate} />
      </G>

      {/* Tableau des départs */}
      <Rect x="22" y="92" width="96" height="60" rx="5" fill={palette.inkSoft} />
      <Rect x="22" y="92" width="96" height="14" rx="5" fill={palette.cinnabar} />
      {[0, 1, 2].map((i) => (
        <G key={i}>
          <Rect x="30" y={114 + i * 13} width="34" height="5" rx="2.5" fill={palette.gold} opacity={0.9} />
          <Rect x="70" y={114 + i * 13} width="40" height="5" rx="2.5" fill="#6E8299" />
        </G>
      ))}

      {/* Valise */}
      <Rect x="196" y="112" width="62" height="48" rx="7" fill={palette.cinnabar} />
      <Rect x="196" y="130" width="62" height="5" fill="#9E3524" />
      <Path d="M214 112 L214 100 Q 227 92 240 100 L240 112" stroke={palette.paperEdge} strokeWidth="5" fill="none" />
      <Circle cx="208" cy="166" r="7" fill={palette.inkSoft} />
      <Circle cx="246" cy="166" r="7" fill={palette.inkSoft} />

      {/* Sol */}
      <Rect x="0" y="172" width={W} height="18" fill="#2C3E55" />
    </G>
  );
}


/**
 * Les quatre tons, dessinés par leur courbe mélodique.
 *
 * Le contour du ton *est* l'explication : plat, montant, creusé, tombant. Une
 * icône générique n'apprendrait rien ; ce dessin, si.
 */
function Sounds() {
  // Contour de chaque ton, dans une case de 38 de large : plat, montant,
  // creusé, tombant. Les cases sont espacées — collées, les quatre courbes se
  // lisent comme une seule ligne brisée.
  const contours = [
    'M0 16 L38 16',
    'M0 54 L38 12',
    'M0 24 Q19 64 38 20',
    'M0 10 L38 58',
  ];
  return (
    <G>
      <Backdrop id="sounds" from="#8E5FBD" to="#5E3585" />

      {/* Profil qui parle */}
      <Circle cx="50" cy="96" r="30" fill={SKIN} />
      <Path d="M22 80 Q 50 52 78 80 Q 50 64 22 80 Z" fill={palette.ink} />
      <Circle cx="64" cy="92" r="2.6" fill={palette.ink} />
      {/* Bouche ouverte : la voyelle est en train d'être prononcée */}
      <Ellipse cx="70" cy="106" rx="6" ry="8" fill="#8E4A3E" />

      {/* Ondes sonores */}
      {[0, 1].map((i) => (
        <Path
          key={i}
          d={`M90 ${96 - 13 * (i + 1)} Q ${98 + i * 6} 96 90 ${96 + 13 * (i + 1)}`}
          stroke={palette.white}
          strokeWidth="2.5"
          fill="none"
          opacity={0.45 - i * 0.15}
          strokeLinecap="round"
        />
      ))}

      {/* Les quatre tons, chacun dans sa case */}
      {contours.map((d, i) => {
        const x = 118 + i * 50;
        return (
          <G key={d} transform={`translate(${x} 52)`}>
            <Rect
              x="-6"
              y="-6"
              width="50"
              height="82"
              rx="8"
              fill={palette.white}
              opacity={0.1}
            />
            <Path
              d={d}
              stroke={i === 2 ? palette.gold : palette.white}
              strokeWidth="5"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
            {/* Numéro du ton en bâtonnets : un chiffre dessiné reste lisible
                partout, contrairement à du texte qui dépend d'une police. */}
            {Array.from({ length: i + 1 }).map((_, tick) => (
              <Rect
                key={tick}
                x={19 - (i + 1) * 3 + tick * 6}
                y="62"
                width="3"
                height="9"
                rx="1.5"
                fill={palette.white}
                opacity={0.9}
              />
            ))}
          </G>
        );
      })}
    </G>
  );
}

/** Un boulier : l'objet du calcul chinois, et il compte par tranches. */
function Numbers() {
  const rods = [0, 1, 2, 3, 4, 5, 6];
  const frame = { x: 26, y: 30, w: 268, h: 130 };
  const deck = 76;
  return (
    <G>
      <Backdrop id="numbers" from="#E0A63A" to="#B87A14" />

      <Rect {...{ x: frame.x, y: frame.y, width: frame.w, height: frame.h }} rx="9" fill="#7A4A22" />
      <Rect
        x={frame.x + 8}
        y={frame.y + 8}
        width={frame.w - 16}
        height={frame.h - 16}
        rx="5"
        fill="#C9903F"
      />
      {/* Barre de séparation : au-dessus les cinquaines, en dessous les unités */}
      <Rect x={frame.x + 8} y={deck} width={frame.w - 16} height="8" fill="#7A4A22" />

      {rods.map((rod) => {
        const x = frame.x + 30 + rod * 35;
        return (
          <G key={rod}>
            <Rect x={x - 1.5} y={frame.y + 10} width="3" height={frame.h - 20} fill="#8E5C2E" />
            {/* Boule haute, poussée vers la barre sur les trois premières tiges */}
            <Ellipse
              cx={x}
              cy={rod < 3 ? deck - 10 : frame.y + 26}
              rx="12"
              ry="7"
              fill={palette.paper}
            />
            {/* Boules basses */}
            {[0, 1, 2, 3].map((bead) => (
              <Ellipse
                key={bead}
                cx={x}
                cy={deck + 22 + bead * 15 - (rod % 2 === 0 && bead === 0 ? 8 : 0)}
                rx="12"
                ry="7"
                fill={bead === 0 && rod % 2 === 0 ? palette.cinnabar : palette.paper}
              />
            ))}
          </G>
        );
      })}
    </G>
  );
}

/** Calendrier et horloge : les dates chinoises vont du plus grand au plus petit. */
function Calendar() {
  const dots = Array.from({ length: 20 }, (_, i) => i);
  return (
    <G>
      <Backdrop id="calendar" from="#2AA183" to="#166B55" />

      {/* Anneaux de suspension */}
      {[64, 92, 120].map((x) => (
        <Path
          key={x}
          d={`M${x} 12 L${x} 34`}
          stroke={palette.paperEdge}
          strokeWidth="4"
          strokeLinecap="round"
        />
      ))}

      <Rect x="30" y="26" width="152" height="136" rx="8" fill={palette.paper} />
      <Rect x="30" y="26" width="152" height="26" rx="8" fill={palette.cinnabar} />
      <Rect x="30" y="44" width="152" height="8" fill={palette.cinnabar} />

      {dots.map((i) => {
        const col = i % 5;
        const row = Math.floor(i / 5);
        const cx = 52 + col * 28;
        const cy = 72 + row * 22;
        const marked = i === 12;
        return (
          <G key={i}>
            {marked && <Circle cx={cx} cy={cy} r="11" fill={palette.cinnabar} />}
            <Rect
              x={cx - 7}
              y={cy - 2.5}
              width="14"
              height="5"
              rx="2.5"
              fill={marked ? palette.white : palette.paperEdge}
            />
          </G>
        );
      })}

      {/* Horloge — 3 h 30, l'heure de l'exemple 三点半 */}
      <Circle cx="248" cy="96" r="46" fill={palette.paper} />
      <Circle cx="248" cy="96" r="46" fill="none" stroke={palette.ink} strokeWidth="4" />
      {[0, 1, 2, 3].map((i) => (
        <Rect
          key={i}
          x={246}
          y={56}
          width="4"
          height="9"
          rx="2"
          fill={palette.inkMuted}
          transform={`rotate(${i * 90} 248 96)`}
        />
      ))}
      <Path d="M248 96 L276 96" stroke={palette.ink} strokeWidth="5" strokeLinecap="round" />
      <Path d="M248 96 L248 128" stroke={palette.cinnabar} strokeWidth="4" strokeLinecap="round" />
      <Circle cx="248" cy="96" r="5" fill={palette.ink} />
    </G>
  );
}

const SCENES: Record<SceneKey, () => React.JSX.Element> = {
  sounds: Sounds,
  numbers: Numbers,
  calendar: Calendar,
  handshake: Handshake,
  office: Office,
  boardroom: Boardroom,
  negotiation: Negotiation,
  banquet: Banquet,
  airport: Airport,
};

export function Scene({ scene, width = W }: SceneProps) {
  const Drawing = SCENES[scene];
  const height = (width / W) * H;
  return (
    <Svg width={width} height={height} viewBox={`0 0 ${W} ${H}`}>
      <Drawing />
    </Svg>
  );
}
