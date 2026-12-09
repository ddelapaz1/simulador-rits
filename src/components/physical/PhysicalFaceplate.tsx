import React, { useId } from 'react';
import type { CatalogEquipmentModel, NodeSettings } from '../../contracts';
import {
  EDGE_BODY_INSET,
  EDGE_CONNECTOR_LENGTH,
  getPhysicalLayout,
  SIDE_ANGLE,
  type PhysicalLayout,
  type PortAnchor,
} from './physicalLayout';

/**
 * Vista frontal 2D dels equips (dibuix vectorial propi, orientatiu).
 * Les posicions dels connectors coincideixen amb `getPhysicalLayout`, de manera
 * que els cables del llenç neixen exactament dels connectors F dibuixats.
 */

export interface PhysicalFaceplateProps {
  model: CatalogEquipmentModel;
  settings?: NodeSettings;
  powered?: boolean;
  /** Mida màxima en píxels (es manté la proporció). Per defecte, mida real del node. */
  maxWidth?: number;
  maxHeight?: number;
  className?: string;
}

interface Ids {
  metal: string;
  nut: string;
  body: string;
  plate: string;
  zamak: string;
  cyl: string;
}

const Defs: React.FC<{ ids: Ids; bodyTop: string; bodyBottom: string }> = ({
  ids,
  bodyTop,
  bodyBottom,
}) => (
  <defs>
    <radialGradient id={ids.metal} cx="40%" cy="35%" r="70%">
      <stop offset="0%" stopColor="#ffffff" />
      <stop offset="45%" stopColor="#c9ced4" />
      <stop offset="100%" stopColor="#6b7280" />
    </radialGradient>
    <linearGradient id={ids.nut} x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#f1f3f5" />
      <stop offset="55%" stopColor="#aab1b9" />
      <stop offset="100%" stopColor="#5d646d" />
    </linearGradient>
    <linearGradient id={ids.body} x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor={bodyBottom} />
      <stop offset="18%" stopColor={bodyTop} />
      <stop offset="82%" stopColor={bodyTop} />
      <stop offset="100%" stopColor={bodyBottom} />
    </linearGradient>
    <linearGradient id={ids.plate} x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#f4f5f6" />
      <stop offset="50%" stopColor="#d4d7db" />
      <stop offset="100%" stopColor="#eceef0" />
    </linearGradient>
    <linearGradient id={ids.cyl} x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#6b7280" />
      <stop offset="30%" stopColor="#f3f4f6" />
      <stop offset="55%" stopColor="#c4c9cf" />
      <stop offset="100%" stopColor="#59606a" />
    </linearGradient>
    <linearGradient id={ids.zamak} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#e5e7ea" />
      <stop offset="50%" stopColor="#b8bec6" />
      <stop offset="100%" stopColor="#d7dbe0" />
    </linearGradient>
  </defs>
);

/** Connector F femella vist de front: femella hexagonal, rosca, dielèctric i pin. */
const FConnector: React.FC<{ cx: number; cy: number; r: number; ids: Ids }> = ({
  cx,
  cy,
  r,
  ids,
}) => {
  const hex = Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 3) * i + Math.PI / 6;
    return `${(cx + r * Math.cos(a)).toFixed(2)},${(cy + r * Math.sin(a)).toFixed(2)}`;
  }).join(' ');
  return (
    <g>
      <polygon points={hex} fill={`url(#${ids.nut})`} stroke="#3f454d" strokeWidth={0.6} />
      <circle cx={cx} cy={cy} r={r * 0.78} fill={`url(#${ids.metal})`} stroke="#4b5563" strokeWidth={0.5} />
      <circle cx={cx} cy={cy} r={r * 0.62} fill="none" stroke="#8b939c" strokeWidth={0.5} strokeDasharray="1 0.8" />
      <circle cx={cx} cy={cy} r={r * 0.42} fill="#f8fafc" stroke="#9ca3af" strokeWidth={0.5} />
      <circle cx={cx} cy={cy} r={r * 0.14} fill="#b07a12" stroke="#5c3d05" strokeWidth={0.4} />
    </g>
  );
};

/**
 * Connector F femella vist de perfil (equip mirat de front): la base hexagonal surt del
 * cantell de l'equip i la rosca de 3/8" apunta cap enfora, paral·lela al frontal.
 * Marc local: punta a (0, 0) i base a (0, L); el connector del cable hi entra pel mateix eix.
 */
const FConnectorSide: React.FC<{ anchor: PortAnchor; ids: Ids }> = ({ anchor, ids }) => {
  const L = EDGE_CONNECTOR_LENGTH;
  const nutH = 4.6;
  const threadEnd = L - nutH;
  const threads: number[] = [];
  for (let y = 1.4; y < threadEnd - 0.4; y += 1.45) threads.push(y);
  return (
    <g transform={`translate(${anchor.x} ${anchor.y}) rotate(${SIDE_ANGLE[anchor.side]})`}>
      {/* femella hexagonal de la base (dues cares visibles) */}
      <rect x={-6.8} y={threadEnd} width={13.6} height={nutH + 1.2} rx={0.6} fill={`url(#${ids.cyl})`} stroke="#3f454d" strokeWidth={0.55} />
      <line x1={-2.3} y1={threadEnd} x2={-2.3} y2={L + 1.2} stroke="#6b7280" strokeWidth={0.45} />
      <line x1={2.3} y1={threadEnd} x2={2.3} y2={L + 1.2} stroke="#6b7280" strokeWidth={0.45} />
      {/* cos roscat */}
      <rect x={-4.6} y={0} width={9.2} height={threadEnd} fill={`url(#${ids.cyl})`} stroke="#4b5563" strokeWidth={0.5} />
      {threads.map((y) => (
        <line key={y} x1={-4.6} y1={y + 0.55} x2={4.6} y2={y} stroke="#5b636c" strokeWidth={0.45} />
      ))}
      {/* boca: dielèctric blanc */}
      <rect x={-2.4} y={-0.5} width={4.8} height={0.9} rx={0.3} fill="#f8fafc" stroke="#9ca3af" strokeWidth={0.3} />
      {/* connector del darrere: queda a l'ombra del davanter */}
      {anchor.rear && <rect x={-6.8} y={-0.5} width={13.6} height={L + 1.7} fill="#0f172a" opacity={0.32} />}
    </g>
  );
};

/** Dibuixa de perfil tots els connectors F muntats al cantell de l'equip. */
const EdgeConnectors: React.FC<{ layout: PhysicalLayout; ids: Ids }> = ({ layout, ids }) => (
  <g>
    {Object.entries(layout.ports)
      .filter(([, p]) => p.mount === 'edge')
      // els connectors del darrere es dibuixen primer, tapats pels del davant
      .sort(([, a], [, b]) => Number(Boolean(b.rear)) - Number(Boolean(a.rear)))
      .map(([id, p]) => (
        <FConnectorSide key={id} anchor={p} ids={ids} />
      ))}
  </g>
);

/** Serigrafia de port (caixa amb fletxa): entrada oberta per dalt, sortida oberta per baix. */
const PortGlyph: React.FC<{ x: number; y: number; output?: boolean }> = ({ x, y, output = false }) => (
  <g transform={`translate(${x - 3.5} ${y - 4.5})`} fill="none" stroke="#111827" strokeWidth={0.9}>
    {output ? (
      <>
        <path d="M 0 9 V 0 H 7 V 9" />
        <path d="M 3.5 2 V 9.5 M 1.8 7.6 L 3.5 9.5 L 5.2 7.6" />
      </>
    ) : (
      <>
        <path d="M 0 0 V 8 H 7 V 0" />
        <path d="M 3.5 0 V 6.4 M 1.8 4.6 L 3.5 6.4 L 5.2 4.6" />
      </>
    )}
  </g>
);

/** Icona de sortida (caixa amb fletxa) com la serigrafia dels mòduls. */
const ExitIcon: React.FC<{ x: number; y: number; color?: string }> = ({ x, y, color = '#f3f4f6' }) => (
  <g transform={`translate(${x} ${y})`} fill="none" stroke={color} strokeWidth={1.1}>
    <path d="M 4 -3.5 L 0 -3.5 L 0 3.5 L 4 3.5" />
    <path d="M 2 0 L 7 0 M 5 -2 L 7 0 L 5 2" />
  </g>
);

const Screw: React.FC<{ cx: number; cy: number; r?: number }> = ({ cx, cy, r = 1.8 }) => (
  <g>
    <circle cx={cx} cy={cy} r={r} fill="#c5cad0" stroke="#4b5563" strokeWidth={0.5} />
    <line x1={cx - r * 0.7} y1={cy} x2={cx + r * 0.7} y2={cy} stroke="#4b5563" strokeWidth={0.5} />
  </g>
);

/** Potenciòmetre de guany: l'angle reflecteix el guany configurat. */
const GainPot: React.FC<{
  cx: number;
  cy: number;
  fraction: number;
  ids: Ids;
  light?: boolean;
}> = ({ cx, cy, fraction, ids, light = false }) => {
  const angle = -135 + 270 * Math.min(1, Math.max(0, fraction));
  const textColor = light ? '#1f2937' : '#f3f4f6';
  return (
    <g>
      <path
        d={`M ${cx - 8} ${cy - 2} A 9 9 0 0 1 ${cx + 8} ${cy - 2}`}
        fill="none"
        stroke={textColor}
        strokeWidth={0.8}
      />
      <path d={`M ${cx + 8} ${cy - 2} l -2.2 -0.6 l 1.6 -1.6 z`} fill={textColor} />
      <text x={cx - 10} y={cy + 6} fontSize={6} fill={textColor} fontWeight={700} textAnchor="middle">
        −
      </text>
      <text x={cx + 10} y={cy + 6} fontSize={6} fill={textColor} fontWeight={700} textAnchor="middle">
        +
      </text>
      <circle cx={cx} cy={cy} r={4.6} fill={`url(#${ids.metal})`} stroke="#374151" strokeWidth={0.5} />
      <line
        x1={cx}
        y1={cy}
        x2={cx}
        y2={cy - 4}
        stroke="#111827"
        strokeWidth={1.1}
        strokeLinecap="round"
        transform={`rotate(${angle} ${cx} ${cy})`}
      />
    </g>
  );
};

/** Connector d'alimentació de 6 pins (PWR) del bus de 24 Vcc. */
const PwrHeader: React.FC<{ x: number; y: number; vertical?: boolean; light?: boolean }> = ({
  x,
  y,
  vertical = true,
  light = false,
}) => {
  const w = vertical ? 9 : 16;
  const h = vertical ? 16 : 9;
  const pins: [number, number][] = [];
  for (let i = 0; i < 3; i += 1) {
    for (let j = 0; j < 2; j += 1) {
      pins.push(vertical ? [x + 2.6 + j * 3.8, y + 3 + i * 5] : [x + 3 + i * 5, y + 2.6 + j * 3.8]);
    }
  }
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={0.8} fill="#0b0b0c" stroke={light ? '#4b5563' : '#6b7280'} strokeWidth={0.6} />
      {pins.map(([px, py]) => (
        <rect key={`${px}-${py}`} x={px - 0.8} y={py - 0.8} width={1.6} height={1.6} fill="#d4a72c" />
      ))}
    </g>
  );
};

function gainFraction(model: CatalogEquipmentModel, settings?: NodeSettings): number {
  const range = model.rfSpecs.gainRegulationRangeDb;
  const gain = settings?.gainDb;
  if (!range || gain === undefined || range[1] === range[0]) return 1;
  return (gain - range[0]) / (range[1] - range[0]);
}

/** Textos de la placa d'identificació dels mòduls T.12 (servei, banda, canal). */
function t12PlateTexts(model: CatalogEquipmentModel, settings?: NodeSettings): [string, string, string] {
  switch (model.rfSpecs.serviceBand) {
    case 'FM_DAB':
      return ['FM/DAB', '88-108', '174-230'];
    case 'BIII_DAB':
      return ['DAB', 'BIII', '174-230'];
    case 'SAT_FI':
      return ['SAT', 'FI', '950-2150'];
    default:
      return ['DTT', 'UHF', channelText(settings)];
  }
}

function channelText(settings?: NodeSettings): string {
  return settings?.channel !== undefined ? String(settings.channel) : '--';
}

function shortRef(reference: string): string {
  return reference.split(' ')[0] ?? reference;
}

// ---------------------------------------------------------------------------
// Mòdul monocanal Televés T.12
// ---------------------------------------------------------------------------
const TelevesT12Mono: React.FC<{ model: CatalogEquipmentModel; settings?: NodeSettings; ids: Ids }> = ({
  model,
  settings,
  ids,
}) => (
  <g>
    <rect x={0} y={0} width={52} height={300} rx={4} fill={`url(#${ids.body})`} stroke="#050506" strokeWidth={1} />
    <rect x={4.5} y={13} width={43} height={274} rx={1.5} fill="#232326" stroke="#38383c" strokeWidth={0.6} />
    {/* ranures superior i inferior del perfil */}
    <line x1={26} y1={0.5} x2={26} y2={9} stroke="#050506" strokeWidth={0.9} />
    <line x1={26} y1={291} x2={26} y2={299.5} stroke="#050506" strokeWidth={0.9} />
    {/* etiqueta taronja T.12 */}
    <rect x={5.5} y={17} width={41} height={20} fill="#f39200" />
    <text x={26} y={32} textAnchor="middle" fontSize={14} fontWeight={800} fill="#1a1a1a" letterSpacing={-0.6}>
      T.12
    </text>
    {/* entrades */}
    <FConnector cx={25} cy={46} r={8.4} ids={ids} />
    <ExitIcon x={36.5} y={46} />
    <rect x={8.5} y={56} width={7.5} height={7.5} fill="none" stroke="#f39200" strokeWidth={1} />
    <path d="M 11 57.8 L 14.2 59.75 L 11 61.7 Z" fill="#f39200" />
    <text x={26} y={63} textAnchor="middle" fontSize={7.5} fontWeight={700} fill="#e5e7eb">
      Y
    </text>
    <FConnector cx={25} cy={73} r={8.4} ids={ids} />
    <ExitIcon x={36.5} y={73} />
    {/* placa d'identificació */}
    <rect x={8.5} y={86} width={35} height={52} rx={1} fill={`url(#${ids.plate})`} stroke="#9ca3af" strokeWidth={0.5} />
    <rect x={10} y={88} width={32} height={8} fill="#0b0b0c" />
    <text x={26} y={94.6} textAnchor="middle" fontSize={6.2} fontWeight={800} fill="#fff">
      {t12PlateTexts(model, settings)[0]}
    </text>
    <text x={26} y={104} textAnchor="middle" fontSize={6.4} fill="#111827">
      {t12PlateTexts(model, settings)[1]}
    </text>
    <line x1={10} y1={106} x2={42} y2={106} stroke="#374151" strokeWidth={0.4} />
    <text
      x={26}
      y={115}
      textAnchor="middle"
      fontSize={model.rfSpecs.serviceBand ? 5.6 : 7.6}
      fontWeight={700}
      fill="#111827"
      data-role="channel"
    >
      {t12PlateTexts(model, settings)[2]}
    </text>
    <line x1={10} y1={117} x2={42} y2={117} stroke="#374151" strokeWidth={0.4} />
    <text x={26} y={124.5} textAnchor="middle" fontSize={5.6} fill="#111827">
      {shortRef(model.reference)}
    </text>
    <rect x={10} y={127} width={32} height={9} fill="none" stroke="#374151" strokeWidth={0.4} />
    {/* commutador DC ON/OFF */}
    <text x={19} y={146} textAnchor="middle" fontSize={3.6} fontWeight={700} fill="#e5e7eb">
      DC ON
    </text>
    <circle cx={19} cy={149} r={0.8} fill="#e5e7eb" />
    <text x={19} y={154.5} textAnchor="middle" fontSize={3.6} fontWeight={700} fill="#e5e7eb">
      DC OFF
    </text>
    <rect x={31} y={142} width={8} height={14} rx={0.6} fill="#0b0b0c" stroke="#4b5563" strokeWidth={0.5} />
    <rect x={32.3} y={148} width={5.4} height={6.5} fill="#3f3f46" />
    {/* distintiu de tecnologia */}
    <rect x={8.5} y={159} width={23} height={13} rx={1.5} fill="#f3f4f6" />
    <text x={20} y={167} textAnchor="middle" fontSize={6.6} fontWeight={800} fill="#4b5563">
      3D
    </text>
    <text x={20} y={170.8} textAnchor="middle" fontSize={2.3} fontWeight={700} fill="#111827">
      ADAPTIVE
    </text>
    {/* regulació de guany i alimentació */}
    <GainPot cx={30} cy={178} fraction={gainFraction(model, settings)} ids={ids} />
    <text
      x={22}
      y={192}
      fontSize={4}
      fontWeight={700}
      fill="#e5e7eb"
      textAnchor="middle"
      transform="rotate(-90 22 192)"
    >
      PWR
    </text>
    <PwrHeader x={25.5} y={184} />
    {/* sortides */}
    <FConnector cx={25} cy={214} r={8.4} ids={ids} />
    <ExitIcon x={36.5} y={214} />
    {Array.from({ length: 5 }, (_, row) =>
      Array.from({ length: 4 }, (_, col) => (
        <rect
          key={`g-${row}-${col}`}
          x={6.5 + col * 3}
          y={219 + row * 4.4}
          width={1.6}
          height={1.6}
          fill="#5b5b60"
        />
      )),
    )}
    <text x={33.5} y={230} textAnchor="middle" fontSize={4.6} fontWeight={800} fill="#f3f4f6">
      LTE
    </text>
    <rect x={27} y={231.5} width={13} height={4} fill="#f39200" />
    <text x={33.5} y={234.7} textAnchor="middle" fontSize={3} fontWeight={800} fill="#111827">
      READY
    </text>
    <FConnector cx={25} cy={250} r={8.4} ids={ids} />
    <ExitIcon x={36.5} y={250} />
    <text x={26} y={271} textAnchor="middle" fontSize={8.6} fontWeight={800} fill="#f3f4f6" letterSpacing={-0.3}>
      Televes
    </text>
    <text x={26} y={279} textAnchor="middle" fontSize={2.9} fill="#d1d5db">
      MADE IN SPAIN
    </text>
  </g>
);

// ---------------------------------------------------------------------------
// Mòdul monocanal genèric (Ikusi SZB i didàctics)
// ---------------------------------------------------------------------------
interface MonoTheme {
  body: string;
  bodyEdge: string;
  panel: string;
  band: string;
  bandText: string;
  text: string;
  brand: string;
  bandLabel: string;
  light: boolean;
}

const GenericMono: React.FC<{
  model: CatalogEquipmentModel;
  settings?: NodeSettings;
  powered: boolean;
  ids: Ids;
  theme: MonoTheme;
}> = ({ model, settings, powered, ids, theme }) => (
  <g>
    <rect x={0} y={0} width={56} height={286} rx={3} fill={`url(#${ids.body})`} stroke={theme.bodyEdge} strokeWidth={1} />
    <rect x={4} y={10} width={48} height={266} rx={1.5} fill={theme.panel} stroke={theme.bodyEdge} strokeWidth={0.5} />
    <Screw cx={28} cy={5} />
    <Screw cx={28} cy={281} />
    <rect x={4} y={14} width={48} height={18} fill={theme.band} />
    <text x={28} y={26.5} textAnchor="middle" fontSize={9.5} fontWeight={800} fill={theme.bandText}>
      {theme.bandLabel}
    </text>
    <text x={28} y={40} textAnchor="middle" fontSize={4.2} fontWeight={700} fill={theme.text}>
      IN
    </text>
    <FConnector cx={28} cy={50} r={8.4} ids={ids} />
    <FConnector cx={28} cy={80} r={8.4} ids={ids} />
    <path d="M 44 50 L 44 80" stroke={theme.text} strokeWidth={0.7} fill="none" />
    <path d="M 42 50 L 44 50 M 42 80 L 44 80" stroke={theme.text} strokeWidth={0.7} />
    {/* finestra de canal */}
    <rect x={9} y={96} width={38} height={26} rx={1.5} fill="#0b1220" stroke="#334155" strokeWidth={0.6} />
    <text x={28} y={103.5} textAnchor="middle" fontSize={4.4} fill="#7dd3fc">
      CH UHF
    </text>
    <text x={28} y={117} textAnchor="middle" fontSize={11} fontWeight={800} fill="#38bdf8" fontFamily="monospace" data-role="channel">
      {channelText(settings)}
    </text>
    <text x={28} y={132} textAnchor="middle" fontSize={5} fontWeight={700} fill={theme.text}>
      {shortRef(model.reference)}
    </text>
    <circle cx={14} cy={146} r={2.3} fill={powered ? '#22c55e' : '#4b5563'} stroke="#111827" strokeWidth={0.5} />
    <text x={20} y={147.6} fontSize={4} fontWeight={700} fill={theme.text}>
      ON
    </text>
    <text x={28} y={160} textAnchor="middle" fontSize={4} fontWeight={700} fill={theme.text}>
      GAIN
    </text>
    <GainPot cx={28} cy={170} fraction={gainFraction(model, settings)} ids={ids} light={theme.light} />
    <PwrHeader x={20} y={181} vertical={false} light={theme.light} />
    <text x={41} y={187.5} fontSize={3.8} fontWeight={700} fill={theme.text}>
      24V
    </text>
    <text x={28} y={203} textAnchor="middle" fontSize={4.2} fontWeight={700} fill={theme.text}>
      OUT
    </text>
    <FConnector cx={28} cy={214} r={8.4} ids={ids} />
    <FConnector cx={28} cy={244} r={8.4} ids={ids} />
    <path d="M 44 214 L 44 244" stroke={theme.text} strokeWidth={0.7} fill="none" />
    <path d="M 42 214 L 44 214 M 42 244 L 44 244" stroke={theme.text} strokeWidth={0.7} />
    <text x={28} y={268} textAnchor="middle" fontSize={7.6} fontWeight={800} fill={theme.brand} letterSpacing={0.4}>
      {model.manufacturer === 'DIDÀCTIC' ? 'DIDÀCTIC' : model.manufacturer.toUpperCase()}
    </text>
  </g>
);

// ---------------------------------------------------------------------------
// Mòdul monocanal Fagor NEXUM (NEX 645), segons la foto del fabricant
// ---------------------------------------------------------------------------
/** Mosaic vermell/negre/gris de la part inferior del frontal NEXUM (patró fix). */
const NEX_MOSAIC: string[] = (() => {
  const colors = ['#d81e2a', '#111111', '#9ca3af', '#f3f4f6', '#d81e2a', '#4b5563', '#111111', '#f3f4f6'];
  const cells: string[] = [];
  for (let r = 0; r < 9; r += 1) {
    for (let c = 0; c < 7; c += 1) cells.push(colors[(r * 5 + c * 3 + ((r * c) % 4)) % colors.length]);
  }
  return cells;
})();

const FagorNexMono: React.FC<{ model: CatalogEquipmentModel; settings?: NodeSettings; powered: boolean; ids: Ids }> = ({
  model,
  settings,
  powered,
  ids,
}) => {
  const potAngle = -120 + 240 * Math.min(1, Math.max(0, gainFraction(model, settings)));
  const commercial = model.commercialName ?? shortRef(model.reference);
  return (
    <g>
      {/* xassís d'acer galvanitzat (cantells laterals visibles) */}
      <rect x={0} y={0} width={56} height={300} rx={2} fill="#a8adb3" stroke="#4b5563" strokeWidth={0.8} />
      <rect x={1.5} y={34} width={3} height={232} fill="#7b8189" />
      <rect x={51.5} y={34} width={3} height={232} fill="#7b8189" />
      {/* tapes de plàstic negre superior i inferior (enganxen al carril) */}
      <rect x={2} y={0} width={52} height={34} rx={2} fill="#1d1d1f" stroke="#000" strokeWidth={0.6} />
      <rect x={10} y={8} width={36} height={18} rx={2} fill="#2c2c2f" stroke="#0b0b0c" strokeWidth={0.5} />
      <rect x={2} y={266} width={52} height={34} rx={2} fill="#1d1d1f" stroke="#000" strokeWidth={0.6} />
      <rect x={10} y={274} width={36} height={18} rx={2} fill="#2c2c2f" stroke="#0b0b0c" strokeWidth={0.5} />
      {/* frontal d'alumini */}
      <rect x={5} y={34} width={46} height={232} fill={`url(#${ids.plate})`} stroke="#6b7280" strokeWidth={0.5} />
      {/* entrades: fletxes ▶ i dues F */}
      <path d="M 9 54 L 14 57 L 9 60 Z" fill="#111827" />
      <path d="M 9 79 L 14 82 L 9 85 Z" fill="#111827" />
      <FConnector cx={30} cy={57} r={8} ids={ids} />
      <FConnector cx={30} cy={82} r={8} ids={ids} />
      {/* logotip FAGOR */}
      <text x={23} y={105} textAnchor="middle" fontSize={7} fontWeight={800} fill="#4b5563" letterSpacing={0.2}>
        FAGOR
      </text>
      <circle cx={43} cy={102.6} r={4.2} fill="#e30613" />
      <path d="M 40.2 101.2 H 45.6 M 40.2 103.2 H 44.6 M 40.2 105.2 H 43.6" stroke="#ffffff" strokeWidth={0.9} />
      {/* potenciòmetre d'atenuació −20…0 */}
      <path d="M 23 112 A 7.5 7.5 0 0 1 37 112" fill="none" stroke="#374151" strokeWidth={1.6} />
      <text x={17} y={121} textAnchor="middle" fontSize={4.2} fill="#111827">−20</text>
      <text x={42} y={121} textAnchor="middle" fontSize={4.2} fill="#111827">0</text>
      <circle cx={30} cy={119} r={4.4} fill={`url(#${ids.metal})`} stroke="#374151" strokeWidth={0.5} />
      <g transform={`rotate(${potAngle} 30 119)`}>
        <line x1={30} y1={115.6} x2={30} y2={122.4} stroke="#1f2937" strokeWidth={1} />
        <line x1={26.6} y1={119} x2={33.4} y2={119} stroke="#1f2937" strokeWidth={1} />
      </g>
      {/* LED */}
      <circle cx={30} cy={134} r={2.4} fill={powered ? '#84cc16' : '#9ca3af'} stroke="#6b7280" strokeWidth={0.5} />
      <text x={30} y={149} textAnchor="middle" fontSize={7.4} fontWeight={800} fill="#4b5563">
        {commercial}
      </text>
      {/* connector +24 V */}
      <text x={9} y={165} fontSize={3.8} fill="#111827">+24V</text>
      <rect x={24} y={155} width={14} height={16} rx={1} fill="#111111" stroke="#000" strokeWidth={0.5} />
      <path d="M 27 159 H 35 M 27 167 H 35 M 33 159 V 167" stroke="#3f3f46" strokeWidth={0.7} fill="none" />
      {/* serie nexum DVB-T/H */}
      <text x={9} y={183} fontSize={4.6} fontWeight={700} fill="#111827">serie</text>
      <text x={9} y={191} fontSize={8.4} fontWeight={800} fill="#d81e2a" letterSpacing={-0.3}>nexum</text>
      <text x={9} y={199} fontSize={6.4} fontWeight={800} fill="#4b5563">DVB-T/H</text>
      {/* mosaic */}
      {NEX_MOSAIC.map((c, i) => (
        <rect key={i} x={6 + (i % 7) * 6.4} y={202 + Math.floor(i / 7) * 5.6} width={5.6} height={4.8} fill={c} opacity={0.9} />
      ))}
      <rect x={9} y={250} width={38} height={9} rx={1} fill="#f8fafc" stroke="#9ca3af" strokeWidth={0.4} />
      <rect x={12} y={252} width={7} height={5} fill="#16a34a" />
      <rect x={20} y={252} width={7} height={5} fill="#2563eb" />
      <rect x={28} y={252} width={16} height={5} fill="#111827" />
      {/* sortides: dues F */}
      <FConnector cx={30} cy={209} r={8} ids={ids} />
      <FConnector cx={30} cy={234} r={8} ids={ids} />
    </g>
  );
};

/** Presa coaxial IEC femella de 9,5 mm vista de cara: anella moletejada, interior negre i pin. */
const IecSocket: React.FC<{ cx: number; cy: number; r: number; ids: Ids }> = ({ cx, cy, r, ids }) => (
  <g>
    <circle cx={cx} cy={cy} r={r} fill={`url(#${ids.metal})`} stroke="#4b5563" strokeWidth={0.6} />
    <circle cx={cx} cy={cy} r={r * 0.9} fill="none" stroke="#9ca3af" strokeWidth={r * 0.16} strokeDasharray="0.7 0.7" />
    <circle cx={cx} cy={cy} r={r * 0.68} fill="#111111" stroke="#374151" strokeWidth={0.5} />
    <circle cx={cx} cy={cy} r={r * 0.24} fill="#2a2a2a" stroke="#6b7280" strokeWidth={0.4} />
    <circle cx={cx} cy={cy} r={r * 0.09} fill="#d1d5db" />
  </g>
);

// ---------------------------------------------------------------------------
// Mòdul monocanal Alcad 905-ZG (ZG-421), segons la foto del producte
// ---------------------------------------------------------------------------
const ALCAD_BLUE = '#1f5fbf';

const AlcadZgMono: React.FC<{ model: CatalogEquipmentModel; settings?: NodeSettings; powered: boolean; ids: Ids }> = ({
  model,
  settings,
  powered,
  ids,
}) => {
  const potAngle = -120 + 240 * Math.min(1, Math.max(0, gainFraction(model, settings)));
  return (
    <g>
      {/* carcassa de plàstic blanc en dues meitats */}
      <rect x={0.5} y={0.5} width={55} height={279} rx={4} fill="#eceef0" stroke="#9ca3af" strokeWidth={0.8} />
      <line x1={28} y1={0.5} x2={28} y2={14} stroke="#b6bbc2" strokeWidth={0.8} />
      <line x1={28} y1={266} x2={28} y2={279.5} stroke="#b6bbc2" strokeWidth={0.8} />
      {/* frontal metàl·lic */}
      <rect x={5} y={14} width={46} height={252} rx={1.5} fill={`url(#${ids.plate})`} stroke="#9ca3af" strokeWidth={0.5} />
      {/* recinte de les preses d'entrada */}
      <rect x={13} y={21} width={30} height={53} rx={2.5} fill="none" stroke="#1f2937" strokeWidth={1.1} />
      <IecSocket cx={28} cy={35} r={9.4} ids={ids} />
      <IecSocket cx={28} cy={59} r={9.4} ids={ids} />
      {/* regulador d'atenuació −20 … −0 dB (blau) */}
      <text x={20} y={80} textAnchor="middle" fontSize={3.8} fontWeight={800} fill="#111827">−20 dB</text>
      <path d="M 31 82 A 6 6 0 0 1 37 88" fill="none" stroke="#1f2937" strokeWidth={1.2} />
      <text x={41} y={91} textAnchor="middle" fontSize={3.8} fontWeight={800} fill="#111827">−0 dB</text>
      <circle cx={28} cy={86} r={3.6} fill={ALCAD_BLUE} stroke="#0f2f66" strokeWidth={0.5} />
      <line
        x1={28}
        y1={83.4}
        x2={28}
        y2={88.6}
        stroke="#e5e7eb"
        strokeWidth={0.9}
        transform={`rotate(${potAngle} 28 86)`}
      />
      {/* segell «2º DD garantizado» (segon dividend digital): «2°» i dues D buides, la
          primera grisa i la segona negra, amb una filera de quadrets de colors a dins */}
      <rect x={9} y={97} width={38} height={21} fill="#f3f4f6" stroke="#111827" strokeWidth={0.8} />
      <text x={10.5} y={111.5} fontSize={13} fontWeight={800} fill="#111827">2</text>
      <circle cx={19.6} cy={100.6} r={1.3} fill="none" stroke="#111827" strokeWidth={0.7} />
      <path d="M 22 102.5 H 29 A 4.3 4.3 0 0 1 29 111.1 H 22 Z" fill="none" stroke="#9ca3af" strokeWidth={1.4} />
      <path d="M 31.5 102.5 H 38.5 A 4.3 4.3 0 0 1 38.5 111.1 H 31.5 Z" fill="none" stroke="#111827" strokeWidth={1.4} />
      <path d="M 16 111.1 H 22" stroke="#111827" strokeWidth={1.2} />
      {['#1e3a8a', '#d97706', '#dc2626', '#16a34a', '#2563eb'].map((c, i) => (
        <rect key={c} x={21.6 + i * 3.9} y={105.6} width={3.3} height={2.8} fill={c} />
      ))}
      <text x={28} y={116.2} textAnchor="middle" fontSize={3.2} fontWeight={800} fill="#111827">GARANTIZADO</text>
      {/* logotip ALCAD i etiqueta de canal */}
      <path d="M 9 122 L 13 126 L 17 122 V 130 H 9 Z" fill="#1e3a8a" />
      <text x={33} y={130} textAnchor="middle" fontSize={8} fontWeight={800} fill="#1e3a8a" letterSpacing={0.2}>ALCAD</text>
      <rect x={13} y={132} width={30} height={9} fill="#f8fafc" />
      <text x={28} y={139.5} textAnchor="middle" fontSize={7} fontWeight={700} fill="#111827" fontFamily="monospace" data-role="channel">
        {channelText(settings)}
      </text>
      {/* CE, RAEE i alimentació +24 V */}
      <text x={15} y={153} fontSize={7} fontWeight={600} fill="#111827">CE</text>
      <path d="M 31 146 L 39 154 M 39 146 L 31 154 M 32 146 H 38 L 37 154 H 33 Z" fill="none" stroke="#111827" strokeWidth={0.6} />
      <rect x={20} y={158} width={16} height={8} rx={1} fill="#111111" stroke="#000" strokeWidth={0.4} />
      <text x={12} y={173} fontSize={4.4} fontWeight={800} fill="#111827">+ 24 V ⎓</text>
      <rect x={20} y={176} width={16} height={8} rx={1} fill="#111111" stroke="#000" strokeWidth={0.4} />
      <text x={48} y={176} fontSize={3.4} fill="#111827" transform="rotate(-90 48 176)" textAnchor="middle">
        Made in Spain
      </text>
      {/* panell blau inferior */}
      <rect x={5} y={190} width={46} height={76} fill={ALCAD_BLUE} />
      <text x={28} y={199} textAnchor="middle" fontSize={6.4} fontWeight={800} fill="#ffffff">
        905-ZG
      </text>
      <circle cx={28} cy={205} r={1.8} fill={powered ? '#4ade80' : '#14532d'} stroke="#0f2f66" strokeWidth={0.4} />
      <rect x={13} y={208} width={30} height={53} rx={2.5} fill="none" stroke="#dbeafe" strokeWidth={1} />
      <IecSocket cx={28} cy={219} r={9.4} ids={ids} />
      <IecSocket cx={28} cy={246} r={9.4} ids={ids} />
    </g>
  );
};

// ---------------------------------------------------------------------------
// Mòdul monocanal Ikusi SZB (SZB-148 / SZB+550), segons les fotos del fabricant
// ---------------------------------------------------------------------------
const SZB_GREEN = '#239a4f';
const SZB_GREEN_DARK = '#1f5e3a';

/** Logotip d'Ikusi: cercle verd amb ones blanques. */
const IkusiLogo: React.FC<{ cx: number; cy: number; r: number }> = ({ cx, cy, r }) => (
  <g>
    <circle cx={cx} cy={cy} r={r} fill="#ffffff" />
    <circle cx={cx} cy={cy} r={r * 0.86} fill={SZB_GREEN} />
    {[-0.42, 0, 0.42].map((o) => (
      <path
        key={o}
        d={`M ${cx - r * 0.62} ${cy + o * r} q ${r * 0.31} ${-r * 0.26} ${r * 0.62} 0 t ${r * 0.62} 0`}
        fill="none"
        stroke="#ffffff"
        strokeWidth={r * 0.17}
        strokeLinecap="round"
      />
    ))}
  </g>
);

/** Segell «2DD garantizado» (segon dividend digital) en petit. */
const Seal2DD: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <g>
    <rect x={x} y={y} width={26} height={14} rx={1.4} fill="#e5e7eb" stroke="#9ca3af" strokeWidth={0.4} />
    <text x={x + 2} y={y + 9.6} fontSize={9} fontWeight={800} fill="#111827">2</text>
    <path d={`M ${x + 8.5} ${y + 3} h 4 a 3.2 3.2 0 0 1 0 6.4 h -4 Z`} fill="none" stroke="#9ca3af" strokeWidth={1} />
    <path d={`M ${x + 15.5} ${y + 3} h 4 a 3.2 3.2 0 0 1 0 6.4 h -4 Z`} fill="none" stroke="#111827" strokeWidth={1} />
    {['#1e3a8a', '#d97706', '#dc2626', '#16a34a'].map((c, i) => (
      <rect key={c} x={x + 9 + i * 3} y={y + 5.4} width={2.4} height={1.8} fill={c} />
    ))}
    <text x={x + 13} y={y + 12.6} textAnchor="middle" fontSize={2.4} fontWeight={800} fill="#111827">GARANTIZADO</text>
  </g>
);

const IkusiSzbMono: React.FC<{
  model: CatalogEquipmentModel;
  settings?: NodeSettings;
  powered: boolean;
  ids: Ids;
}> = ({ model, settings, powered, ids }) => {
  const commercial = model.commercialName ?? shortRef(model.reference);
  const number = commercial.replace(/^SZB\s*[-+]?\s*/i, '') || shortRef(model.reference);
  // SZB+550: canal configurable amb microinterruptors (DIP) al frontal.
  const dip = /550/.test(commercial);
  const potAngle = -120 + 240 * Math.min(1, Math.max(0, gainFraction(model, settings)));
  const layout = getPhysicalLayout(model, settings);
  return (
    <g>
      <EdgeConnectors layout={layout} ids={ids} />
      {/* cos d'alumini anoditzat (cantells laterals) */}
      <rect x={3} y={28} width={50} height={244} fill={`url(#${ids.body})`} stroke="#6b7280" strokeWidth={0.6} />
      <rect x={4.5} y={28} width={2} height={244} fill="#eef0f2" opacity={0.7} />
      <rect x={49.5} y={28} width={2} height={244} fill="#7b8189" />
      {/* tapes negres dels extrems, d'on surten les F */}
      <rect x={0.5} y={15.5} width={55} height={19} rx={2} fill="#1d1d1f" stroke="#000" strokeWidth={0.6} />
      <rect x={0.5} y={265.5} width={55} height={19} rx={2} fill="#1d1d1f" stroke="#000" strokeWidth={0.6} />
      <rect x={3} y={17.5} width={50} height={2} fill="#3a3a3e" />
      <rect x={3} y={280.5} width={50} height={2} fill="#3a3a3e" />
      {/* frontal verd */}
      <rect x={9} y={34.5} width={38} height={231} fill={SZB_GREEN} stroke="#14532d" strokeWidth={0.5} />
      <rect x={9} y={34.5} width={38} height={26} fill={SZB_GREEN_DARK} />
      <text x={28} y={45.5} textAnchor="middle" fontSize={9} fontWeight={800} fill="#ffffff" letterSpacing={0.2}>
        SZB
      </text>
      <line x1={18} y1={48.2} x2={38} y2={48.2} stroke="#ffffff" strokeWidth={0.4} />
      <text x={28} y={57} textAnchor="middle" fontSize={7.4} fontWeight={600} fill="#ffffff">
        {number}
      </text>
      {/* etiqueta blanca on l'instal·lador escriu el canal */}
      <rect x={13} y={64} width={30} height={11} fill="#ffffff" stroke="#d1d5db" strokeWidth={0.4} />
      <text x={28} y={72.4} textAnchor="middle" fontSize={7} fontWeight={700} fill="#111827" fontFamily="monospace" data-role="channel">
        {channelText(settings)}
      </text>
      {/* potenciòmetre de guany (vermell) */}
      <path d="M 22.5 83 A 6.5 6.5 0 0 1 33.5 83" fill="none" stroke="#ffffff" strokeWidth={0.6} />
      <text x={28} y={95.5} textAnchor="middle" fontSize={3.4} fontWeight={700} fill="#ffffff">GAIN</text>
      <circle cx={28} cy={86} r={3.6} fill="#dc2626" stroke="#7f1d1d" strokeWidth={0.5} />
      <line x1={28} y1={83.4} x2={28} y2={86} stroke="#fecaca" strokeWidth={0.9} transform={`rotate(${potAngle} 28 86)`} />
      {/* esquema: entrada, amplificador i sortida (el senyal baixa) */}
      <rect x={14} y={101} width={28} height={dip ? 58 : 84} fill="none" stroke="#e5f5ea" strokeWidth={0.6} strokeDasharray="2 1.4" />
      <path d="M 24 105 h 8 v 6 h -8 Z M 28 107 v 6" fill="none" stroke="#ffffff" strokeWidth={0.7} />
      <path d={dip ? 'M 21 122 L 35 122 L 28 136 Z' : 'M 21 130 L 35 130 L 28 146 Z'} fill="none" stroke="#ffffff" strokeWidth={0.8} />
      <path
        d={dip ? 'M 24 147 h 8 v 6 h -8 Z M 28 145 v 4' : 'M 24 173 h 8 v 6 h -8 Z M 28 171 v 4'}
        fill="none"
        stroke="#ffffff"
        strokeWidth={0.7}
      />
      {dip && (
        <g>
          <text x={28} y={166} textAnchor="middle" fontSize={3.2} fill="#ffffff">Channel</text>
          <rect x={16} y={168} width={24} height={20} rx={0.8} fill="#dc2626" stroke="#7f1d1d" strokeWidth={0.5} />
          {Array.from({ length: 6 }, (_, i) => (
            <rect
              key={i}
              x={17.6 + i * 3.6}
              y={(settings?.channel ?? 0) & (1 << i) ? 170 : 178}
              width={2.4}
              height={8}
              fill="#f8fafc"
            />
          ))}
        </g>
      )}
      {/* LED d'alimentació «+24» (l'alimentació arriba per la base del suport) */}
      <circle cx={28} cy={198} r={2.4} fill={powered ? '#4ade80' : '#14532d'} stroke="#0b3d20" strokeWidth={0.5} />
      <text x={28} y={208} textAnchor="middle" fontSize={4} fontWeight={700} fill="#ffffff">
        {dip ? 'ON' : '+24'}
      </text>
      <Seal2DD x={15} y={216} />
      <IkusiLogo cx={19} cy={248} r={5} />
      <text x={26} y={250} fontSize={6.4} fontWeight={800} fill="#ffffff" letterSpacing={0.2}>IKUSI</text>
    </g>
  );
};

// ---------------------------------------------------------------------------
// Font Alcad AS-125 (segons la foto del producte)
// ---------------------------------------------------------------------------
const AlcadAs125Psu: React.FC<{ model: CatalogEquipmentModel; powered: boolean; ids: Ids }> = ({ model, powered, ids }) => {
  const amps =
    model.powerSpecs?.maxOutputCurrentMa !== undefined
      ? `${(model.powerSpecs.maxOutputCurrentMa / 1000).toLocaleString('en-US')} A`
      : '';
  return (
    <g>
      {/* escaire inferior de fixació i cable de xarxa */}
      <path d="M 64 284 C 64 292 66 296 68 300" stroke="#111111" strokeWidth={4} fill="none" strokeLinecap="round" />
      <rect x={10} y={276} width={62} height={14} rx={1} fill={`url(#${ids.metal})`} stroke="#6b7280" strokeWidth={0.6} />
      <rect x={14} y={279} width={14} height={9} rx={1} fill={`url(#${ids.metal})`} stroke="#4b5563" strokeWidth={0.5} />
      <circle cx={21} cy={283.5} r={2.6} fill="#9ca3af" stroke="#4b5563" strokeWidth={0.5} />
      {/* pestanyes metàl·liques del lateral dret */}
      {[30, 132, 220, 262].map((y) => (
        <rect key={y} x={84} y={y} width={4} height={9} rx={1} fill="#9ca3af" stroke="#6b7280" strokeWidth={0.4} />
      ))}
      {/* cos */}
      <rect x={0.5} y={0.5} width={85} height={277} rx={2} fill="#e5e7e2" stroke="#9ca3af" strokeWidth={0.8} />
      <rect x={4} y={3} width={78} height={272} fill="#e9eae6" stroke="#c4c7c1" strokeWidth={0.4} />
      <text x={42} y={19} textAnchor="middle" fontSize={7} fontWeight={800} fill="#1f2937">
        {model.commercialName ?? shortRef(model.reference)}
      </text>
      {/* taula V / I */}
      <rect x={20} y={76} width={44} height={17} fill="none" stroke="#1f2937" strokeWidth={0.6} />
      <line x1={42} y1={76} x2={42} y2={93} stroke="#1f2937" strokeWidth={0.6} />
      <line x1={20} y1={84.5} x2={64} y2={84.5} stroke="#1f2937" strokeWidth={0.6} />
      <text x={31} y={82.5} textAnchor="middle" fontSize={4.4} fontWeight={700} fill="#1f2937">V ⎓</text>
      <text x={53} y={82.5} textAnchor="middle" fontSize={4.4} fontWeight={700} fill="#1f2937">I ⎓</text>
      <text x={31} y={91} textAnchor="middle" fontSize={4.4} fontWeight={800} fill="#1f2937">24 V</text>
      <text x={53} y={91} textAnchor="middle" fontSize={4.4} fontWeight={800} fill="#1f2937">{amps}</text>
      <circle cx={52} cy={106} r={1.8} fill={powered ? '#22c55e' : '#14532d'} stroke="#374151" strokeWidth={0.4} />
      {/* BUS: dues sortides de 24 V i connector pla */}
      <rect x={17} y={125} width={22} height={32} fill="none" stroke="#1f2937" strokeWidth={0.6} />
      <line x1={28} y1={125} x2={28} y2={148} stroke="#1f2937" strokeWidth={0.6} />
      <line x1={17} y1={137} x2={39} y2={137} stroke="#1f2937" strokeWidth={0.6} />
      <line x1={17} y1={148} x2={39} y2={148} stroke="#1f2937" strokeWidth={0.6} />
      <text x={22.5} y={145} textAnchor="middle" fontSize={3.2} fontWeight={800} fill="#1f2937">24 V</text>
      <text x={33.5} y={145} textAnchor="middle" fontSize={3.2} fontWeight={800} fill="#1f2937">24 V</text>
      <text x={28} y={155} textAnchor="middle" fontSize={3.6} fontWeight={800} fill="#1f2937">BUS</text>
      <rect x={44} y={124} width={20} height={34} rx={1} fill="#111111" stroke="#000" strokeWidth={0.5} />
      {Array.from({ length: 10 }, (_, i) => (
        <rect key={i} x={50 + (i % 2) * 5} y={128 + Math.floor(i / 2) * 5.6} width={2.4} height={2.4} fill="#3f3f46" />
      ))}
      <text x={70} y={141} fontSize={3.4} fill="#1f2937" transform="rotate(-90 70 141)" textAnchor="middle">
        Made in Spain
      </text>
      {/* panell blau inferior */}
      <rect x={4} y={160} width={78} height={115} fill={ALCAD_BLUE} />
      {/* símbol d'Alcad: dos triangles enfrontats */}
      <path d="M 22 177 L 22 185 L 27.2 181 Z M 33 177 L 33 185 L 27.8 181 Z" fill="none" stroke="#ffffff" strokeWidth={1} strokeLinejoin="round" />
      <text x={36} y={185} fontSize={9} fontWeight={800} fill="#ffffff" letterSpacing={0.3}>ALCAD</text>
      <rect x={22} y={201} width={42} height={44} rx={2} fill="none" stroke="#ffffff" strokeWidth={0.7} />
      <text x={43} y={209} textAnchor="middle" fontSize={4} fontWeight={700} fill="#ffffff">230V~ ±15%</text>
      <text x={43} y={216} textAnchor="middle" fontSize={4} fontWeight={700} fill="#ffffff">230V~ +10/−18%</text>
      <text x={43} y={223} textAnchor="middle" fontSize={4} fontWeight={700} fill="#ffffff">50/60Hz</text>
      <rect x={26} y={229} width={7} height={7} fill="none" stroke="#ffffff" strokeWidth={0.6} />
      <rect x={28} y={231} width={3} height={3} fill="none" stroke="#ffffff" strokeWidth={0.5} />
      <text x={42} y={236} textAnchor="middle" fontSize={8} fontWeight={600} fill="#ffffff">CE</text>
      <path d="M 52 229 L 59 237 M 59 229 L 52 237" stroke="#ffffff" strokeWidth={0.6} />
      {/* fusible */}
      <path d="M 22 252 h 12" stroke="#ffffff" strokeWidth={0.6} />
      <rect x={25} y={250} width={6} height={4} fill="none" stroke="#ffffff" strokeWidth={0.6} />
      <text x={28} y={261} textAnchor="middle" fontSize={4} fontWeight={700} fill="#ffffff" letterSpacing={0.6}>F5AL</text>
      <circle cx={55} cy={255} r={9.5} fill="#0a0a0a" stroke="#1e3a8a" strokeWidth={0.6} />
    </g>
  );
};

// ---------------------------------------------------------------------------
// Font Fagor SPS 523 (sèrie NEXUM), segons la foto del producte
// ---------------------------------------------------------------------------
const FagorSpsPsu: React.FC<{ model: CatalogEquipmentModel; powered: boolean; ids: Ids }> = ({ model, powered, ids }) => {
  const amps =
    model.powerSpecs?.maxOutputCurrentMa !== undefined
      ? `${(model.powerSpecs.maxOutputCurrentMa / 1000).toLocaleString('en-US')}A`
      : '';
  return (
    <g>
      {/* cable de xarxa */}
      <path d="M 18 290 C 18 296 17 298 16 300" stroke="#111111" strokeWidth={4} fill="none" strokeLinecap="round" />
      {/* xassís d'acer galvanitzat */}
      <rect x={0.5} y={0.5} width={91} height={291} rx={1.5} fill="#b9bdc2" stroke="#6b7280" strokeWidth={0.8} />
      {/* etiqueta blanca amb la banda vermella */}
      <rect x={2} y={2} width={88} height={92} fill="#f4f4f2" stroke="#c4c7c1" strokeWidth={0.4} />
      <path d="M 90 34 C 66 34 50 42 44 56 L 62 56 L 40 66 L 42 76 L 70 76 L 54 84 L 90 84 Z" fill="#d81e2a" />
      <path d="M 44 56 L 90 56 M 42 76 L 90 76" stroke="#d81e2a" strokeWidth={0.5} />
      <text x={6} y={9} fontSize={5} fill="#1f2937">serie</text>
      <text x={6} y={16} fontSize={8} fontWeight={800} fill="#d81e2a" letterSpacing={-0.3}>nexum</text>
      <text x={6} y={22.5} fontSize={5.6} fill="#1f2937">digital</text>
      <text x={64} y={11} textAnchor="middle" fontSize={7} fontWeight={800} fill="#4b5563">FAGOR</text>
      <circle cx={82} cy={8.6} r={4} fill="#e30613" />
      <path d="M 79.4 7.3 H 84.4 M 79.4 9.1 H 83.5 M 79.4 10.9 H 82.6" stroke="#ffffff" strokeWidth={0.8} />
      <text x={34} y={20} fontSize={4} fill="#1f2937">V = 24V</text>
      <text x={34} y={25} fontSize={4} fill="#1f2937">I = {amps}</text>
      <rect x={60} y={18} width={8} height={8} fill="none" stroke="#1f2937" strokeWidth={0.5} />
      <path d="M 72 26 L 76 18 L 80 26 Z" fill="none" stroke="#1f2937" strokeWidth={0.5} />
      <circle cx={28} cy={48} r={2.6} fill={powered ? '#a3e635' : '#9ca3af'} stroke="#6b7280" strokeWidth={0.4} />
      <text x={60} y={62} fontSize={4} fill="#ffffff">~50/60Hz 98 VA</text>
      <text x={60} y={68} fontSize={4} fill="#ffffff">198-253 Vac</text>
      <text x={6} y={86} fontSize={3.8} fill="#1f2937">+24 V</text>
      <rect x={20} y={75} width={10} height={20} rx={1} fill="#111111" stroke="#000" strokeWidth={0.5} />
      <rect x={22.5} y={78} width={5} height={14} fill="#27272a" />
      <text x={72} y={92} textAnchor="middle" fontSize={8} fontWeight={800} fill="#7f1d1d">
        {model.commercialName ?? shortRef(model.reference)}
      </text>
      {/* dissipador d'alumini amb aletes verticals */}
      <rect x={2} y={96} width={88} height={194} fill={`url(#${ids.plate})`} stroke="#9ca3af" strokeWidth={0.4} />
      {Array.from({ length: 11 }, (_, i) => (
        <g key={i}>
          <rect x={6 + i * 7.6} y={98} width={3.4} height={190} rx={1.2} fill="#d4d6d9" stroke="#8a8f96" strokeWidth={0.4} />
          <line x1={7} y1={100} x2={7} y2={286} transform={`translate(${i * 7.6} 0)`} stroke="#f8fafc" strokeWidth={0.6} />
        </g>
      ))}
    </g>
  );
};

// ---------------------------------------------------------------------------
// Font Ikusi SZB-214 (ref. 2250), segons la foto de la capçalera SZB
// ---------------------------------------------------------------------------
const IkusiSzbPsu: React.FC<{ model: CatalogEquipmentModel; powered: boolean }> = ({ model, powered }) => {
  const commercial = model.commercialName ?? shortRef(model.reference);
  const number = commercial.replace(/^SZB\s*[-+]?\s*/i, '');
  const amps =
    model.powerSpecs?.maxOutputCurrentMa !== undefined
      ? `${(model.powerSpecs.maxOutputCurrentMa / 1000).toLocaleString('en-US')} A`
      : '';
  return (
    <g>
      <rect x={0.5} y={14} width={77} height={272} rx={2} fill="#f3f4f2" stroke="#9ca3af" strokeWidth={0.8} />
      <rect x={2.5} y={14} width={2} height={272} fill="#ffffff" />
      <rect x={73} y={14} width={3} height={272} fill="#d4d6d3" />
      <text x={39} y={34} textAnchor="middle" fontSize={11} fontWeight={800} fill="#1f2937">SZB</text>
      <line x1={26} y1={38} x2={52} y2={38} stroke="#1f2937" strokeWidth={0.5} />
      <text x={39} y={49} textAnchor="middle" fontSize={9} fill="#1f2937">{number}</text>
      <circle cx={33} cy={72} r={2.6} fill={powered ? '#22c55e' : '#14532d'} stroke="#166534" strokeWidth={0.5} />
      <text x={38} y={74} fontSize={4.8} fontWeight={700} fill="#1f2937">ON</text>
      <IkusiLogo cx={39} cy={100} r={9} />
      <text x={39} y={118} textAnchor="middle" fontSize={7} fontWeight={800} fill="#1f2937" letterSpacing={0.3}>IKUSI</text>
      <text x={39} y={124} textAnchor="middle" fontSize={3.6} fill="#239a4f">velatia</text>
      <text x={10} y={140} fontSize={4.6} fontWeight={800} fill="#1f2937">POWER SUPPLY</text>
      <text x={10} y={148} fontSize={3.8} fill="#1f2937">V in: 100-240 V</text>
      <text x={10} y={154} fontSize={3.8} fill="#1f2937">~50-60 Hz</text>
      <text x={10} y={160} fontSize={3.8} fill="#1f2937">V out: +24 Vdc</text>
      <text x={10} y={166} fontSize={3.8} fill="#1f2937">I₀ max: {amps}</text>
      {[10, 20, 30, 40].map((x) => (
        <rect key={x} x={x} y={172} width={7} height={7} fill="none" stroke="#1f2937" strokeWidth={0.5} />
      ))}
      {/* franges verdes inferiors */}
      <path d="M 2.5 222 L 40 204 L 40 214 L 2.5 232 Z" fill="#239a4f" />
      <path d="M 2.5 240 L 52 216 L 52 228 L 2.5 252 Z" fill="#239a4f" />
      <path d="M 2.5 260 L 64 230 L 64 244 L 2.5 274 Z" fill="#239a4f" />
    </g>
  );
};

const IKUSI_THEME: MonoTheme = {
  body: '#cfd4da',
  bodyEdge: '#6b7280',
  panel: '#e3e6ea',
  band: '#00529b',
  bandText: '#ffffff',
  text: '#1f2937',
  brand: '#00529b',
  bandLabel: 'SZB',
  light: true,
};

const DIDACTIC_THEME: MonoTheme = {
  body: '#2f3b45',
  bodyEdge: '#111827',
  panel: '#3a4752',
  band: '#14b8a6',
  bandText: '#042f2e',
  text: '#e5e7eb',
  brand: '#5eead4',
  bandLabel: 'MONO',
  light: false,
};

// ---------------------------------------------------------------------------
// Fonts d'alimentació
// ---------------------------------------------------------------------------
const TelevesT12Psu: React.FC<{ model: CatalogEquipmentModel; powered: boolean; ids: Ids }> = ({
  model,
  powered,
  ids,
}) => (
  <g>
    <rect x={0} y={0} width={104} height={300} rx={4} fill={`url(#${ids.body})`} stroke="#050506" strokeWidth={1} />
    <rect x={4.5} y={13} width={95} height={274} rx={1.5} fill="#232326" stroke="#38383c" strokeWidth={0.6} />
    <rect x={6} y={17} width={92} height={20} fill="#f39200" />
    <text x={52} y={32} textAnchor="middle" fontSize={14} fontWeight={800} fill="#1a1a1a" letterSpacing={-0.6}>
      T.12
    </text>
    <rect x={14} y={50} width={76} height={46} rx={1} fill={`url(#${ids.plate})`} stroke="#9ca3af" strokeWidth={0.5} />
    <rect x={16} y={52} width={72} height={9} fill="#0b0b0c" />
    <text x={52} y={59} textAnchor="middle" fontSize={6.2} fontWeight={800} fill="#fff">
      POWER SUPPLY
    </text>
    <text x={52} y={72} textAnchor="middle" fontSize={8} fontWeight={700} fill="#111827">
      24 V ⎓
    </text>
    <text x={52} y={82} textAnchor="middle" fontSize={6.4} fill="#111827">
      {model.powerSpecs?.maxOutputCurrentMa !== undefined
        ? `${(model.powerSpecs.maxOutputCurrentMa / 1000).toLocaleString('ca-ES')} A`
        : ''}
    </text>
    <text x={52} y={92} textAnchor="middle" fontSize={5.6} fill="#111827">
      {shortRef(model.reference)}
    </text>
    <circle cx={30} cy={114} r={3} fill={powered ? '#22c55e' : '#4b5563'} stroke="#111827" strokeWidth={0.5} />
    <text x={37} y={116} fontSize={5} fontWeight={700} fill="#e5e7eb">
      ON
    </text>
    {Array.from({ length: 6 }, (_, row) =>
      Array.from({ length: 10 }, (_, col) => (
        <rect key={`v-${row}-${col}`} x={18 + col * 7} y={128 + row * 7} width={3} height={3} fill="#4a4a50" />
      )),
    )}
    <text x={52} y={182} textAnchor="middle" fontSize={4.4} fontWeight={700} fill="#e5e7eb">
      PWR OUT
    </text>
    <PwrHeader x={44} y={188} vertical={false} />
    <PwrHeader x={22} y={188} vertical={false} />
    <PwrHeader x={66} y={188} vertical={false} />
    {/* entrada de xarxa */}
    <rect x={36} y={222} width={32} height={22} rx={3} fill="#0b0b0c" stroke="#52525b" strokeWidth={0.7} />
    <rect x={43} y={229} width={3} height={8} rx={0.6} fill="#a1a1aa" />
    <rect x={58} y={229} width={3} height={8} rx={0.6} fill="#a1a1aa" />
    <text x={52} y={252} textAnchor="middle" fontSize={5} fontWeight={700} fill="#e5e7eb">
      230 V~ 50 Hz
    </text>
    <text x={52} y={272} textAnchor="middle" fontSize={8.6} fontWeight={800} fill="#f3f4f6">
      Televes
    </text>
  </g>
);

const GenericPsu: React.FC<{ model: CatalogEquipmentModel; powered: boolean; ids: Ids }> = ({
  model,
  powered,
  ids,
}) => {
  const isAlcad = model.manufacturer === 'Alcad';
  const accent = isAlcad ? '#c8102e' : '#14b8a6';
  return (
    <g>
      <rect x={0} y={0} width={96} height={190} rx={5} fill={`url(#${ids.body})`} stroke="#6b7280" strokeWidth={1} />
      <Screw cx={8} cy={8} />
      <Screw cx={88} cy={8} />
      <Screw cx={8} cy={182} />
      <Screw cx={88} cy={182} />
      <rect x={12} y={16} width={72} height={14} rx={1} fill={accent} />
      <text x={48} y={26} textAnchor="middle" fontSize={8} fontWeight={800} fill="#fff">
        {isAlcad ? 'ALCAD' : 'DIDÀCTIC'}
      </text>
      <text x={48} y={44} textAnchor="middle" fontSize={7.5} fontWeight={700} fill="#1f2937">
        FONT 24 V ⎓
      </text>
      <text x={48} y={54} textAnchor="middle" fontSize={5.6} fill="#374151">
        {shortRef(model.reference)}
        {model.powerSpecs?.maxOutputCurrentMa !== undefined
          ? ` · ${model.powerSpecs.maxOutputCurrentMa} mA`
          : ''}
      </text>
      {Array.from({ length: 7 }, (_, i) => (
        <rect key={`s-${i}`} x={18} y={64 + i * 6} width={60} height={2.6} rx={1.3} fill="#9ca3af" />
      ))}
      <circle cx={28} cy={116} r={3} fill={powered ? '#22c55e' : '#6b7280'} stroke="#111827" strokeWidth={0.5} />
      <text x={35} y={118} fontSize={5} fontWeight={700} fill="#1f2937">
        ON
      </text>
      <text x={48} y={132} textAnchor="middle" fontSize={4.4} fontWeight={700} fill="#1f2937">
        SORTIDA 24 V
      </text>
      <PwrHeader x={40} y={137.5} vertical={false} light />
      <rect x={34} y={156} width={28} height={18} rx={3} fill="#1f2937" />
      <rect x={40} y={161} width={3} height={8} rx={0.6} fill="#a1a1aa" />
      <rect x={53} y={161} width={3} height={8} rx={0.6} fill="#a1a1aa" />
    </g>
  );
};

// ---------------------------------------------------------------------------
// Antena UHF (vista lateral)
// ---------------------------------------------------------------------------
const AntennaYagi: React.FC<{ model: CatalogEquipmentModel; ids: Ids }> = ({ model, ids }) => {
  const accent =
    model.manufacturer === 'Televés' ? '#f39200' : model.manufacturer === 'Ikusi' ? '#00529b' : '#c8102e';
  return (
    <g>
      <rect x={0} y={0} width={180} height={96} rx={6} fill="#eef2f6" stroke="#cbd5e1" strokeWidth={0.8} />
      {/* pal */}
      <rect x={22} y={4} width={7} height={88} rx={1.5} fill={`url(#${ids.zamak})`} stroke="#4b5563" strokeWidth={0.6} />
      {/* reflector */}
      {Array.from({ length: 7 }, (_, i) => (
        <line key={`r-${i}`} x1={36} y1={12 + i * 9.5} x2={44} y2={12 + i * 9.5} stroke="#374151" strokeWidth={1.4} />
      ))}
      <line x1={40} y1={10} x2={40} y2={70} stroke="#1f2937" strokeWidth={1.6} />
      {/* boom */}
      <rect x={18} y={38} width={156} height={5} rx={1.5} fill={`url(#${ids.zamak})`} stroke="#4b5563" strokeWidth={0.6} />
      {/* directors */}
      {[70, 84, 98, 112, 126, 140, 154, 166].map((x, i) => (
        <line
          key={`d-${x}`}
          x1={x}
          y1={20 + i * 1.6}
          x2={x}
          y2={61 - i * 1.6}
          stroke="#1f2937"
          strokeWidth={1.6}
          strokeLinecap="round"
        />
      ))}
      {/* caixa del dipol amb connector */}
      <rect x={44} y={30} width={18} height={22} rx={2.5} fill={accent} stroke="#1f2937" strokeWidth={0.7} />
      <line x1={53} y1={16} x2={53} y2={30} stroke="#1f2937" strokeWidth={1.8} />
      <line x1={53} y1={52} x2={53} y2={66} stroke="#1f2937" strokeWidth={1.8} />
      <rect x={49} y={66} width={8} height={6} fill={`url(#${ids.zamak})`} stroke="#4b5563" strokeWidth={0.5} />
      <FConnector cx={52} cy={78} r={6} ids={ids} />
      <text x={118} y={78} textAnchor="middle" fontSize={7} fontWeight={700} fill="#334155">
        {model.manufacturer} {shortRef(model.reference)}
      </text>
      <text x={118} y={88} textAnchor="middle" fontSize={5.6} fill="#64748b">
        {model.rfSpecs.gainDbi !== undefined ? `UHF · ${model.rfSpecs.gainDbi} dBi` : 'UHF'}
      </text>
    </g>
  );
};

// ---------------------------------------------------------------------------
// Antenes de ràdio (FM, DAB) i parabòlica
// ---------------------------------------------------------------------------
const AntennaCaption: React.FC<{ model: CatalogEquipmentModel; x: number; y: number; band: string }> = ({
  model,
  x,
  y,
  band,
}) => (
  <>
    <text x={x} y={y} textAnchor="middle" fontSize={6.6} fontWeight={700} fill="#334155">
      {model.manufacturer} {shortRef(model.reference)}
    </text>
    <text x={x} y={y + 9} textAnchor="middle" fontSize={5.4} fill="#64748b">
      {band}
      {model.rfSpecs.gainDbi !== undefined ? ` · ${String(model.rfSpecs.gainDbi).replace('.', ',')} dBi` : ''}
    </text>
  </>
);

/** Dipol circular de FM (Televés 1201) vist de cara, amb la caixa del balun. */
const AntennaFm: React.FC<{ model: CatalogEquipmentModel; ids: Ids }> = ({ ids }) => (
  <g>
    <rect x={0} y={0} width={120} height={120} rx={6} fill="#eef2f6" stroke="#cbd5e1" strokeWidth={0.8} />
    <rect x={57} y={4} width={6} height={112} rx={1.5} fill={`url(#${ids.zamak})`} stroke="#4b5563" strokeWidth={0.6} />
    <path d="M 52 60 A 36 30 0 1 1 68 60" fill="none" stroke="#1f2937" strokeWidth={3.2} strokeLinecap="round" />
    <path d="M 52 60 A 36 30 0 1 1 68 60" fill="none" stroke="#9ca3af" strokeWidth={1} strokeLinecap="round" />
    <rect x={49} y={56} width={22} height={18} rx={2.5} fill="#f39200" stroke="#1f2937" strokeWidth={0.7} />
    <text x={60} y={68} textAnchor="middle" fontSize={6} fontWeight={800} fill="#1f2937">
      FM
    </text>
    <rect x={56} y={74} width={8} height={20} fill={`url(#${ids.zamak})`} stroke="#4b5563" strokeWidth={0.5} />
    <FConnector cx={60} cy={104} r={6} ids={ids} />
  </g>
);

/** Antena directiva DAB de 3 elements (polarització vertical). */
const AntennaDab: React.FC<{ model: CatalogEquipmentModel; ids: Ids }> = ({ model, ids }) => (
  <g>
    <rect x={0} y={0} width={150} height={110} rx={6} fill="#eef2f6" stroke="#cbd5e1" strokeWidth={0.8} />
    <rect x={18} y={4} width={7} height={102} rx={1.5} fill={`url(#${ids.zamak})`} stroke="#4b5563" strokeWidth={0.6} />
    <rect x={14} y={46} width={126} height={5} rx={1.5} fill={`url(#${ids.zamak})`} stroke="#4b5563" strokeWidth={0.6} />
    {/* reflector, dipol i director (elements verticals) */}
    <line x1={34} y1={12} x2={34} y2={86} stroke="#1f2937" strokeWidth={2.2} strokeLinecap="round" />
    <line x1={48} y1={18} x2={48} y2={42} stroke="#1f2937" strokeWidth={2.2} strokeLinecap="round" />
    <line x1={48} y1={56} x2={48} y2={80} stroke="#1f2937" strokeWidth={2.2} strokeLinecap="round" />
    <line x1={118} y1={20} x2={118} y2={78} stroke="#1f2937" strokeWidth={2.2} strokeLinecap="round" />
    <rect x={40} y={40} width={16} height={18} rx={2.5} fill="#f39200" stroke="#1f2937" strokeWidth={0.7} />
    <rect x={44} y={80} width={8} height={6} fill={`url(#${ids.zamak})`} stroke="#4b5563" strokeWidth={0.5} />
    <FConnector cx={48} cy={94} r={6} ids={ids} />
    <AntennaCaption model={model} x={100} y={92} band="DAB · banda III" />
  </g>
);

/** Antena omnidireccional combinada FM + DAB (radiant vertical sobre caixa). */
const AntennaFmDab: React.FC<{ model: CatalogEquipmentModel; ids: Ids }> = ({ ids }) => (
  <g>
    <rect x={0} y={0} width={90} height={150} rx={6} fill="#eef2f6" stroke="#cbd5e1" strokeWidth={0.8} />
    <line x1={45} y1={8} x2={45} y2={86} stroke="#111827" strokeWidth={4} strokeLinecap="round" />
    <line x1={45} y1={8} x2={45} y2={86} stroke="#6b7280" strokeWidth={1.2} strokeLinecap="round" />
    {[30, 52].map((y) => (
      <ellipse key={y} cx={45} cy={y} rx={9} ry={3} fill="#1f2937" />
    ))}
    <rect x={30} y={86} width={30} height={26} rx={4} fill="#e5e7eb" stroke="#475569" strokeWidth={0.8} />
    <text x={45} y={97} textAnchor="middle" fontSize={5.6} fontWeight={800} fill="#0f172a">
      FM
    </text>
    <text x={45} y={105} textAnchor="middle" fontSize={5.6} fontWeight={800} fill="#0f172a">
      DAB+
    </text>
    <rect x={41} y={112} width={8} height={12} fill={`url(#${ids.zamak})`} stroke="#4b5563" strokeWidth={0.5} />
    <FConnector cx={45} cy={134} r={6} ids={ids} />
  </g>
);

/** Parabòlica offset amb braç i LNB (vista frontal lleugerament de biaix). */
const AntennaDish: React.FC<{ model: CatalogEquipmentModel; ids: Ids }> = ({ model, ids }) => (
  <g>
    <rect x={0} y={0} width={160} height={170} rx={6} fill="#eef2f6" stroke="#cbd5e1" strokeWidth={0.8} />
    <defs>
      <radialGradient id={`${ids.metal}-dish`} cx="40%" cy="35%" r="70%">
        <stop offset="0%" stopColor="#ffffff" />
        <stop offset="70%" stopColor="#d4d4d8" />
        <stop offset="100%" stopColor="#a1a1aa" />
      </radialGradient>
    </defs>
    {/* pal i suport */}
    <rect x={16} y={60} width={8} height={106} rx={1.5} fill={`url(#${ids.zamak})`} stroke="#4b5563" strokeWidth={0.6} />
    <rect x={20} y={78} width={30} height={8} rx={2} fill="#6b7280" />
    {/* plat el·líptic */}
    <ellipse cx={70} cy={68} rx={50} ry={56} fill={`url(#${ids.metal}-dish)`} stroke="#52525b" strokeWidth={1.2} />
    <ellipse cx={70} cy={68} rx={42} ry={48} fill="none" stroke="rgba(82,82,91,0.25)" strokeWidth={0.8} />
    <text x={70} y={64} textAnchor="middle" fontSize={7.5} fontWeight={800} fill="#f39200">
      Televes
    </text>
    {/* braç de l'LNB */}
    <path d="M 70 120 L 112 104" stroke="#52525b" strokeWidth={4} strokeLinecap="round" />
    {/* LNB: bocina, cos i connector F inferior */}
    <rect x={104} y={86} width={22} height={26} rx={4} fill="#f39200" stroke="#1f2937" strokeWidth={0.8} />
    <ellipse cx={115} cy={86} rx={12} ry={5} fill="#1f2937" />
    <text x={115} y={102} textAnchor="middle" fontSize={5} fontWeight={800} fill="#1f2937">
      LNB
    </text>
    <rect x={114} y={112} width={8} height={4} fill={`url(#${ids.zamak})`} />
    <FConnector cx={118} cy={120} r={6} ids={ids} />
    <AntennaCaption model={model} x={80} y={146} band="Satèl·lit · FI 950–2150 MHz" />
  </g>
);

// ---------------------------------------------------------------------------
// Passius
// ---------------------------------------------------------------------------
const Load75: React.FC<{ ids: Ids; iec?: boolean }> = ({ ids, iec = false }) => (
  <g>
    {iec ? (
      // clavilla IEC: màniga cilíndrica moletejada (sense femella hexagonal)
      <rect x={3} y={2} width={16} height={12} rx={1.5} fill={`url(#${ids.cyl})`} stroke="#3f454d" strokeWidth={0.6} />
    ) : (
      <polygon points="3,2 19,2 21,8 19,14 3,14 1,8" fill={`url(#${ids.nut})`} stroke="#3f454d" strokeWidth={0.6} />
    )}
    <rect x={4} y={14} width={14} height={8} fill={`url(#${ids.zamak})`} stroke="#4b5563" strokeWidth={0.5} />
    {[16, 18, 20].map((y) => (
      <line key={y} x1={4} y1={y} x2={18} y2={y} stroke="#6b7280" strokeWidth={0.4} />
    ))}
    <rect x={2.5} y={22} width={17} height={22} rx={3} fill="#1f2937" stroke="#0b0b0c" strokeWidth={0.6} />
    <text x={11} y={31} textAnchor="middle" fontSize={5.6} fontWeight={800} fill="#f3f4f6">
      75
    </text>
    <text x={11} y={38} textAnchor="middle" fontSize={5.6} fontWeight={800} fill="#f3f4f6">
      Ω
    </text>
  </g>
);

const SplitterBox: React.FC<{ model: CatalogEquipmentModel; layout: PhysicalLayout; ids: Ids }> = ({
  model,
  layout,
  ids,
}) => {
  const I = EDGE_BODY_INSET;
  const { width, height } = layout;
  const outs = model.ports.filter((p) => p.role === 'rf' && p.direction === 'out');
  const brand = model.manufacturer === 'DIDÀCTIC' ? 'DIDÀCTIC' : model.manufacturer === 'Televés' ? 'Televes' : model.manufacturer;
  return (
    <g>
      <EdgeConnectors layout={layout} ids={ids} />
      <rect x={2} y={I} width={width - 4} height={height - 2 * I} rx={3} fill={`url(#${ids.zamak})`} stroke="#4b5563" strokeWidth={0.8} />
      <circle cx={8} cy={height / 2} r={2.2} fill="#6b7280" stroke="#374151" strokeWidth={0.5} />
      <circle cx={width - 8} cy={height / 2} r={2.2} fill="#6b7280" stroke="#374151" strokeWidth={0.5} />
      <rect x={14} y={I + 4} width={width - 28} height={height - 2 * I - 8} rx={1.5} fill="#f8fafc" stroke="#cbd5e1" strokeWidth={0.5} />
      <PortGlyph x={width / 2} y={I + 10} />
      <text x={width / 2} y={height / 2 - 1} textAnchor="middle" fontSize={7} fontWeight={800} fill="#111827">
        {brand}
      </text>
      <text x={width / 2} y={height / 2 + 5} textAnchor="middle" fontSize={4.2} fill="#374151">
        Ref. {shortRef(model.reference)}
      </text>
      {outs.map((p, i) => {
        const pt = layout.ports[p.id];
        if (!pt) return null;
        return (
          <g key={p.id}>
            <PortGlyph x={pt.x} y={height - I - 10} output />
            <text x={pt.x + 6} y={height - I - 7} fontSize={4.4} fontWeight={700} fill="#1f2937">
              {i + 1}
            </text>
          </g>
        );
      })}
    </g>
  );
};

/**
 * Mesclador terrestre + SAT vist de front (referència: Televés 740710 / ESW201LTE): cos de
 * zamak amb orelles de fixació, etiqueta blanca i connectors F als cantells superior
 * (entrades) i inferior (sortides).
 */
const MixerMatvSat: React.FC<{ model: CatalogEquipmentModel; layout: PhysicalLayout; ids: Ids }> = ({
  model,
  layout,
  ids,
}) => {
  const I = EDGE_BODY_INSET;
  const { width, height } = layout;
  const twoSat = Boolean(layout.ports.rf_in_sat2);
  const brand = model.manufacturer === 'Televés' ? 'Televes' : model.manufacturer;
  const [lo, hi] = model.rfSpecs.freqRangeMhz;
  const inputs: [string, string][] = twoSat
    ? [['rf_in_sat1', 'SAT/A'], ['rf_in_terr', 'TER'], ['rf_in_sat2', 'SAT/B']]
    : [['rf_in_sat1', 'SAT'], ['rf_in_terr', 'TER']];
  const outputs: [string, string][] = twoSat
    ? [['rf_out_1', 'SAT/A + TER'], ['rf_out_2', 'SAT/B + TER']]
    : [['rf_out_1', 'SAT + TER']];
  const bodyH = height - 2 * I;
  return (
    <g>
      <EdgeConnectors layout={layout} ids={ids} />
      {/* orelles de fixació amb forat */}
      <rect x={2} y={I + bodyH * 0.22} width={width - 4} height={bodyH * 0.56} rx={3} fill={`url(#${ids.zamak})`} stroke="#4b5563" strokeWidth={0.8} />
      <circle cx={7.5} cy={I + bodyH / 2} r={2.8} fill="#4b5563" stroke="#1f2937" strokeWidth={0.5} />
      <circle cx={width - 7.5} cy={I + bodyH / 2} r={2.8} fill="#4b5563" stroke="#1f2937" strokeWidth={0.5} />
      {/* cos */}
      <rect x={13} y={I} width={width - 26} height={bodyH} rx={4} fill={`url(#${ids.zamak})`} stroke="#4b5563" strokeWidth={0.9} />
      {/* etiqueta */}
      <rect x={19} y={I + 5} width={width - 38} height={bodyH - 10} rx={2} fill="#f8fafc" stroke="#cbd5e1" strokeWidth={0.5} />
      {inputs.map(([id, label]) => {
        const pt = layout.ports[id];
        if (!pt) return null;
        return (
          <g key={id}>
            <PortGlyph x={pt.x} y={I + 13} />
            <text x={pt.x} y={I + 24} textAnchor="middle" fontSize={4.6} fontWeight={800} fill="#111827">
              {label}
            </text>
          </g>
        );
      })}
      <text x={width / 2} y={I + 41} textAnchor="middle" fontSize={twoSat ? 15 : 12} fontWeight={800} fill="#111827" letterSpacing={-0.4}>
        {brand}
      </text>
      <text x={23} y={I + 50} fontSize={4.4} fontWeight={800} fill="#111827">
        {twoSat ? 'TER + 2 SAT MIXER' : 'TER + SAT MIXER'}
      </text>
      <text x={width - 23} y={I + 50} textAnchor="end" fontSize={3.9} fill="#111827">
        {lo}-{hi} MHz
      </text>
      <line x1={23} y1={I + 52} x2={width - 23} y2={I + 52} stroke="#111827" strokeWidth={0.5} />
      <text x={23} y={I + 58} fontSize={4.2} fontWeight={800} fill="#111827">
        Ref. {shortRef(model.reference)}
      </text>
      {model.commercialName && (
        <text x={width / 2 + (twoSat ? 0 : 8)} y={I + 58} fontSize={4} fill="#374151">
          {model.commercialName}
        </text>
      )}
      {outputs.map(([id, label]) => {
        const pt = layout.ports[id];
        if (!pt) return null;
        return (
          <g key={id}>
            <text x={pt.x} y={I + 66} textAnchor="middle" fontSize={4.2} fontWeight={800} fill="#111827">
              {label}
            </text>
            <PortGlyph x={pt.x} y={I + 73} output />
          </g>
        );
      })}
      {twoSat && (
        <text x={width / 2} y={I + 74} textAnchor="middle" fontSize={8} fontWeight={600} fill="#111827">
          CE
        </text>
      )}
    </g>
  );
};

const Televes5363Box: React.FC<{
  model: CatalogEquipmentModel;
  settings?: NodeSettings;
  layout: PhysicalLayout;
  ids: Ids;
}> = ({ model, settings, layout, ids }) => (
  <g>
    <EdgeConnectors layout={layout} ids={ids} />
    <rect x={4} y={EDGE_BODY_INSET} width={layout.width - 8} height={layout.height - 2 * EDGE_BODY_INSET} rx={5} fill="#232326" stroke="#09090b" strokeWidth={1} />
    <rect x={10} y={21} width={layout.width - 20} height={layout.height - 42} rx={3} fill={`url(#${ids.zamak})`} stroke="#4b5563" strokeWidth={0.7} />
    <rect x={10} y={21} width={layout.width - 20} height={16} fill="#f39200" />
    <Screw cx={17} cy={104} r={2.2} />
    <Screw cx={layout.width - 17} cy={104} r={2.2} />
    <text x={52} y={32} textAnchor="middle" fontSize={6.2} fontWeight={800} fill="#111827">
      MATV IN
    </text>
    <text x={144} y={32} textAnchor="middle" fontSize={6.2} fontWeight={800} fill="#111827">
      FI SAT IN
    </text>
    <text x={98} y={32} textAnchor="middle" fontSize={7.8} fontWeight={800} fill="#111827">
      T
    </text>
    <text x={54} y={53} textAnchor="middle" fontSize={8.8} fontWeight={800} fill="#111827">
      Televes 5363
    </text>
    <text x={54} y={64} textAnchor="middle" fontSize={5.5} fontWeight={700} fill="#374151">
      MiniKom F · FI 950–2150
    </text>
    <text x={54} y={74} textAnchor="middle" fontSize={5.2} fill="#4b5563">
      MATV −1,5 dB · 230 V~
    </text>
    <GainPot cx={142} cy={62} fraction={gainFraction(model, settings)} ids={ids} light />
    <text x={142} y={78} textAnchor="middle" fontSize={5.2} fontWeight={700} fill="#111827">
      FI {settings?.gainDb ?? model.rfSpecs.nominalGainDb ?? 48} dB
    </text>
    <circle cx={24} cy={90} r={2.6} fill="#22c55e" stroke="#111827" strokeWidth={0.5} />
    <text x={32} y={92} fontSize={4.8} fontWeight={700} fill="#1f2937">
      ON
    </text>
    <text x={98} y={106} textAnchor="middle" fontSize={6} fontWeight={800} fill="#111827">
      OUT (MATV + FI)
    </text>
  </g>
);

function brandAccent(manufacturer: string): string {
  switch (manufacturer) {
    case 'Televés':
      return '#f39200';
    case 'Alcad':
      return '#c8102e';
    case 'Satélite Rover':
      return '#0284c7';
    case 'Fagor':
      return '#dc2626';
    case 'Ikusi':
      return '#00529b';
    default:
      return '#14b8a6';
  }
}

function shortInputLabel(portId: string): string {
  if (portId === 'rf_in_fm') return 'FM';
  if (portId === 'rf_in_vhf') return 'VHF';
  if (portId === 'rf_in_sat') return 'SAT';
  if (portId === 'rf_in_uhf') return 'UHF';
  if (portId.startsWith('rf_in_uhf')) return `U${portId.slice('rf_in_uhf'.length)}`;
  return 'IN';
}

const BroadbandAmpBox: React.FC<{
  model: CatalogEquipmentModel;
  settings?: NodeSettings;
  layout: PhysicalLayout;
  ids: Ids;
}> = ({ model, settings, layout, ids }) => {
  const accent = brandAccent(model.manufacturer);
  const inPorts = model.ports.filter((p) => p.role === 'rf' && p.direction === 'in');
  const outPorts = model.ports.filter((p) => p.role === 'rf' && p.direction === 'out');
  const gain = settings?.gainDb ?? model.rfSpecs.nominalGainDb ?? 36;
  return (
    <g>
      <EdgeConnectors layout={layout} ids={ids} />
      <rect x={4} y={EDGE_BODY_INSET} width={layout.width - 8} height={layout.height - 2 * EDGE_BODY_INSET} rx={5} fill="#26272b" stroke="#0b0b0c" strokeWidth={1} />
      <rect x={10} y={21} width={layout.width - 20} height={layout.height - 42} rx={3} fill={`url(#${ids.zamak})`} stroke="#4b5563" strokeWidth={0.7} />
      <rect x={10} y={21} width={layout.width - 20} height={16} fill={accent} />
      {inPorts.map((p) => {
        const pt = layout.ports[p.id];
        if (!pt) return null;
        return (
          <text key={p.id} x={pt.x} y={32} textAnchor="middle" fontSize={5.8} fontWeight={800} fill="#ffffff">
            {shortInputLabel(p.id)}
          </text>
        );
      })}
      <text x={58} y={54} textAnchor="middle" fontSize={8} fontWeight={800} fill="#111827">
        {model.manufacturer}
      </text>
      <text x={58} y={65} textAnchor="middle" fontSize={6} fontWeight={700} fill="#374151">
        {shortRef(model.reference)} · LTE700
      </text>
      <text x={58} y={76} textAnchor="middle" fontSize={5.4} fill="#4b5563">
        470–694 MHz · ≤{model.rfSpecs.maxOutputDbuv ?? 116} dBµV
      </text>
      <GainPot cx={136} cy={62} fraction={gainFraction(model, settings)} ids={ids} light />
      <text x={136} y={78} textAnchor="middle" fontSize={5.4} fontWeight={800} fill="#111827">
        {gain.toFixed(1)} dB
      </text>
      <circle cx={24} cy={96} r={2.6} fill="#22c55e" stroke="#111827" strokeWidth={0.5} />
      <text x={32} y={98} fontSize={4.8} fontWeight={700} fill="#1f2937">
        ON 230V~
      </text>
      {outPorts.map((p, idx) => {
        const pt = layout.ports[p.id];
        if (!pt) return null;
        return (
          <text key={p.id} x={pt.x} y={layout.height - 25} textAnchor="middle" fontSize={5.8} fontWeight={800} fill="#111827">
            {outPorts.length > 1 ? `OUT ${idx + 1}` : 'OUT'}
          </text>
        );
      })}
    </g>
  );
};

const ProgrammableHeadendBox: React.FC<{
  model: CatalogEquipmentModel;
  settings?: NodeSettings;
  layout: PhysicalLayout;
  ids: Ids;
}> = ({ model, settings, layout, ids }) => {
  const accent = brandAccent(model.manufacturer);
  const inPorts = model.ports.filter((p) => p.role === 'rf' && p.direction === 'in');
  const outPorts = model.ports.filter((p) => p.role === 'rf' && p.direction === 'out');
  const readout =
    settings?.targetOutputDbuv !== undefined
      ? `CAG ${settings.targetOutputDbuv.toFixed(1)} dBµV`
      : `G ${(settings?.gainDb ?? model.rfSpecs.nominalGainDb ?? 55).toFixed(1)} dB`;
  return (
    <g>
      <EdgeConnectors layout={layout} ids={ids} />
      <rect x={4} y={EDGE_BODY_INSET} width={layout.width - 8} height={layout.height - 2 * EDGE_BODY_INSET} rx={6} fill="#18181b" stroke="#09090b" strokeWidth={1.1} />
      <rect x={10} y={21} width={layout.width - 20} height={layout.height - 42} rx={3} fill="#27272a" stroke="#3f3f46" strokeWidth={0.7} />
      <rect x={10} y={21} width={layout.width - 20} height={17} fill={accent} />
      {inPorts.map((p) => {
        const pt = layout.ports[p.id];
        if (!pt) return null;
        return (
          <text key={p.id} x={pt.x} y={33} textAnchor="middle" fontSize={5.6} fontWeight={800} fill="#ffffff">
            {shortInputLabel(p.id)}
          </text>
        );
      })}
      <text x={22} y={54} fontSize={9} fontWeight={800} fill="#f8fafc">
        {model.manufacturer}
      </text>
      <text x={22} y={66} fontSize={6.2} fontWeight={700} fill="#cbd5e1">
        {shortRef(model.reference)} · {model.rfSpecs.filterCount ?? 10} filtres
      </text>
      <text x={22} y={77} fontSize={5.4} fill="#94a3b8">
        470–694 MHz · 5G LTE
      </text>
      {/* pantalla LCD de programació */}
      <rect x={122} y={46} width={90} height={36} rx={3} fill="#0b172a" stroke="#38bdf8" strokeWidth={0.8} />
      <text x={167} y={58} textAnchor="middle" fontSize={5.2} fontWeight={700} fill="#7dd3fc">
        PROGRAMABLE
      </text>
      <text x={167} y={73} textAnchor="middle" fontSize={8.5} fontWeight={800} fill="#38bdf8" fontFamily="monospace">
        {readout}
      </text>
      <circle cx={26} cy={104} r={2.8} fill="#22c55e" stroke="#09090b" strokeWidth={0.5} />
      <text x={34} y={106} fontSize={5} fontWeight={700} fill="#e2e8f0">
        CAG · AUTO 230V~
      </text>
      {outPorts.map((p, idx) => {
        const pt = layout.ports[p.id];
        if (!pt) return null;
        return (
          <text key={p.id} x={pt.x} y={layout.height - 26} textAnchor="middle" fontSize={5.8} fontWeight={800} fill="#e2e8f0">
            {outPorts.length > 1 ? `OUT ${idx + 1}` : 'OUT'}
          </text>
        );
      })}
    </g>
  );
};

const AttenuatorVariable: React.FC<{ model: CatalogEquipmentModel; settings?: NodeSettings; ids: Ids }> = ({
  model,
  settings,
  ids,
}) => {
  const range = model.rfSpecs.variableAttenuationRangeDb ?? [0, 20];
  const att = settings?.attenuationDb ?? range[0];
  const fraction = range[1] === range[0] ? 0 : (att - range[0]) / (range[1] - range[0]);
  return (
    <g>
      <EdgeConnectors layout={getPhysicalLayout(model)} ids={ids} />
      <rect x={EDGE_BODY_INSET} y={4} width={86 - 2 * EDGE_BODY_INSET} height={44} rx={3} fill={`url(#${ids.zamak})`} stroke="#4b5563" strokeWidth={0.8} />
      <GainPot cx={43} cy={24} fraction={fraction} ids={ids} light />
      <text x={43} y={42} textAnchor="middle" fontSize={6} fontWeight={800} fill="#1f2937">
        −{att.toLocaleString('ca-ES')} dB
      </text>
      <text x={43} y={11} textAnchor="middle" fontSize={4.4} fill="#374151">
        {shortRef(model.reference)}
      </text>
    </g>
  );
};

const AttenuatorFixed: React.FC<{ model: CatalogEquipmentModel; ids: Ids }> = ({ model, ids }) => (
  <g>
    <FConnectorSide anchor={getPhysicalLayout(model).ports.rf_in} ids={ids} />
    <rect x={EDGE_BODY_INSET} y={4} width={86 - 2 * EDGE_BODY_INSET} height={20} rx={4} fill={`url(#${ids.zamak})`} stroke="#4b5563" strokeWidth={0.8} />
    {/* extrem mascle: femella hexagonal giratòria vista de perfil */}
    <rect x={86 - EDGE_BODY_INSET} y={6.5} width={12} height={15} rx={0.8} fill={`url(#${ids.nut})`} stroke="#3f454d" strokeWidth={0.6} />
    <line x1={86 - EDGE_BODY_INSET} y1={11.5} x2={86 - EDGE_BODY_INSET + 12} y2={11.5} stroke="#6b7280" strokeWidth={0.45} />
    <line x1={86 - EDGE_BODY_INSET} y1={16.5} x2={86 - EDGE_BODY_INSET + 12} y2={16.5} stroke="#6b7280" strokeWidth={0.45} />
    <line x1={86 - EDGE_BODY_INSET + 12} y1={14} x2={85} y2={14} stroke="#b07a12" strokeWidth={0.9} />
    <text x={43} y={17} textAnchor="middle" fontSize={7} fontWeight={800} fill="#1f2937">
      −{model.rfSpecs.fixedAttenuationDb ?? 0} dB
    </text>
  </g>
);

/**
 * Sortida cap a la xarxa de distribució: tub corrugat que baixa des del RITS per la
 * canalització principal. Hi entren dos cables coaxials (RD 346/2011, xarxa duplicada):
 * cable 1 amb MATV + SAT1 i cable 2 amb MATV + SAT2.
 */
const RitsOutput: React.FC<{ ids: Ids }> = () => {
  const cx = 40;
  const w = 56;
  const ribs: number[] = [];
  for (let y = 30; y < 148; y += 6) ribs.push(y);
  return (
    <g>
      <defs>
        <linearGradient id="rits-corrugated" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#4b5563" />
          <stop offset="35%" stopColor="#9ca3af" />
          <stop offset="65%" stopColor="#6b7280" />
          <stop offset="100%" stopColor="#374151" />
        </linearGradient>
      </defs>
      {/* tub corrugat */}
      <rect x={cx - w / 2} y={20} width={w} height={130} fill="url(#rits-corrugated)" />
      {ribs.map((y) => (
        <path key={y} d={`M ${cx - w / 2} ${y} Q ${cx} ${y + 3} ${cx + w / 2} ${y}`} stroke="#1f2937" strokeWidth={1.3} fill="none" opacity={0.55} />
      ))}
      {/* boca del tub (vista des de dalt, oberta) */}
      <ellipse cx={cx} cy={18} rx={w / 2 + 3} ry={8} fill="#6b7280" stroke="#1f2937" strokeWidth={1} />
      <ellipse cx={cx} cy={18} rx={w / 2 - 3} ry={5} fill="#111827" />
      {/* identificació dels dos cables */}
      <g fontSize={8.5} fontWeight={800}>
        <circle cx={82} cy={30} r={6} fill="#0e7490" />
        <text x={82} y={33} textAnchor="middle" fill="#ffffff">1</text>
        <text x={92} y={33} fill="#0e7490">MATV + SAT1</text>
        <circle cx={82} cy={46} r={6} fill="#7c3aed" />
        <text x={82} y={49} textAnchor="middle" fill="#ffffff">2</text>
        <text x={92} y={49} fill="#7c3aed">MATV + SAT2</text>
      </g>
      <path d="M 32 6 L 32 2 M 48 6 L 48 2" stroke="#94a3b8" strokeWidth={0.8} />
      {/* fletxa cap avall: canalització principal */}
      <path d="M 84 88 L 84 126 M 78 119 L 84 127 L 90 119" stroke="#0e7490" strokeWidth={2} fill="none" />
      <text x={94} y={100} fontSize={7} fontWeight={700} fill="#0e7490">cap a la xarxa</text>
      <text x={94} y={110} fontSize={7} fontWeight={700} fill="#0e7490">de distribució</text>
      <text x={94} y={120} fontSize={6.2} fill="#475569">(canalització principal)</text>
    </g>
  );
};

const GenericBox: React.FC<{ model: CatalogEquipmentModel; layout: PhysicalLayout; ids: Ids }> = ({
  model,
  layout,
  ids,
}) => (
  <g>
    <EdgeConnectors layout={layout} ids={ids} />
    <rect
      x={Object.values(layout.ports).some((p) => p.mount === 'edge' && p.side === 'left') ? EDGE_BODY_INSET : 2}
      y={2}
      width={
        layout.width -
        (Object.values(layout.ports).some((p) => p.mount === 'edge' && p.side === 'left') ? EDGE_BODY_INSET : 2) -
        (Object.values(layout.ports).some((p) => p.mount === 'edge' && p.side === 'right') ? EDGE_BODY_INSET : 2)
      }
      height={layout.height - 4}
      rx={4}
      fill={`url(#${ids.zamak})`}
      stroke="#4b5563"
    />
    {Object.values(layout.ports)
      .filter((p) => p.mount !== 'edge')
      .map((p) => (
        <FConnector key={`${p.x}-${p.y}`} cx={p.x} cy={p.y} r={5.5} ids={ids} />
      ))}
    <text x={layout.width / 2} y={layout.height / 2 + 3} textAnchor="middle" fontSize={8} fontWeight={700} fill="#1f2937">
      {shortRef(model.reference)}
    </text>
  </g>
);

export const PhysicalFaceplate: React.FC<PhysicalFaceplateProps> = ({
  model,
  settings,
  powered = true,
  maxWidth,
  maxHeight,
  className,
}) => {
  const rawId = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const ids: Ids = {
    metal: `fp-metal-${rawId}`,
    nut: `fp-nut-${rawId}`,
    body: `fp-body-${rawId}`,
    plate: `fp-plate-${rawId}`,
    zamak: `fp-zamak-${rawId}`,
    cyl: `fp-cyl-${rawId}`,
  };
  const layout = getPhysicalLayout(model);
  const scale = Math.min(
    1,
    maxWidth !== undefined ? maxWidth / layout.width : 1,
    maxHeight !== undefined ? maxHeight / layout.height : 1,
  );
  const [bodyTop, bodyBottom] =
    layout.kind === 'televes_t12_mono' || layout.kind === 'televes_t12_psu'
      ? ['#1c1c1e', '#0c0c0d']
      : layout.kind === 'ikusi_szb_mono'
        ? [IKUSI_THEME.body, '#a9b0b8']
        : layout.kind === 'generic_mono'
          ? [DIDACTIC_THEME.body, '#1b242b']
          : ['#e5e7eb', '#b8bec6'];

  let content: React.ReactNode;
  switch (layout.kind) {
    case 'televes_t12_mono':
      content = <TelevesT12Mono model={model} settings={settings} ids={ids} />;
      break;
    case 'alcad_zg_mono':
      content = <AlcadZgMono model={model} settings={settings} powered={powered} ids={ids} />;
      break;
    case 'fagor_nex_mono':
      content = <FagorNexMono model={model} settings={settings} powered={powered} ids={ids} />;
      break;
    case 'ikusi_szb_mono':
      content = <IkusiSzbMono model={model} settings={settings} powered={powered} ids={ids} />;
      break;
    case 'generic_mono':
      content = <GenericMono model={model} settings={settings} powered={powered} ids={ids} theme={DIDACTIC_THEME} />;
      break;
    case 'televes_t12_psu':
      content = <TelevesT12Psu model={model} powered={powered} ids={ids} />;
      break;
    case 'generic_psu':
      content = <GenericPsu model={model} powered={powered} ids={ids} />;
      break;
    case 'alcad_as125_psu':
      content = <AlcadAs125Psu model={model} powered={powered} ids={ids} />;
      break;
    case 'fagor_sps_psu':
      content = <FagorSpsPsu model={model} powered={powered} ids={ids} />;
      break;
    case 'ikusi_szb_psu':
      content = <IkusiSzbPsu model={model} powered={powered} />;
      break;
    case 'antenna_yagi':
      content = <AntennaYagi model={model} ids={ids} />;
      break;
    case 'antenna_fm':
      content = <AntennaFm model={model} ids={ids} />;
      break;
    case 'antenna_dab':
      content = <AntennaDab model={model} ids={ids} />;
      break;
    case 'antenna_fm_dab':
      content = <AntennaFmDab model={model} ids={ids} />;
      break;
    case 'antenna_dish':
      content = <AntennaDish model={model} ids={ids} />;
      break;
    case 'load_75':
      content = <Load75 ids={ids} iec={model.ports[0]?.connector === 'IEC_male'} />;
      break;
    case 'splitter':
      content = <SplitterBox model={model} layout={layout} ids={ids} />;
      break;
    case 'mixer_matv_sat':
      content = <MixerMatvSat model={model} layout={layout} ids={ids} />;
      break;
    case 'televes_5363':
      content = <Televes5363Box model={model} settings={settings} layout={layout} ids={ids} />;
      break;
    case 'broadband_amp':
      content = <BroadbandAmpBox model={model} settings={settings} layout={layout} ids={ids} />;
      break;
    case 'programmable_headend':
      content = <ProgrammableHeadendBox model={model} settings={settings} layout={layout} ids={ids} />;
      break;
    case 'attenuator_variable':
      content = <AttenuatorVariable model={model} settings={settings} ids={ids} />;
      break;
    case 'attenuator_fixed':
      content = <AttenuatorFixed model={model} ids={ids} />;
      break;
    case 'rits_output':
      content = <RitsOutput ids={ids} />;
      break;
    default:
      content = <GenericBox model={model} layout={layout} ids={ids} />;
  }

  return (
    <svg
      className={className}
      width={layout.width * scale}
      height={layout.height * scale}
      viewBox={`0 0 ${layout.width} ${layout.height}`}
      role="img"
      aria-label={`${model.nameCa} — vista frontal`}
      data-faceplate={layout.kind}
    >
      <Defs ids={ids} bodyTop={bodyTop} bodyBottom={bodyBottom} />
      {content}
    </svg>
  );
};
