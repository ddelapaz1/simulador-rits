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
    </g>
  );
};

/** Dibuixa de perfil tots els connectors F muntats al cantell de l'equip. */
const EdgeConnectors: React.FC<{ layout: PhysicalLayout; ids: Ids }> = ({ layout, ids }) => (
  <g>
    {Object.entries(layout.ports)
      .filter(([, p]) => p.mount === 'edge')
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
const Load75: React.FC<{ ids: Ids }> = ({ ids }) => (
  <g>
    <polygon points="3,2 19,2 21,8 19,14 3,14 1,8" fill={`url(#${ids.nut})`} stroke="#3f454d" strokeWidth={0.6} />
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
    case 'ikusi_szb_mono':
      content = <GenericMono model={model} settings={settings} powered={powered} ids={ids} theme={IKUSI_THEME} />;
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
      content = <Load75 ids={ids} />;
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
