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
// Antenes UHF (vistes fidels segons les fotos dels fabricants)
// ---------------------------------------------------------------------------
const AntennaYagi: React.FC<{ model: CatalogEquipmentModel; ids: Ids }> = ({ model, ids }) => {
  const caption = (
    <>
      <text x={122} y={78} textAnchor="middle" fontSize={6.8} fontWeight={700} fill="#334155">
        {model.manufacturer} {shortRef(model.reference)}
      </text>
      <text x={122} y={88} textAnchor="middle" fontSize={5.4} fill="#64748b">
        {model.rfSpecs.gainDbi !== undefined ? `UHF · ${model.rfSpecs.gainDbi} dBi` : 'UHF'}
      </text>
    </>
  );

  // Televés 149922 — DAT BOSS LTE (triple boom + reflector gris + dipol taronja aerodinàmic)
  if (model.id === 'televes-149922-off') {
    return (
      <g>
        <rect x={0} y={0} width={180} height={96} rx={6} fill="#eef2f6" stroke="#cbd5e1" strokeWidth={0.8} />
        <rect x={16} y={4} width={6} height={88} rx={1.5} fill={`url(#${ids.zamak})`} stroke="#4b5563" strokeWidth={0.6} />
        {/* reflector dièdric gris */}
        <path d="M 24 10 L 42 22 L 42 40 L 24 38 Z" fill="none" stroke="#9ca3af" strokeWidth={1.6} />
        <path d="M 24 44 L 42 42 L 42 60 L 24 72 Z" fill="none" stroke="#9ca3af" strokeWidth={1.6} />
        {[16, 23, 30, 50, 57, 64].map((y) => (
          <line key={y} x1={25} y1={y} x2={41} y2={y + (y < 40 ? 5 : -5)} stroke="#6b7280" strokeWidth={0.9} />
        ))}
        {/* 3 booms (superior, central, inferior) + pont gris */}
        <line x1={58} y1={39} x2={166} y2={16} stroke="#9ca3af" strokeWidth={2.2} />
        <line x1={58} y1={41} x2={168} y2={38} stroke="#6b7280" strokeWidth={2.4} />
        <line x1={58} y1={43} x2={156} y2={58} stroke="#9ca3af" strokeWidth={2.2} />
        {[82, 98, 114, 144, 158].map((x, i) => (
          <g key={x} stroke="#475569" strokeWidth={1.1}>
            <line x1={x} y1={33 - i * 3.5} x2={x} y2={39 - i * 3.5} />
            <line x1={x} y1={38} x2={x} y2={44} />
            {i < 4 && <line x1={x} y1={44 + i * 3} x2={x} y2={50 + i * 3} />}
          </g>
        ))}
        {/* pont gris unint els 3 booms */}
        <rect x={126} y={24} width={8} height={30} rx={3.5} fill="#cbd5e1" stroke="#64748b" strokeWidth={0.7} />
        {/* caixa del dipol DAT BOSS taronja */}
        <path d="M 40 33 C 48 28 64 29 70 36 L 64 49 C 56 52 44 50 40 45 Z" fill="#f39200" stroke="#b45309" strokeWidth={0.7} />
        <path d="M 38 35 C 44 31 50 32 52 38 M 38 45 C 44 49 50 48 52 42" fill="none" stroke="#f59e0b" strokeWidth={2} />
        <rect x={49} y={50} width={6} height={22} fill={`url(#${ids.zamak})`} stroke="#4b5563" strokeWidth={0.5} />
        <FConnector cx={52} cy={78} r={6} ids={ids} />
        {caption}
      </g>
    );
  }

  // Televés 149221 — V Zenit (doble boom en V + reflector amb vores taronges)
  if (model.id === 'televes-149221') {
    return (
      <g>
        <rect x={0} y={0} width={180} height={96} rx={6} fill="#eef2f6" stroke="#cbd5e1" strokeWidth={0.8} />
        <rect x={16} y={4} width={6} height={88} rx={1.5} fill={`url(#${ids.zamak})`} stroke="#4b5563" strokeWidth={0.6} />
        {/* reflector dièdric amb vores taronges característiques */}
        <line x1={26} y1={10} x2={44} y2={26} stroke="#f39200" strokeWidth={2.6} strokeLinecap="round" />
        <line x1={26} y1={70} x2={44} y2={54} stroke="#f39200" strokeWidth={2.6} strokeLinecap="round" />
        <line x1={26} y1={10} x2={26} y2={70} stroke="#9ca3af" strokeWidth={1.6} />
        {[16, 22, 28, 52, 58, 64].map((y) => (
          <line key={y} x1={26} y1={y} x2={42} y2={y + (y < 40 ? 10 : -10)} stroke="#6b7280" strokeWidth={1} />
        ))}
        {/* doble boom en V */}
        <line x1={58} y1={37} x2={166} y2={24} stroke="#9ca3af" strokeWidth={2.4} />
        <line x1={58} y1={45} x2={166} y2={56} stroke="#9ca3af" strokeWidth={2.4} />
        {[80, 100, 120, 140, 158].map((x, i) => (
          <g key={x} stroke="#475569" strokeWidth={1.3}>
            <line x1={x} y1={31 - i * 2} x2={x} y2={38 - i * 2} />
            <line x1={x} y1={45 + i * 1.8} x2={x} y2={52 + i * 1.8} />
          </g>
        ))}
        {/* caixa del dipol taronja */}
        <rect x={44} y={32} width={22} height={18} rx={3} fill="#f39200" stroke="#b45309" strokeWidth={0.7} />
        <rect x={49} y={50} width={6} height={22} fill={`url(#${ids.zamak})`} stroke="#4b5563" strokeWidth={0.5} />
        <FConnector cx={52} cy={78} r={6} ids={ids} />
        {caption}
      </g>
    );
  }

  // Alcad NEO-042 (4 suports de directors corbs negres en C + reflector amb marc negre)
  if (model.id === 'alcad-neo-042') {
    return (
      <g>
        <rect x={0} y={0} width={180} height={96} rx={6} fill="#eef2f6" stroke="#cbd5e1" strokeWidth={0.8} />
        <rect x={22} y={4} width={6} height={88} rx={1.5} fill={`url(#${ids.zamak})`} stroke="#4b5563" strokeWidth={0.6} />
        {/* reflector amb vores negres */}
        <line x1={12} y1={12} x2={22} y2={36} stroke="#111827" strokeWidth={3} strokeLinecap="round" />
        <line x1={12} y1={70} x2={22} y2={46} stroke="#111827" strokeWidth={3} strokeLinecap="round" />
        <line x1={38} y1={20} x2={44} y2={36} stroke="#111827" strokeWidth={2.2} strokeLinecap="round" />
        <line x1={38} y1={62} x2={44} y2={46} stroke="#111827" strokeWidth={2.2} strokeLinecap="round" />
        {[16, 23, 30, 52, 59, 66].map((y) => (
          <line key={y} x1={14} y1={y} x2={40} y2={y + (y < 40 ? 6 : -6)} stroke="#6b7280" strokeWidth={1} />
        ))}
        {/* boom d'alumini */}
        <rect x={16} y={39} width={154} height={4} rx={1} fill={`url(#${ids.zamak})`} stroke="#4b5563" strokeWidth={0.6} />
        {/* 4 directors negres en forma de C / bumerang */}
        {[
          [82, 14],
          [104, 19],
          [130, 23],
          [158, 17],
        ].map(([x, h]) => (
          <path
            key={x}
            d={`M ${x + 5} ${41 - h} Q ${x - 4} 41 ${x + 5} ${41 + h}`}
            fill="none"
            stroke="#111827"
            strokeWidth={3.2}
            strokeLinecap="round"
          />
        ))}
        {/* dipol plegat i caixa negra */}
        <rect x={44} y={36} width={16} height={10} rx={2} fill="#111827" />
        <rect x={49} y={46} width={6} height={26} fill={`url(#${ids.zamak})`} stroke="#4b5563" strokeWidth={0.5} />
        <FConnector cx={52} cy={78} r={6} ids={ids} />
        {caption}
      </g>
    );
  }

  // Ikusi FLASHD LTE HDT694V (3 booms convergents a punta verda + reflector i dipol verds)
  if (model.id === 'ikusi-hdt694v') {
    return (
      <g>
        <rect x={0} y={0} width={180} height={96} rx={6} fill="#eef2f6" stroke="#cbd5e1" strokeWidth={0.8} />
        <rect x={16} y={4} width={6} height={88} rx={1.5} fill={`url(#${ids.zamak})`} stroke="#4b5563" strokeWidth={0.6} />
        {/* reflector amb vores verdes Ikusi */}
        <line x1={12} y1={34} x2={34} y2={10} stroke="#16a34a" strokeWidth={2.8} strokeLinecap="round" />
        <line x1={12} y1={48} x2={34} y2={72} stroke="#16a34a" strokeWidth={2.8} strokeLinecap="round" />
        <line x1={42} y1={34} x2={58} y2={14} stroke="#15803d" strokeWidth={2.2} strokeLinecap="round" />
        <line x1={42} y1={48} x2={58} y2={68} stroke="#15803d" strokeWidth={2.2} strokeLinecap="round" />
        {[16, 24, 32, 50, 58, 66].map((y) => (
          <line key={y} x1={20} y1={y} x2={52} y2={y + (y < 40 ? 2 : -2)} stroke="#9ca3af" strokeWidth={1.1} />
        ))}
        {/* 3 booms convergents cap a la punta verda */}
        <line x1={48} y1={30} x2={156} y2={38} stroke="#cbd5e1" strokeWidth={2.4} />
        <line x1={48} y1={41} x2={156} y2={41} stroke="#9ca3af" strokeWidth={2.6} />
        <line x1={48} y1={52} x2={156} y2={44} stroke="#cbd5e1" strokeWidth={2.4} />
        {/* punta aerodinàmica verda */}
        <ellipse cx={160} cy={41} rx={11} ry={6.5} fill="#16a34a" stroke="#14532d" strokeWidth={0.7} />
        <ellipse cx={160} cy={41} rx={6} ry={3} fill="#dcfce7" />
        {/* dipol papallona verd */}
        <path d="M 40 34 L 52 41 L 40 48 Z M 64 34 L 52 41 L 64 48 Z" fill="#16a34a" stroke="#14532d" strokeWidth={0.7} />
        <rect x={49} y={48} width={6} height={24} fill={`url(#${ids.zamak})`} stroke="#4b5563" strokeWidth={0.5} />
        <FConnector cx={52} cy={78} r={6} ids={ids} />
        {caption}
      </g>
    );
  }

  // Yagi genèrica (fallback per a models didàctics)
  return (
    <g>
      <rect x={0} y={0} width={180} height={96} rx={6} fill="#eef2f6" stroke="#cbd5e1" strokeWidth={0.8} />
      <rect x={22} y={4} width={7} height={88} rx={1.5} fill={`url(#${ids.zamak})`} stroke="#4b5563" strokeWidth={0.6} />
      {Array.from({ length: 7 }, (_, i) => (
        <line key={`r-${i}`} x1={36} y1={12 + i * 9.5} x2={44} y2={12 + i * 9.5} stroke="#374151" strokeWidth={1.4} />
      ))}
      <line x1={40} y1={10} x2={40} y2={70} stroke="#1f2937" strokeWidth={1.6} />
      <rect x={18} y={38} width={156} height={5} rx={1.5} fill={`url(#${ids.zamak})`} stroke="#4b5563" strokeWidth={0.6} />
      {[70, 84, 98, 112, 126, 140, 154, 166].map((x, i) => (
        <line key={`d-${x}`} x1={x} y1={20 + i * 1.6} x2={x} y2={61 - i * 1.6} stroke="#1f2937" strokeWidth={1.6} strokeLinecap="round" />
      ))}
      <rect x={44} y={30} width={18} height={22} rx={2.5} fill="#14b8a6" stroke="#1f2937" strokeWidth={0.7} />
      <FConnector cx={52} cy={78} r={6} ids={ids} />
      {caption}
    </g>
  );
};

// ---------------------------------------------------------------------------
// Antenes de ràdio (FM, DAB, FM+DAB) i parabòlica, segons les fotos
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

/** Dipol circular plegat de FM (Televés 1201): doble anell obert horitzontal i balun taronja. */
const AntennaFm: React.FC<{ model: CatalogEquipmentModel; ids: Ids }> = ({ ids }) => (
  <g>
    <rect x={0} y={0} width={120} height={120} rx={6} fill="#eef2f6" stroke="#cbd5e1" strokeWidth={0.8} />
    <rect x={14} y={10} width={6} height={100} rx={1.5} fill={`url(#${ids.zamak})`} stroke="#4b5563" strokeWidth={0.6} />
    <rect x={16} y={48} width={28} height={5} fill={`url(#${ids.zamak})`} stroke="#4b5563" strokeWidth={0.5} />
    {/* doble anell plegat horitzontal obert a la dreta */}
    <path d="M 98 38 A 34 22 0 1 0 98 62" fill="none" stroke="#64748b" strokeWidth={2.4} strokeLinecap="round" />
    <path d="M 94 42 A 29 17 0 1 0 94 58" fill="none" stroke="#94a3b8" strokeWidth={2} strokeLinecap="round" />
    <path d="M 98 38 Q 103 40 94 42 M 98 62 Q 103 60 94 58" fill="none" stroke="#64748b" strokeWidth={1.8} />
    {/* caixa balun taronja Televés */}
    <rect x={36} y={41} width={16} height={19} rx={3} fill="#f39200" stroke="#b45309" strokeWidth={0.7} />
    <text x={44} y={53} textAnchor="middle" fontSize={5} fontWeight={800} fill="#1f2937">
      FM
    </text>
    <path d="M 44 60 L 44 82 L 60 92" fill="none" stroke="#475569" strokeWidth={2} />
    <FConnector cx={60} cy={104} r={6} ids={ids} />
  </g>
);

/** Antena directiva DAB de 3 elements (Televés 1050): dipol plegat vertical llarg i caixa taronja. */
const AntennaDab: React.FC<{ model: CatalogEquipmentModel; ids: Ids }> = ({ model, ids }) => (
  <g>
    <rect x={0} y={0} width={150} height={110} rx={6} fill="#eef2f6" stroke="#cbd5e1" strokeWidth={0.8} />
    <rect x={16} y={4} width={6} height={102} rx={1.5} fill={`url(#${ids.zamak})`} stroke="#4b5563" strokeWidth={0.6} />
    <rect x={14} y={46} width={120} height={5} rx={1.5} fill={`url(#${ids.zamak})`} stroke="#4b5563" strokeWidth={0.6} />
    <rect x={131} y={45.5} width={5} height={6} rx={1} fill="#f39200" />
    {/* reflector vertical */}
    <line x1={38} y1={10} x2={38} y2={88} stroke="#64748b" strokeWidth={2.2} strokeLinecap="round" />
    {/* dipol plegat vertical en bucle */}
    <rect x={70} y={12} width={9} height={72} rx={4.5} fill="none" stroke="#64748b" strokeWidth={2.2} />
    {/* director vertical */}
    <line x1={118} y1={16} x2={118} y2={80} stroke="#64748b" strokeWidth={2.2} strokeLinecap="round" />
    {/* caixa del dipol taronja */}
    <rect x={64} y={39} width={16} height={18} rx={4} fill="#f39200" stroke="#b45309" strokeWidth={0.7} />
    <path d="M 72 57 L 48 84" fill="none" stroke="#475569" strokeWidth={1.8} />
    <FConnector cx={48} cy={94} r={6} ids={ids} />
    <AntennaCaption model={model} x={102} y={92} band="DAB · banda III" />
  </g>
);

/** Antena combinada Iskra DAB+FM F: anell horitzontal FM + dipol plegat vertical DAB. */
const AntennaFmDab: React.FC<{ model: CatalogEquipmentModel; ids: Ids }> = ({ ids }) => (
  <g>
    <rect x={0} y={0} width={90} height={150} rx={6} fill="#eef2f6" stroke="#cbd5e1" strokeWidth={0.8} />
    <rect x={10} y={48} width={6} height={96} rx={1.5} fill={`url(#${ids.zamak})`} stroke="#4b5563" strokeWidth={0.6} />
    <rect x={12} y={64} width={44} height={4} fill={`url(#${ids.zamak})`} stroke="#4b5563" strokeWidth={0.5} />
    {/* dipol plegat vertical DAB */}
    <rect x={52} y={12} width={6} height={106} rx={3} fill="none" stroke="#64748b" strokeWidth={2} />
    {/* doble anell horitzontal FM */}
    <path d="M 78 58 A 28 14 0 1 0 78 76" fill="none" stroke="#64748b" strokeWidth={2.2} strokeLinecap="round" />
    <path d="M 75 62 A 23 10 0 1 0 75 72" fill="none" stroke="#94a3b8" strokeWidth={1.8} strokeLinecap="round" />
    {/* caixa central negra i mesclador de pal */}
    <rect x={47} y={59} width={14} height={14} rx={2} fill="#1f2937" stroke="#09090b" strokeWidth={0.6} />
    <rect x={28} y={71} width={14} height={9} rx={1.5} fill="#1f2937" stroke="#09090b" strokeWidth={0.6} />
    <path d="M 35 80 L 45 124" fill="none" stroke="#475569" strokeWidth={1.6} />
    <FConnector cx={45} cy={134} r={6} ids={ids} />
  </g>
);

/** Parabòlica offset Televés QSD85 (7903) + LNB 7475: plat taronja Televés amb braç perforat taronja. */
const AntennaDish: React.FC<{ model: CatalogEquipmentModel; ids: Ids }> = ({ model, ids }) => (
  <g>
    <rect x={0} y={0} width={160} height={170} rx={6} fill="#eef2f6" stroke="#cbd5e1" strokeWidth={0.8} />
    <defs>
      <radialGradient id={`${ids.metal}-dish`} cx="35%" cy="30%" r="75%">
        <stop offset="0%" stopColor="#fb923c" />
        <stop offset="65%" stopColor="#f39200" />
        <stop offset="100%" stopColor="#c2410c" />
      </radialGradient>
    </defs>
    {/* pal */}
    <rect x={92} y={102} width={8} height={64} rx={1.5} fill={`url(#${ids.zamak})`} stroke="#4b5563" strokeWidth={0.6} />
    {/* plat el·líptic taronja Televés */}
    <ellipse cx={86} cy={66} rx={50} ry={56} fill={`url(#${ids.metal}-dish)`} stroke="#9a3412" strokeWidth={1.1} />
    <ellipse cx={86} cy={66} rx={44} ry={50} fill="none" stroke="#fdba74" strokeWidth={0.7} opacity={0.5} />
    <text x={88} y={48} textAnchor="middle" fontSize={13} fontWeight={800} fill="#18181b" letterSpacing={-0.4} transform="rotate(-10 88 48)">
      Televes
    </text>
    {/* 4 cargols del suport */}
    {[
      [78, 62],
      [94, 62],
      [76, 102],
      [94, 102],
    ].map(([cx, cy]) => (
      <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={1.8} fill="#e5e7eb" stroke="#9a3412" strokeWidth={0.5} />
    ))}
    {/* braç taronja de l'LNB */}
    <path d="M 74 116 L 116 96 L 120 103 L 78 124 Z" fill="#f39200" stroke="#9a3412" strokeWidth={0.7} />
    {/* LNB 7475 */}
    <rect x={108} y={78} width={20} height={24} rx={4} fill="#e5e7eb" stroke="#475569" strokeWidth={0.8} />
    <ellipse cx={118} cy={78} rx={10} ry={4} fill="#1f2937" />
    <text x={118} y={93} textAnchor="middle" fontSize={4.8} fontWeight={800} fill="#1f2937">
      LNB
    </text>
    <rect x={115} y={102} width={6} height={12} fill={`url(#${ids.zamak})`} />
    <FConnector cx={118} cy={120} r={6} ids={ids} />
    <AntennaCaption model={model} x={72} y={148} band="Satèl·lit · FI 950–2150 MHz" />
  </g>
);

// ---------------------------------------------------------------------------
// Passius
// ---------------------------------------------------------------------------
const Load75: React.FC<{ ids: Ids; iec?: boolean; variant?: 'default' | 'metallic' | 'alcad_rc110' }> = ({
  ids,
  iec = false,
  variant = 'default',
}) => (
  <g>
    {iec ? (
      // clavilla IEC: màniga cilíndrica moletejada (sense femella hexagonal)
      <rect x={3} y={2} width={16} height={12} rx={1.5} fill={`url(#${ids.cyl})`} stroke="#3f454d" strokeWidth={0.6} />
    ) : (
      <polygon points="3,2 19,2 21,8 19,14 3,14 1,8" fill={`url(#${ids.nut})`} stroke="#3f454d" strokeWidth={0.6} />
    )}
    {variant === 'alcad_rc110' ? (
      /* Alcad RC-110 (9080019): cos metàl·lic esglaonat amb banda blanca «75 Ω DC» */
      <>
        <rect x={4} y={14} width={14} height={9} fill={`url(#${ids.cyl})`} stroke="#4b5563" strokeWidth={0.5} />
        <rect x={4.5} y={23} width={13} height={9} fill="#f8fafc" stroke="#9ca3af" strokeWidth={0.45} />
        <text x={11} y={28.8} textAnchor="middle" fontSize={3.6} fontWeight={800} fill="#111827">
          75ΩDC
        </text>
        <rect x={4.5} y={32} width={13} height={6} fill={`url(#${ids.cyl})`} stroke="#4b5563" strokeWidth={0.5} />
        <rect x={6.5} y={38} width={9} height={6} rx={1.5} fill={`url(#${ids.cyl})`} stroke="#4b5563" strokeWidth={0.5} />
      </>
    ) : variant === 'metallic' ? (
      /* Televés 4061 / Fagor CX 75 F: cos cilíndric metàl·lic niquelat llis */
      <>
        <rect x={6.5} y={14} width={9} height={28} rx={3.5} fill={`url(#${ids.cyl})`} stroke="#4b5563" strokeWidth={0.55} />
        <line x1={8.8} y1={16} x2={8.8} y2={39} stroke="#ffffff" strokeWidth={0.7} opacity={0.6} />
      </>
    ) : (
      <>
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
      </>
    )}
  </g>
);

// ---------------------------------------------------------------------------
// Repartidors Televés EasyF (543503 2D, 543603 3D, 543702 4D), segons les fotos
// ---------------------------------------------------------------------------
const TelevesEasyFSplitter: React.FC<{ model: CatalogEquipmentModel; layout: PhysicalLayout; ids: Ids }> = ({
  model,
  layout,
  ids,
}) => {
  const { width, height } = layout;
  const outs = model.ports.filter((p) => p.role === 'rf' && p.direction === 'out');
  const wayLabel = `${outs.length}D`;
  const is4 = outs.length >= 4;
  const bodyX = 14;
  const bodyW = width - 28;
  const bodyY = 4;
  const bodyH = height - EDGE_BODY_INSET - bodyY;
  const flapCount = is4 ? 3 : 2;
  const flapW = (bodyW - 6 - (flapCount - 1) * 2) / flapCount;
  return (
    <g>
      <EdgeConnectors layout={layout} ids={ids} />
      {/* orelles de fixació laterals amb ranura en U i cargol de massa a la dreta */}
      <path
        d={`M 3 ${bodyY + 22} H ${bodyX} V ${bodyY + 50} H 3 V ${bodyY + 39} H 9 V ${bodyY + 33} H 3 Z`}
        fill={`url(#${ids.zamak})`}
        stroke="#52525b"
        strokeWidth={0.7}
      />
      <path
        d={`M ${width - 3} ${bodyY + 22} H ${width - bodyX} V ${bodyY + 50} H ${width - 3} V ${bodyY + 39} H ${width - 9} V ${bodyY + 33} H ${width - 3} Z`}
        fill={`url(#${ids.zamak})`}
        stroke="#52525b"
        strokeWidth={0.7}
      />
      <Screw cx={width - 7.5} cy={bodyY + 45} r={3.2} />
      {/* cos principal de zamak */}
      <rect x={bodyX} y={bodyY} width={bodyW} height={bodyH} rx={4} fill={`url(#${ids.zamak})`} stroke="#52525b" strokeWidth={0.9} />
      {/* cargols superiors del xassís */}
      <Screw cx={bodyX + 5} cy={bodyY + 12} r={2} />
      <Screw cx={width / 2} cy={bodyY + 5} r={2} />
      <Screw cx={width - bodyX - 5} cy={bodyY + 12} r={2} />
      {/* relleu Televes i referència */}
      <text x={bodyX + 18} y={bodyY + 13} fontSize={7.8} fontWeight={800} fill="#9ca3af" stroke="#6b7280" strokeWidth={0.25}>
        Televes
      </text>
      <text x={width / 2 - 4} y={bodyY + 28} textAnchor="middle" fontSize={7} fontWeight={800} fill="#1f2937">
        {shortRef(model.reference)}
      </text>
      <text x={width / 2 + 22} y={bodyY + 28} textAnchor="middle" fontSize={7} fontWeight={800} fill="#374151">
        {wayLabel}
      </text>
      {/* tapes abatible EasyF inferiors amb cargol central */}
      {Array.from({ length: flapCount }, (_, i) => {
        const fx = bodyX + 3 + i * (flapW + 2);
        return (
          <g key={i}>
            <rect
              x={fx}
              y={bodyY + 35}
              width={flapW}
              height={bodyH - 37}
              rx={2}
              fill="#d4d7dc"
              stroke="#6b7280"
              strokeWidth={0.7}
            />
            <Screw cx={fx + flapW / 2} cy={bodyY + bodyH - 8} r={3.4} />
          </g>
        );
      })}
      {/* símbols d'entrada (fletxa amunt) i sortides (fletxa avall) */}
      {Object.entries(layout.ports).map(([id, pt]) => {
        const isIn = id === 'rf_in';
        return (
          <g key={id} transform={`translate(${pt.x - 3.5} ${bodyY + 42})`} fill="none" stroke="#111827" strokeWidth={1}>
            <path d="M 0 7 V 0 H 7 V 7" />
            {isIn ? (
              <path d="M 3.5 7 V 1.6 M 1.8 3.4 L 3.5 1.6 L 5.2 3.4" />
            ) : (
              <path d="M 3.5 1.2 V 6.6 M 1.8 4.8 L 3.5 6.6 L 5.2 4.8" />
            )}
          </g>
        );
      })}
    </g>
  );
};

// ---------------------------------------------------------------------------
// Repartidor Ikusi V-2T (1408), segons la foto del fabricant
// ---------------------------------------------------------------------------
const IkusiV2tSplitter: React.FC<{ model: CatalogEquipmentModel; layout: PhysicalLayout; ids: Ids }> = ({
  model,
  layout,
  ids,
}) => (
  <g>
    <EdgeConnectors layout={layout} ids={ids} />
    {/* cos metàl·lic hexagonal/xamfranat en T */}
    <path
      d="M 28 16 H 84 L 96 28 V 54 L 84 62 H 28 L 16 54 V 28 Z"
      fill={`url(#${ids.zamak})`}
      stroke="#4b5563"
      strokeWidth={0.9}
    />
    {/* etiqueta blanca superior */}
    <rect x={26} y={22} width={60} height={34} rx={2} fill="#f8fafc" stroke="#9ca3af" strokeWidth={0.5} />
    <text x={56} y={28} textAnchor="middle" fontSize={3.6} fontWeight={700} fill="#1f2937">
      IN
    </text>
    <text x={56} y={35} textAnchor="middle" fontSize={4.8} fontWeight={800} fill="#111827">
      2-WAY SPLITTER
    </text>
    <text x={56} y={40.5} textAnchor="middle" fontSize={3.8} fill="#374151">
      5-1000 MHz · {model.commercialName ?? 'V-2T'}
    </text>
    <text x={46} y={51} textAnchor="middle" fontSize={8.5} fontWeight={700} fill="#1f2937">
      CE
    </text>
    <rect x={56} y={43} width={22} height={9.5} fill="none" stroke="#1f2937" strokeWidth={0.55} />
    <text x={67} y={49.5} textAnchor="middle" fontSize={4.6} fontWeight={800} fill="#1f2937">
      RoHS
    </text>
    <text x={29} y={41} fontSize={3.6} fontWeight={700} fill="#1f2937" transform="rotate(-90 29 41)" textAnchor="middle">
      OUT
    </text>
    <text x={83} y={41} fontSize={3.6} fontWeight={700} fill="#1f2937" transform="rotate(90 83 41)" textAnchor="middle">
      OUT
    </text>
  </g>
);

// ---------------------------------------------------------------------------
// Filtres Televés LTE/5G MR (403201) i HR (403220), segons les fotos del fabricant
// ---------------------------------------------------------------------------
const TelevesFilterLte: React.FC<{ model: CatalogEquipmentModel; layout: PhysicalLayout; ids: Ids }> = ({
  model,
  layout,
  ids,
}) => {
  const isHr = model.id === 'televes-403220';
  return (
    <g>
      <EdgeConnectors layout={layout} ids={ids} />
      {/* carcassa compacta de zamak arrodonida */}
      <rect x={EDGE_BODY_INSET} y={4} width={layout.width - 2 * EDGE_BODY_INSET} height={46} rx={6} fill={`url(#${ids.zamak})`} stroke="#4b5563" strokeWidth={0.9} />
      {/* etiqueta blanca */}
      <rect x={EDGE_BODY_INSET + 5} y={8} width={layout.width - 2 * EDGE_BODY_INSET - 10} height={38} rx={2.5} fill="#f8fafc" stroke="#cbd5e1" strokeWidth={0.5} />
      <text x={EDGE_BODY_INSET + 9} y={16} fontSize={6.8} fontWeight={800} fill="#111827" letterSpacing={-0.3}>
        Televes
      </text>
      <text x={EDGE_BODY_INSET + 9} y={21.5} fontSize={4.4} fontWeight={700} fill="#111827">
        Ref.{shortRef(model.reference)}
      </text>
      <text x={EDGE_BODY_INSET + 9} y={27} fontSize={4} fontWeight={800} fill="#111827">
        {isHr ? 'LTE FILTER HR' : 'LTE FILTER MR'}
      </text>
      <text x={EDGE_BODY_INSET + 9} y={32} fontSize={3.6} fill="#374151">
        47 - 694 MHz
      </text>
      <text x={EDGE_BODY_INSET + 9} y={36.5} fontSize={3.2} fill="#4b5563">
        Insertion Losses: 1dB
      </text>
      {/* DataMatrix petit */}
      <rect x={EDGE_BODY_INSET + 9} y={38.2} width={6} height={6} fill="#111827" />
      <rect x={EDGE_BODY_INSET + 10.2} y={39.4} width={1.4} height={1.4} fill="#ffffff" />
      <rect x={EDGE_BODY_INSET + 12.6} y={41.6} width={1.4} height={1.4} fill="#ffffff" />
      {/* símbol de filtre passabaix / passabanda */}
      <rect x={71} y={14} width={13} height={12} fill="none" stroke="#111827" strokeWidth={1.2} />
      <path d="M 74 18 q 1.8 -1.6 3.5 0 t 3.5 0 M 74 22 q 1.8 -1.6 3.5 0 t 3.5 0" fill="none" stroke="#111827" strokeWidth={0.9} />
      {isHr && (
        <path d="M 84 20 H 86.5 M 86.5 18 V 22 M 88.2 18 V 22 M 88.2 20 H 90" stroke="#111827" strokeWidth={0.8} />
      )}
      <text x={79} y={42} textAnchor="middle" fontSize={9.5} fontWeight={600} fill="#111827">
        CE
      </text>
    </g>
  );
};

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

// ---------------------------------------------------------------------------
// Televés 5363 MiniKom F (EV45), segons la foto del fabricant
// ---------------------------------------------------------------------------
const Televes5363Box: React.FC<{
  model: CatalogEquipmentModel;
  settings?: NodeSettings;
  powered: boolean;
  layout: PhysicalLayout;
  ids: Ids;
}> = ({ model, settings, powered, layout, ids }) => {
  const potAngle = -135 + 270 * Math.min(1, Math.max(0, gainFraction(model, settings)));
  return (
    <g>
      <EdgeConnectors layout={layout} ids={ids} />
      {/* connectors auxiliars tapats (3 a dalt al mig i 4 a baix a l'esquerra de Output) */}
      {[124, 148, 172].map((x) => (
        <FConnectorSide key={`t-${x}`} anchor={{ x, y: 2, side: 'top', mount: 'edge' }} ids={ids} />
      ))}
      {[100, 124, 148, 172].map((x) => (
        <FConnectorSide key={`b-${x}`} anchor={{ x, y: 150, side: 'bottom', mount: 'edge' }} ids={ids} />
      ))}
      {/* pestanyes de fixació */}
      <rect x={72} y={7} width={16} height={10} rx={2.5} fill="#52525b" stroke="#27272a" strokeWidth={0.7} />
      <circle cx={80} cy={12} r={2.2} fill="#e5e7eb" />
      <rect x={72} y={135} width={16} height={10} rx={2.5} fill="#52525b" stroke="#27272a" strokeWidth={0.7} />
      <circle cx={80} cy={140} r={2.2} fill="#e5e7eb" />
      {/* cos negre brillant */}
      <rect x={6} y={16} width={212} height={120} rx={7} fill="#141416" stroke="#09090b" strokeWidth={1} />
      {/* panell dret emmarcat */}
      <rect x={84} y={24} width={126} height={104} rx={5} fill="#0e0e10" stroke="#2e2e32" strokeWidth={0.7} />
      {/* càpsula ovalada negra en relleu a l'esquerra */}
      <rect x={14} y={12} width={64} height={128} rx={32} fill="#18181b" stroke="#3f3f46" strokeWidth={1} />
      <rect x={18} y={16} width={56} height={120} rx={28} fill="#111113" stroke="#27272a" strokeWidth={0.6} />
      <circle cx={46} cy={46} r={2.2} fill={powered ? '#22c55e' : '#27272a'} stroke="#3f3f46" strokeWidth={0.5} />
      {/* serigrafia F.I. / I.F. (dalt esquerra del panell) */}
      <g transform="translate(97.2 27.5)" fill="none" stroke="#f3f4f6" strokeWidth={0.85}>
        <path d="M 0 0 V 5.6 H 5.6 V 0" />
        <path d="M 2.8 0 V 4.4 M 1.4 3 L 2.8 4.4 L 4.2 3" />
      </g>
      <text x={100} y={39.5} textAnchor="middle" fontSize={4} fontWeight={700} fill="#f3f4f6">
        F.I. / I.F.
      </text>
      <text x={100} y={44.5} textAnchor="middle" fontSize={3.3} fill="#d4d4d8">
        +13 / 17V⎓
      </text>
      <text x={100} y={49} textAnchor="middle" fontSize={3.3} fill="#d4d4d8">
        0 / 22 KHz
      </text>
      <text x={100} y={54.5} textAnchor="middle" fontSize={2.6} fill="#a1a1aa">
        LOC 300mA · REM 500mA
      </text>
      {/* potenciòmetres 0-30 dB i equalitzador -15 / 0 dB */}
      <path d="M 120 33 A 6 6 0 0 1 132 33" fill="none" stroke="#f3f4f6" strokeWidth={1.3} />
      <circle cx={126} cy={35} r={3.6} fill="#09090b" stroke="#52525b" strokeWidth={0.6} />
      <line x1={126} y1={32.4} x2={126} y2={37.6} stroke="#d4d4d8" strokeWidth={0.8} transform={`rotate(${potAngle} 126 35)`} />
      <text x={126} y={44} textAnchor="middle" fontSize={3.6} fill="#e5e7eb">
        0 - 30 dB
      </text>
      <circle cx={150} cy={35} r={3.2} fill="#09090b" stroke="#52525b" strokeWidth={0.6} />
      <path d="M 145 45 H 148 L 152 39 H 155" fill="none" stroke="#e5e7eb" strokeWidth={0.7} />
      <text x={142} y={46} textAnchor="end" fontSize={3.2} fill="#d4d4d8">
        -15
      </text>
      <text x={157} y={41} fontSize={3.2} fill="#d4d4d8">
        0 dB
      </text>
      {/* MATV (dalt dreta) */}
      <g transform="translate(193.2 27.5)" fill="none" stroke="#f3f4f6" strokeWidth={0.85}>
        <path d="M 0 0 V 5.6 H 5.6 V 0" />
        <path d="M 2.8 0 V 4.4 M 1.4 3 L 2.8 4.4 L 4.2 3" />
      </g>
      <text x={196} y={39.5} textAnchor="middle" fontSize={4} fontWeight={700} fill="#f3f4f6">
        MATV
      </text>
      {/* logotip Televes i badge taronja MiniKom Serie */}
      <text x={94} y={78} fontSize={18} fontWeight={800} fill="#ffffff" letterSpacing={-0.6}>
        Televes
      </text>
      <rect x={165} y={62} width={36} height={19} rx={1.2} fill="#f39200" />
      <text x={183} y={73} textAnchor="middle" fontSize={7.2} fontWeight={800} fill="#18181b" fontStyle="italic">
        MiniKom
      </text>
      <text x={191} y={78.5} textAnchor="middle" fontSize={3.6} fontWeight={700} fill="#18181b">
        Serie
      </text>
      <text x={94} y={91} fontSize={4} fontWeight={700} fill="#d4d4d8">
        C. AMPLIF. F.I. / I.F. AMPLIFIER
      </text>
      <text x={94} y={96.5} fontSize={3.3} fill="#a1a1aa">
        MEHRBEREICHSVERSTÄRKER · Ref. {shortRef(model.reference)}
      </text>
      {/* Test (-30 dB) i Output a baix dreta */}
      <text x={172} y={110} textAnchor="middle" fontSize={3.6} fontWeight={700} fill="#e5e7eb">
        Test
      </text>
      <text x={172} y={114} textAnchor="middle" fontSize={2.8} fill="#a1a1aa">
        (-30 dB)
      </text>
      <g transform="translate(169.2 117)" fill="none" stroke="#f3f4f6" strokeWidth={0.85}>
        <path d="M 0 5.6 V 0 H 5.6 V 5.6" />
        <path d="M 2.8 1.2 V 5.8 M 1.4 4.4 L 2.8 5.8 L 4.2 4.4" />
      </g>
      <text x={196} y={113} textAnchor="middle" fontSize={3.8} fontWeight={700} fill="#e5e7eb">
        Output
      </text>
      <g transform="translate(193.2 117)" fill="none" stroke="#f3f4f6" strokeWidth={0.85}>
        <path d="M 0 5.6 V 0 H 5.6 V 5.6" />
        <path d="M 2.8 1.2 V 5.8 M 1.4 4.4 L 2.8 5.8 L 4.2 4.4" />
      </g>
    </g>
  );
};

// ---------------------------------------------------------------------------
// Televés 562521 MiniKom EasyF, segons la foto del fabricant
// ---------------------------------------------------------------------------
const Televes562521Box: React.FC<{
  model: CatalogEquipmentModel;
  settings?: NodeSettings;
  powered: boolean;
  layout: PhysicalLayout;
  ids: Ids;
}> = ({ model, settings, powered, layout, ids }) => {
  const frac = gainFraction(model, settings);
  return (
    <g>
      <EdgeConnectors layout={layout} ids={ids} />
      {/* cos esculpit de zamak platejat */}
      <path
        d="M 20 16 H 156 C 164 16 168 38 170 76 V 88 H 160 V 104 H 166 V 134 C 168 156 164 168 156 168 H 20 C 12 168 8 156 10 134 V 104 H 16 V 88 H 6 V 76 C 8 38 12 16 20 16 Z"
        fill={`url(#${ids.zamak})`}
        stroke="#52525b"
        strokeWidth={0.9}
      />
      {/* 3 canals EasyF superiors i inferiors amb cargols de subjecció */}
      {[42, 78, 114].map((x) => (
        <g key={x}>
          <rect x={x} y={16} width={28} height={36} rx={2} fill="#d4d7dc" stroke="#6b7280" strokeWidth={0.6} />
          <Screw cx={x + 14} cy={22} r={3.4} />
          <rect x={x} y={132} width={28} height={36} rx={2} fill="#d4d7dc" stroke="#6b7280" strokeWidth={0.6} />
          <Screw cx={x + 14} cy={162} r={3.4} />
        </g>
      ))}
      {/* serigrafia sobre el zamak superior: FM, VHF, UHF, 562521 */}
      <text x={48} y={39} textAnchor="middle" fontSize={5} fontWeight={800} fill="#111827">
        FM
      </text>
      <PortGlyph x={48} y={46} />
      <text x={68} y={39} textAnchor="middle" fontSize={5} fontWeight={800} fill="#111827">
        VHF
      </text>
      <PortGlyph x={68} y={46} />
      <text x={128} y={39} textAnchor="middle" fontSize={5} fontWeight={800} fill="#111827">
        UHF
      </text>
      <PortGlyph x={128} y={46} />
      <text x={152} y={42} textAnchor="middle" fontSize={4.8} fontWeight={700} fill="#1f2937" transform="rotate(-90 152 42)">
        {shortRef(model.reference)}
      </text>
      {/* etiqueta negra central amb pestanya taronja Televes a l'esquerra */}
      <rect x={22} y={54} width={132} height={74} rx={5} fill="#1b1c1e" stroke="#3f3f46" strokeWidth={0.8} />
      <path d="M 22 59 Q 22 54 27 54 H 38 C 42 74 34 89 22 97 Z" fill="#f39200" />
      <text x={32} y={76} textAnchor="middle" fontSize={7.8} fontWeight={800} fill="#18181b" transform="rotate(-90 32 76)">
        Televes
      </text>
      {/* diagrama de blocs blanc al frontal negre */}
      <g stroke="#e5e7eb" strokeWidth={0.75} fill="none">
        <path d="M 48 54 V 96 H 64" />
        <path d="M 64 54 V 118" />
        <path d="M 128 54 V 96 H 74 V 104 H 64" />
      </g>
      {/* potenciòmetres de guany (FM, VHF, UHF) */}
      <circle cx={48} cy={74} r={3.6} fill="#09090b" stroke="#6b7280" strokeWidth={0.5} />
      <circle cx={64} cy={74} r={3.6} fill="#09090b" stroke="#6b7280" strokeWidth={0.5} />
      <circle cx={128} cy={74} r={3.6} fill="#09090b" stroke="#6b7280" strokeWidth={0.5} />
      <line
        x1={128}
        y1={71.4}
        x2={128}
        y2={76.6}
        stroke="#f39200"
        strokeWidth={1}
        transform={`rotate(${-135 + 270 * frac} 128 74)`}
      />
      {/* bloc filtre 700 (fix LTE700 al 562522) i commutador 0/10 dB */}
      <rect x={123} y={84} width={10} height={9} rx={1} fill="#1b1c1e" stroke="#e5e7eb" strokeWidth={0.7} />
      <text x={115} y={90} textAnchor="middle" fontSize={3.6} fill="#d4d4d8">
        700
      </text>
      <rect x={112} y={104} width={7} height={15} rx={3.5} fill="#09090b" stroke="#52525b" strokeWidth={0.5} />
      <text x={122} y={109} fontSize={3.6} fill="#e5e7eb">
        0 dB
      </text>
      <text x={122} y={117} fontSize={3.6} fill="#a1a1aa">
        10 dB
      </text>
      <text x={144} y={62} textAnchor="middle" fontSize={3.2} fill="#e5e7eb">
        +12V⎓
      </text>
      <text x={144} y={66} textAnchor="middle" fontSize={3} fill="#d4d4d8">
        0,2 A
      </text>
      {/* logotip MiniKom easy i LED MATV OK */}
      <text x={27} y={112} fontSize={7.8} fontWeight={800} fill="#ffffff" fontStyle="italic">
        MiniKom
      </text>
      <rect x={27} y={114} width={30} height={6} fill="#f39200" />
      <text x={48} y={118.6} textAnchor="middle" fontSize={4.8} fontWeight={800} fill="#18181b">
        easy
      </text>
      <circle cx={64} cy={123} r={2} fill={powered ? '#22c55e' : '#3f3f46'} />
      <text x={68} y={120} fontSize={3.4} fill="#e5e7eb">
        MATV
      </text>
      <text x={68} y={124} fontSize={3.4} fill="#e5e7eb">
        OK
      </text>
      {/* serigrafia inferior OUT i Test -30dB */}
      <PortGlyph x={60} y={140} output />
      <text x={60} y={150} textAnchor="middle" fontSize={4.8} fontWeight={800} fill="#111827">
        OUT
      </text>
      <PortGlyph x={84} y={140} output />
      <text x={92} y={150} textAnchor="middle" fontSize={4.2} fontWeight={700} fill="#1f2937">
        Test -30dB
      </text>
    </g>
  );
};

// ---------------------------------------------------------------------------
// Alcad CA-662 Serie Everest (9040132), segons la foto del fabricant
// ---------------------------------------------------------------------------
const AlcadCa662Box: React.FC<{
  model: CatalogEquipmentModel;
  settings?: NodeSettings;
  powered: boolean;
  layout: PhysicalLayout;
  ids: Ids;
}> = ({ model, settings, powered, layout, ids }) => {
  const frac = gainFraction(model, settings);
  const potAngle = -135 + 270 * frac;
  return (
    <g>
      <EdgeConnectors layout={layout} ids={ids} />
      {/* connector F auxiliar TEST OUT (-30dB) i VDC IN */}
      <FConnectorSide anchor={{ x: 136, y: 240, side: 'bottom', mount: 'edge' }} ids={ids} />
      <FConnectorSide anchor={{ x: 46, y: 240, side: 'bottom', mount: 'edge' }} ids={ids} />
      {/* orelles de fixació */}
      <rect x={16} y={8} width={18} height={10} rx={2} fill="#71717a" stroke="#3f3f46" strokeWidth={0.7} />
      <rect x={176} y={8} width={18} height={10} rx={2} fill="#71717a" stroke="#3f3f46" strokeWidth={0.7} />
      <rect x={16} y={224} width={20} height={12} rx={2} fill="#71717a" stroke="#3f3f46" strokeWidth={0.7} />
      <rect x={174} y={224} width={20} height={12} rx={2} fill="#71717a" stroke="#3f3f46" strokeWidth={0.7} />
      {/* xassís blanc/gris clar */}
      <rect x={8} y={16} width={194} height={210} rx={4} fill="#e7e9e6" stroke="#71717a" strokeWidth={1} />
      {/* gràfic monocrom de l'Everest al fons */}
      <path
        d="M 32 146 L 68 124 L 84 128 L 106 104 L 128 118 L 154 134 L 182 128 L 201 138 V 164 H 32 Z"
        fill="#cbd5e1"
        opacity={0.7}
      />
      <path
        d="M 80 144 L 106 104 L 146 136 L 122 142 L 106 122 L 94 146 Z"
        fill="#334155"
        opacity={0.72}
      />
      <path d="M 106 104 L 112 114 L 102 118 L 96 112 Z" fill="#f8fafc" opacity={0.85} />
      {/* càpsula vertical blanca «everest» a l'esquerra */}
      <rect x={26} y={32} width={52} height={176} rx={6} fill="#eff1ee" stroke="#cbd5e1" strokeWidth={1} />
      <circle cx={52} cy={58} r={2.6} fill={powered ? '#22c55e' : '#365314'} stroke="#1f2937" strokeWidth={0.5} />
      <text
        x={58}
        y={132}
        textAnchor="middle"
        fontSize={22}
        fontWeight={300}
        fill="#1e293b"
        letterSpacing={1}
        transform="rotate(-90 58 132)"
      >
        everest
      </text>
      {/* serigrafia d'entrades superiors */}
      {[
        [46, 'BIII'],
        [76, 'BI/FM'],
        [134, 'UHF2'],
        [164, 'UHF1'],
      ].map(([x, lbl]) => (
        <g key={String(lbl)}>
          <PortGlyph x={Number(x)} y={22} />
          <text x={Number(x)} y={32} textAnchor="middle" fontSize={4.8} fontWeight={800} fill="#111827">
            {lbl}
          </text>
        </g>
      ))}
      {/* logotip ALCAD */}
      <path d="M 110 56 L 114.5 61.5 L 110 67 Z M 119 56 L 114.5 61.5 L 119 67 Z" fill="#1e293b" />
      <path d="M 110 67 L 114.5 62 L 119 67 Z" fill="#0072ce" />
      <text x={122} y={66.5} fontSize={13} fontWeight={800} fill="#1e293b" letterSpacing={0.5}>
        ALCAD
      </text>
      {/* 4 potenciòmetres d'atenuació */}
      {[
        [92, 92, 'BIII', '-20dB'],
        [114, 92, 'BI/FM', '-20dB'],
        [152, 92, 'UHF2', '-16dB'],
        [176, 92, 'UHF1', '-16dB'],
      ].map(([cx, cy, label, minL]) => (
        <g key={String(label)}>
          <text x={Number(cx)} y={Number(cy) - 10} textAnchor="middle" fontSize={4.4} fontWeight={800} fill="#111827">
            {label}
          </text>
          <text x={Number(cx) - 4} y={Number(cy) - 5} textAnchor="middle" fontSize={2.8} fill="#374151">
            {minL}
          </text>
          <circle cx={Number(cx)} cy={Number(cy)} r={4.2} fill="#1f2937" stroke="#6b7280" strokeWidth={0.5} />
          <line
            x1={Number(cx)}
            y1={Number(cy) - 2.6}
            x2={Number(cx)}
            y2={Number(cy) + 2.6}
            stroke="#e5e7eb"
            strokeWidth={0.8}
            transform={`rotate(${potAngle} ${cx} ${cy})`}
          />
        </g>
      ))}
      {/* commutadors 30/45 dB i badge Lte700 */}
      {[152, 176].map((cx) => (
        <g key={cx}>
          <circle cx={cx} cy={112} r={3.8} fill="#1f2937" stroke="#6b7280" strokeWidth={0.5} />
          <text x={cx - 8} y={108} textAnchor="middle" fontSize={2.8} fill="#111827">
            30dB
          </text>
          <text x={cx + 8} y={117} textAnchor="middle" fontSize={2.8} fill="#111827">
            45dB
          </text>
        </g>
      ))}
      <rect x={168} y={122} width={18} height={14} rx={1.6} fill="#374151" />
      <text x={177} y={130} textAnchor="middle" fontSize={4.8} fontWeight={800} fill="#ffffff">
        Lte<tspan fontSize={3}>700</tspan>
      </text>
      <text x={177} y={134.5} textAnchor="middle" fontSize={2.2} fill="#e5e7eb">
        COMPATIBLE
      </text>
      {/* taula d'especificacions */}
      <text x={122} y={176} fontSize={3.4} fontWeight={700} fill="#111827">
        BI/FM · 40-108MHz · 30dB
      </text>
      <text x={122} y={182} fontSize={3.4} fontWeight={700} fill="#111827">
        BIII · 160-260MHz · 30dB
      </text>
      <text x={122} y={188} fontSize={3.4} fontWeight={700} fill="#111827">
        UHF1/2 · 470-694MHz · 45/30dB
      </text>
      <text x={122} y={196} fontSize={3.6} fontWeight={800} fill="#111827">
        OUTPUT LEVEL  117dBµV
      </text>
      <text x={92} y={194} fontSize={8} fontWeight={600} fill="#1e293b">
        CE
      </text>
      <text x={92} y={200} fontSize={3.2} fill="#374151">
        Made in Spain
      </text>
      {/* franja blava inferior Alcad */}
      <rect x={8} y={208} width={194} height={18} rx={2} fill="#0072ce" />
      <text x={46} y={215} textAnchor="middle" fontSize={3.2} fontWeight={700} fill="#ffffff">
        VDC IN
      </text>
      <text x={46} y={221} textAnchor="middle" fontSize={2.8} fill="#dbeafe">
        +24V 400mA
      </text>
      <text x={102} y={217} textAnchor="middle" fontSize={8.2} fontWeight={800} fill="#ffffff">
        {model.commercialName ?? 'CA-662'}
      </text>
      <text x={102} y={223.5} textAnchor="middle" fontSize={4.2} fill="#dbeafe">
        {shortRef(model.reference)}
      </text>
      <text x={136} y={214.5} textAnchor="middle" fontSize={3.6} fontWeight={700} fill="#ffffff">
        TEST OUT
      </text>
      <text x={166} y={214.5} textAnchor="middle" fontSize={4} fontWeight={800} fill="#ffffff">
        OUT
      </text>
    </g>
  );
};

// ---------------------------------------------------------------------------
// Alcad CA-360 (9040141), segons la foto del fabricant
// ---------------------------------------------------------------------------
const AlcadCa360Box: React.FC<{
  model: CatalogEquipmentModel;
  settings?: NodeSettings;
  powered: boolean;
  layout: PhysicalLayout;
  ids: Ids;
}> = ({ model, settings, powered, layout, ids }) => {
  const frac = gainFraction(model, settings);
  const potAngle = -135 + 270 * frac;
  const bottomLabels: [number, string, boolean][] = [
    [92, 'OUT 1', true],
    [114, 'OUT 2', true],
    [136, 'TEST', true],
    [158, 'VHF/FM', false],
    [180, 'UHF2', false],
    [202, 'UHF1', false],
  ];
  return (
    <g>
      <EdgeConnectors layout={layout} ids={ids} />
      {/* connector decoratiu TEST -30dB */}
      <FConnectorSide anchor={{ x: 136, y: 130, side: 'bottom', mount: 'edge' }} ids={ids} />
      {/* cable d'alimentació negre a baix esquerra */}
      <path d="M 30 116 V 126 C 30 129 28 131 26 132" stroke="#111827" strokeWidth={3.5} fill="none" strokeLinecap="round" />
      {/* carcassa blanca/crema arrodonida */}
      <rect x={4} y={6} width={216} height={110} rx={7} fill="#e8e8e2" stroke="#9ca3af" strokeWidth={1} />
      <rect x={10} y={12} width={204} height={68} rx={4} fill="#efefea" stroke="#d4d4ce" strokeWidth={0.7} />
      {/* ranures de ventilació a l'esquerra */}
      {Array.from({ length: 10 }, (_, i) => (
        <g key={i}>
          <rect x={18 + i * 4.4} y={18} width={2} height={14} rx={0.8} fill="#374151" />
          <rect x={18 + i * 4.4} y={54} width={2} height={14} rx={0.8} fill="#374151" />
        </g>
      ))}
      <text x={38} y={40} textAnchor="middle" fontSize={3.4} fill="#6b7280">
        230V~ ±10% 50/60Hz
      </text>
      <text x={38} y={49} textAnchor="middle" fontSize={6.5} fontWeight={600} fill="#6b7280">
        CE
      </text>
      {/* logotip ALCAD i model CA-360 */}
      <text x={96} y={28} textAnchor="middle" fontSize={8.5} fontWeight={800} fill="#6b7280" letterSpacing={0.5}>
        ALCAD
      </text>
      <text x={96} y={50} textAnchor="middle" fontSize={8} fontWeight={800} fill="#4b5563">
        {model.commercialName ?? 'CA-360'}
      </text>
      <text x={96} y={57.5} textAnchor="middle" fontSize={3.8} fill="#6b7280">
        cod. {shortRef(model.reference)}
      </text>
      {/* badge Lte700 dalt dreta */}
      <rect x={188} y={16} width={18} height={13} rx={1.5} fill="#6b7280" />
      <text x={197} y={24} textAnchor="middle" fontSize={4.8} fontWeight={800} fill="#ffffff">
        Lte<tspan fontSize={2.8}>700</tspan>
      </text>
      {/* 3 potenciòmetres encastats (UHF1, VHF/FM, UHF2) */}
      {[
        [168, 28, 'UHF1'],
        [142, 54, 'VHF/FM'],
        [182, 54, 'UHF2'],
      ].map(([cx, cy, lbl]) => (
        <g key={String(lbl)}>
          <circle cx={Number(cx)} cy={Number(cy)} r={4.2} fill="#d6d6cf" stroke="#9ca3af" strokeWidth={0.6} />
          <circle cx={Number(cx)} cy={Number(cy)} r={2.2} fill="#374151" />
          <line
            x1={Number(cx)}
            y1={Number(cy) - 1.8}
            x2={Number(cx)}
            y2={Number(cy) + 1.8}
            stroke="#e5e7eb"
            strokeWidth={0.7}
            transform={`rotate(${potAngle} ${cx} ${cy})`}
          />
          <text x={Number(cx) - 8} y={Number(cy) + 1.5} textAnchor="end" fontSize={3.6} fontWeight={700} fill="#6b7280">
            {lbl}
          </text>
        </g>
      ))}
      {/* LEDs ON i preamp */}
      <circle cx={68} cy={96} r={2.4} fill={powered ? '#22c55e' : '#365314'} stroke="#4b5563" strokeWidth={0.5} />
      <circle cx={202} cy={88} r={2} fill={powered ? '#22c55e' : '#365314'} stroke="#4b5563" strokeWidth={0.5} />
      {/* franja inferior amb totes les serigrafies de connectors */}
      {bottomLabels.map(([x, lbl, isOut]) => (
        <g key={lbl}>
          <text x={x} y={96} textAnchor="middle" fontSize={3.5} fontWeight={700} fill="#4b5563">
            {lbl}
          </text>
          <PortGlyph x={x} y={104} output={isOut} />
        </g>
      ))}
    </g>
  );
};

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

// ---------------------------------------------------------------------------
// Central programable Televés Avant 12 (532201) i Avant 12 SAT (532202), segons les fotos
// ---------------------------------------------------------------------------
const TelevesAvant12: React.FC<{
  model: CatalogEquipmentModel;
  powered: boolean;
  layout: PhysicalLayout;
  ids: Ids;
}> = ({ powered, layout, ids }) => {
  const hasSat = Boolean(layout.ports.rf_in_sat);
  const topUhf = [122, 144, 166, 188];
  return (
    <g>
      <EdgeConnectors layout={layout} ids={ids} />
      {/* connectors auxiliars decoratius del xassís (5è superior i TEST inferior en versió terrestre) */}
      {!hasSat && (
        <>
          <FConnectorSide anchor={{ x: 210, y: 2, side: 'top', mount: 'edge' }} ids={ids} />
          <FConnectorSide anchor={{ x: 210, y: 164, side: 'bottom', mount: 'edge' }} ids={ids} />
        </>
      )}
      {/* 4 orelles rectangulars de fixació als extrems */}
      {[
        [4, 16, 12, 20, 10, 6],
        [244, 16, 260, 20, 6, 10],
        [4, 130, 10, 136, 6, 10],
        [244, 130, 256, 138, 10, 6],
      ].map(([rx, ry, hx, hy, hw, hh]) => (
        <g key={`${rx}-${ry}`}>
          <rect x={rx} y={ry} width={28} height={20} rx={2} fill={`url(#${ids.zamak})`} stroke="#71717a" strokeWidth={0.7} />
          <rect x={hx} y={hy} width={hw} height={hh} rx={2.5} fill="#ffffff" stroke="#71717a" strokeWidth={0.5} />
        </g>
      ))}
      {/* cos principal d'alumini injectat platejat */}
      <rect x={16} y={24} width={244} height={118} rx={12} fill={`url(#${ids.plate})`} stroke="#71717a" strokeWidth={1} />
      <rect x={21} y={28} width={234} height={110} rx={9} fill="none" stroke="#9ca3af" strokeWidth={0.8} />
      {/* 13 aletes verticals del dissipador central */}
      <rect x={48} y={38} width={174} height={90} rx={2} fill="#cbd5e1" stroke="#94a3b8" strokeWidth={0.6} />
      {Array.from({ length: 13 }, (_, i) => (
        <g key={i}>
          <rect x={50 + i * 13.2} y={39} width={11.2} height={88} rx={2} fill={`url(#${ids.cyl})`} opacity={0.75} />
          <line x1={53 + i * 13.2} y1={40} x2={53 + i * 13.2} y2={126} stroke="#ffffff" strokeWidth={0.8} opacity={0.7} />
        </g>
      ))}
      {/* cúpula circular taronja Televés (Bluetooth) al centre-esquerra */}
      <circle cx={102} cy={83} r={14} fill="#f39200" stroke="#b45309" strokeWidth={0.9} />
      <circle cx={100} cy={80} r={10} fill="#fb923c" opacity={0.45} />
      {/* text vertical AVANT 12 / SAT a l'esquerra */}
      <text x={35} y={83} textAnchor="middle" fontSize={7.8} fontWeight={800} fill="#374151" transform="rotate(-90 35 83)">
        AVANT 12
      </text>
      {hasSat && (
        <text x={42} y={83} textAnchor="middle" fontSize={4.8} fontWeight={700} fill="#4b5563" transform="rotate(-90 42 83)">
          SAT
        </text>
      )}
      {/* Televes en relleu vertical i cargol de massa a la dreta */}
      <text x={238} y={83} textAnchor="middle" fontSize={12} fontWeight={800} fill="#d1d5db" stroke="#9ca3af" strokeWidth={0.3} transform="rotate(-90 238 83)">
        Televes
      </text>
      <rect x={256} y={77} width={14} height={12} rx={1.5} fill={`url(#${ids.zamak})`} stroke="#6b7280" strokeWidth={0.6} />
      <Screw cx={263} cy={83} r={3.2} />
      {/* serigrafia d'entrades superiors */}
      {topUhf.map((x) => (
        <g key={x}>
          <text x={x} y={32} textAnchor="middle" fontSize={2.6} fontWeight={700} fill="#4b5563">
            VHF+UHF
          </text>
          <text x={x} y={36} textAnchor="middle" fontSize={2.3} fill="#6b7280">
            12V 70mA
          </text>
        </g>
      ))}
      {hasSat && (
        <g>
          <text x={210} y={32} textAnchor="middle" fontSize={2.8} fontWeight={800} fill="#374151">
            SAT
          </text>
          <text x={210} y={36} textAnchor="middle" fontSize={2.2} fill="#6b7280">
            13/17V
          </text>
        </g>
      )}
      {/* peu: POWER, LEDs ON/ADJUST, FM, TV, TEST / TV+SAT */}
      <text x={68} y={135} textAnchor="middle" fontSize={3.2} fontWeight={700} fill="#6b7280">
        POWER
      </text>
      <text x={122} y={133} textAnchor="middle" fontSize={2.8} fill="#6b7280">
        ON / ADJUSTING
      </text>
      <circle cx={142} cy={135} r={1.8} fill={powered ? '#22c55e' : '#6b7280'} />
      <text x={166} y={135} textAnchor="middle" fontSize={3.4} fontWeight={800} fill="#374151">
        FM
      </text>
      <text x={188} y={135} textAnchor="middle" fontSize={3.4} fontWeight={800} fill="#374151">
        TV
      </text>
      <text x={210} y={135} textAnchor="middle" fontSize={3.2} fontWeight={800} fill="#374151">
        {hasSat ? 'TV+SAT' : 'TEST'}
      </text>
    </g>
  );
};

// ---------------------------------------------------------------------------
// Central programable Alcad CAD-824 Mont Blanc (9040258), segons la foto del fabricant
// ---------------------------------------------------------------------------
const ALCAD_SKY = '#008fd5';
const AVANT_QR_DOTS: [number, number][] = [
  [0, 3], [2, 3], [3, 0], [3, 2], [3, 3], [3, 4], [4, 1], [4, 3],
  [5, 3], [5, 5], [6, 4], [3, 6], [4, 5], [5, 6], [6, 6], [2, 5],
];

const AlcadCad824: React.FC<{
  model: CatalogEquipmentModel;
  settings?: NodeSettings;
  powered: boolean;
  layout: PhysicalLayout;
  ids: Ids;
}> = ({ model, settings, powered, layout, ids }) => {
  const clipId = `${ids.body}-cad824-clip`;
  const topInputs: [number, string, boolean][] = [
    [84, '1', true],
    [107, '2', true],
    [130, '3', true],
    [153, '4', true],
    [176, 'FM', false],
  ];
  const lcdLine1 = settings?.targetOutputDbuv !== undefined ? 'ALCAD CAD-824' : 'ALCAD';
  const lcdLine2 =
    settings?.targetOutputDbuv !== undefined
      ? `CAG ${settings.targetOutputDbuv.toFixed(1)} dBuV`
      : 'CAD-824';
  return (
    <g>
      <defs>
        <clipPath id={clipId}>
          <rect x={8} y={20} width={220} height={226} rx={16} />
        </clipPath>
      </defs>
      {/* connectors F reals */}
      <EdgeConnectors layout={layout} ids={ids} />
      {/* connector F decoratiu de TV TEST −30 dB a l'esquerra de TV OUT */}
      <FConnectorSide anchor={{ x: 64, y: 264, side: 'bottom', mount: 'edge' }} ids={ids} />
      {/* pestanyes de fixació superiors i inferiors */}
      <rect x={42} y={7} width={20} height={10} rx={3} fill={`url(#${ids.zamak})`} stroke="#6b7280" strokeWidth={0.7} />
      <rect x={182} y={7} width={20} height={10} rx={3} fill={`url(#${ids.zamak})`} stroke="#6b7280" strokeWidth={0.7} />
      <rect x={42} y={248} width={16} height={8} rx={3} fill={`url(#${ids.zamak})`} stroke="#6b7280" strokeWidth={0.7} />
      <rect x={182} y={248} width={16} height={8} rx={3} fill={`url(#${ids.zamak})`} stroke="#6b7280" strokeWidth={0.7} />
      {/* taps blancs de protecció d'orificis auxiliars */}
      <rect x={64} y={6} width={12} height={11} rx={2.5} fill="#e5e7eb" stroke="#9ca3af" strokeWidth={0.6} />
      <rect x={102} y={248} width={12} height={11} rx={2.5} fill="#e5e7eb" stroke="#9ca3af" strokeWidth={0.6} />
      <rect x={124} y={248} width={12} height={11} rx={2.5} fill="#e5e7eb" stroke="#9ca3af" strokeWidth={0.6} />
      {/* cargol de massa inferior dret */}
      <rect x={172} y={248} width={6} height={11} rx={1} fill={`url(#${ids.cyl})`} stroke="#4b5563" strokeWidth={0.6} />
      <circle cx={175} cy={260} r={3.2} fill={`url(#${ids.metal})`} stroke="#4b5563" strokeWidth={0.6} />
      {/* marc d'alumini exterior arrodonit */}
      <rect x={4} y={16} width={228} height={234} rx={19} fill={`url(#${ids.zamak})`} stroke="#52525b" strokeWidth={1} />
      {/* panell frontal retallat: blanc base + cel blau + silueta del Mont Blanc */}
      <g clipPath={`url(#${clipId})`}>
        <rect x={8} y={20} width={220} height={226} fill="#f8fafc" />
        <path
          d="M 8 20 H 228 V 126 L 218 122 L 208 126 L 194 114 L 180 118 L 166 106 L 152 103 L 138 97 L 126 105 L 114 104 L 100 112 L 88 120 L 76 116 L 64 126 L 54 121 L 42 132 L 30 138 L 18 134 L 12 138 L 8 135 Z"
          fill={ALCAD_SKY}
        />
      </g>
      <rect x={8} y={20} width={220} height={226} rx={16} fill="none" stroke="#1e293b" strokeWidth={0.8} />
      {/* serigrafia de les 5 entrades superiors */}
      {topInputs.map(([x, label, isUhf]) => (
        <g key={x}>
          <g transform={`translate(${x - 3.6} 26)`} fill="none" stroke="#ffffff" strokeWidth={0.9}>
            <path d="M 0 0 V 6.6 H 7.2 V 0" />
            <path d="M 3.6 -1 V 4.8 M 1.8 3 L 3.6 4.8 L 5.4 3" />
          </g>
          {isUhf ? (
            <>
              <text x={x} y={32} textAnchor="middle" fontSize={3.6} fontWeight={800} fill="#ffffff">
                {label}
              </text>
              <text x={x} y={37.5} textAnchor="middle" fontSize={3.2} fontWeight={700} fill="#ffffff">
                BIII
              </text>
              <text x={x} y={41} textAnchor="middle" fontSize={3.2} fontWeight={700} fill="#ffffff">
                DAB
              </text>
              <text x={x} y={44.5} textAnchor="middle" fontSize={3.2} fontWeight={700} fill="#ffffff">
                UHF
              </text>
              <path d={`M ${x - 2.6} 47.6 H ${x - 1} V 45.6 H ${x + 1} V 47.6 H ${x + 2.6}`} fill="none" stroke="#ffffff" strokeWidth={0.6} />
            </>
          ) : (
            <>
              <text x={x} y={37.5} textAnchor="middle" fontSize={3.4} fontWeight={800} fill="#ffffff">
                FM
              </text>
              <text x={x} y={41.2} textAnchor="middle" fontSize={3.4} fontWeight={800} fill="#ffffff">
                BI
              </text>
            </>
          )}
        </g>
      ))}
      {/* pont de telealimentació 0/12/24V 200mA max sota les entrades 1..4 (CAD-824) */}
      <path d="M 84 49 V 52 H 153 V 49 M 107 49 V 52 M 130 49 V 52" fill="none" stroke="#ffffff" strokeWidth={0.65} />
      <text x={118.5} y={56.5} textAnchor="middle" fontSize={3} fontWeight={700} fill="#ffffff">
        ↑ 0/12/24V⎓ 200mA max
      </text>
      {/* model CAD-824 / 9040258 a l'esquerra */}
      <text x={22} y={72} fontSize={12.5} fontWeight={800} fill="#ffffff" letterSpacing={-0.3}>
        {model.commercialName ?? 'CAD-824'}
      </text>
      <text x={22} y={82} fontSize={7.8} fill="#e0f2fe">
        {shortRef(model.reference)}
      </text>
      {/* logotip ALCAD Mont Blanc a la dreta */}
      <path d="M 140 60 L 145.5 67 L 140 74 Z M 151 60 L 145.5 67 L 151 74 Z" fill="#ffffff" />
      <path d="M 140 74 L 145.5 68 L 151 74 Z" fill="#bae6fd" />
      <text x={155} y={73} fontSize={14} fontWeight={800} fill="#ffffff" letterSpacing={0.6}>
        ALCAD
      </text>
      <text x={182} y={88} textAnchor="middle" fontSize={11.5} fontWeight={800} fill="#ffffff">
        Mont Blanc
      </text>
      {/* etiqueta Lte700 COMPATIBLE + QR */}
      <rect x={22} y={92} width={45} height={21} rx={3} fill="#ffffff" />
      <rect x={24} y={94} width={18} height={17} rx={1.6} fill={ALCAD_SKY} />
      <text x={33} y={103} textAnchor="middle" fontSize={5.8} fontWeight={800} fill="#ffffff">
        Lte<tspan fontSize={3.6}>700</tspan>
      </text>
      <text x={33} y={108.5} textAnchor="middle" fontSize={2.7} fontWeight={700} fill="#ffffff">
        COMPATIBLE
      </text>
      {/* QR blau */}
      <rect x={44.5} y={94.5} width={15} height={15} fill="#ffffff" stroke={ALCAD_SKY} strokeWidth={0.4} />
      {[
        [45.5, 95.5],
        [54.5, 95.5],
        [45.5, 104.5],
      ].map(([qx, qy]) => (
        <rect key={`${qx}-${qy}`} x={qx} y={qy} width={3.6} height={3.6} fill="none" stroke={ALCAD_SKY} strokeWidth={0.8} />
      ))}
      {AVANT_QR_DOTS.slice(0, 10).map(([c, r]) => (
        <rect key={`${c}-${r}`} x={46 + c * 1.7} y={96 + r * 1.7} width={1.1} height={1.1} fill={ALCAD_SKY} />
      ))}
      <text x={63.5} y={103} textAnchor="middle" fontSize={2.8} fontWeight={800} fill={ALCAD_SKY} transform="rotate(-90 63.5 103)">
        INFO
      </text>
      {/* LED POWER i VDC IN */}
      <circle cx={24} cy={126} r={2.3} fill={powered ? '#a3e635' : '#365314'} stroke="#e0f2fe" strokeWidth={0.5} />
      <text x={24} y={132.5} textAnchor="middle" fontSize={2.9} fontWeight={700} fill="#ffffff">
        POWER
      </text>
      <text x={22} y={147} fontSize={3.1} fontWeight={700} fill={ALCAD_SKY}>
        VDC IN
      </text>
      <text x={22} y={151} fontSize={3.1} fill={ALCAD_SKY}>
        +9V⎓
      </text>
      {/* pantalla LCD blava retroil·luminada */}
      <rect x={140} y={118} width={68} height={19} rx={2.5} fill="#3147e6" stroke="#1e3a8a" strokeWidth={0.8} />
      <rect x={143} y={120.5} width={62} height={14} rx={1} fill="#3b52f5" />
      <text x={174} y={126.5} textAnchor="middle" fontSize={5.5} fontWeight={700} fill="#dbeafe" fontFamily="monospace">
        {lcdLine1}
      </text>
      <text x={174} y={133} textAnchor="middle" fontSize={5.5} fontWeight={700} fill="#dbeafe" fontFamily="monospace">
        {lcdLine2}
      </text>
      {/* teclat de 5 botons circulars blaus */}
      {[
        { cx: 174, cy: 158, d: 'M 174 155.2 L 176.6 159.6 H 171.4 Z' },
        { cx: 174, cy: 186, d: 'M 174 188.8 L 176.6 184.4 H 171.4 Z' },
        { cx: 160, cy: 172, d: 'M 157.2 172 L 161.6 169.4 V 174.6 Z' },
        { cx: 188, cy: 172, d: 'M 190.8 172 L 186.4 169.4 V 174.6 Z' },
      ].map((btn) => (
        <g key={`${btn.cx}-${btn.cy}`}>
          <circle cx={btn.cx} cy={btn.cy} r={5.4} fill={ALCAD_SKY} stroke="#0369a1" strokeWidth={0.4} />
          <path d={btn.d} fill="#ffffff" />
        </g>
      ))}
      <circle cx={174} cy={172} r={5.4} fill={ALCAD_SKY} stroke="#0369a1" strokeWidth={0.4} />
      <path d="M 176.4 169.8 V 173 H 172.2 M 173.6 171.4 L 171.8 173 L 173.6 174.6" fill="none" stroke="#ffffff" strokeWidth={1.1} strokeLinecap="round" strokeLinejoin="round" />
      <text x={222} y={172} textAnchor="middle" fontSize={3.2} fontWeight={700} fill="#475569" transform="rotate(-90 222 172)">
        UART
      </text>
      {/* CE + Made in Spain */}
      <text x={26} y={190} fontSize={10} fontWeight={600} fill={ALCAD_SKY}>
        CE
      </text>
      <path d="M 42 182 L 48 190 M 48 182 L 42 190 M 43 182 H 47 L 46.4 190 H 43.6 Z" fill="none" stroke={ALCAD_SKY} strokeWidth={0.55} />
      <text x={26} y={196} fontSize={3.8} fill={ALCAD_SKY}>
        Made in Spain
      </text>
      {/* taula d'especificacions amb barres blaves */}
      <rect x={64} y={154} width={72} height={5.2} rx={1.2} fill={ALCAD_SKY} />
      <text x={66} y={157.8} fontSize={3.3} fontWeight={700} fill="#ffffff">
        32 TV Programmable Digital Filters
      </text>
      <text x={66} y={163} fontSize={3} fill="#64748b">
        Inputs:
      </text>
      <rect x={64} y={164.4} width={72} height={5.2} rx={1.2} fill={ALCAD_SKY} />
      <text x={66} y={168.2} fontSize={3.2} fontWeight={700} fill="#ffffff">
        1xFM/BI - 4xUHF/BIII/DAB
      </text>
      <text x={66} y={173.4} fontSize={3} fill="#64748b">
        LTE:
      </text>
      <rect x={64} y={174.8} width={72} height={5.2} rx={1.2} fill={ALCAD_SKY} />
      <text x={66} y={178.6} fontSize={3.2} fontWeight={700} fill="#ffffff">
        700 - OFF
      </text>
      <text x={66} y={183.8} fontSize={3} fill="#64748b">
        Gain:
      </text>
      <rect x={64} y={185.2} width={72} height={5.2} rx={1.2} fill={ALCAD_SKY} />
      <text x={66} y={189} fontSize={3.1} fontWeight={700} fill="#ffffff">
        FM/BI 30dB - UHF/BIII/DAB AGC
      </text>
      <text x={66} y={194.2} fontSize={2.8} fill="#64748b">
        Output Level (IM3 DIN 45004B -60dBc)
      </text>
      <rect x={64} y={195.6} width={72} height={5.2} rx={1.2} fill={ALCAD_SKY} />
      <text x={66} y={199.4} fontSize={3.2} fontWeight={700} fill="#ffffff">
        120dBµV
      </text>
      {/* serigrafia inferior TV TEST −30 dB, TV OUT i terra */}
      <text x={64} y={222} textAnchor="middle" fontSize={3.2} fontWeight={700} fill={ALCAD_SKY}>
        TV
      </text>
      <text x={64} y={225.5} textAnchor="middle" fontSize={3.2} fontWeight={700} fill={ALCAD_SKY}>
        TEST
      </text>
      <text x={64} y={229} textAnchor="middle" fontSize={3} fill={ALCAD_SKY}>
        -30dB
      </text>
      <g transform="translate(60.5 231.5)" fill="none" stroke={ALCAD_SKY} strokeWidth={0.9}>
        <path d="M 0 7 V 0 H 7 V 7" />
        <path d="M 3.5 2 V 8.2 M 1.8 6.4 L 3.5 8.2 L 5.2 6.4" />
      </g>
      <text x={87} y={225.5} textAnchor="middle" fontSize={3.3} fontWeight={700} fill={ALCAD_SKY}>
        TV
      </text>
      <text x={87} y={229} textAnchor="middle" fontSize={3.3} fontWeight={700} fill={ALCAD_SKY}>
        OUT
      </text>
      <g transform="translate(83.5 231.5)" fill="none" stroke={ALCAD_SKY} strokeWidth={0.9}>
        <path d="M 0 7 V 0 H 7 V 7" />
        <path d="M 3.5 2 V 8.2 M 1.8 6.4 L 3.5 8.2 L 5.2 6.4" />
      </g>
      {/* símbol de terra */}
      <circle cx={175} cy={236} r={3.6} fill="none" stroke={ALCAD_SKY} strokeWidth={0.7} />
      <path d="M 175 233.4 V 236.4 M 172.8 236.4 H 177.2 M 173.6 237.6 H 176.4 M 174.4 238.8 H 175.6" stroke={ALCAD_SKY} strokeWidth={0.65} />
    </g>
  );
};

// ---------------------------------------------------------------------------
// Central programable Satélite Rover POLAR (85140), segons la foto del fabricant
// ---------------------------------------------------------------------------
const RoverPolarBox: React.FC<{
  model: CatalogEquipmentModel;
  settings?: NodeSettings;
  powered: boolean;
  layout: PhysicalLayout;
  ids: Ids;
}> = ({ model, settings, powered, layout, ids }) => {
  const lcd1 = settings?.targetOutputDbuv !== undefined ? 'POLAR 85140' : 'IN-BIII';
  const lcd2 =
    settings?.targetOutputDbuv !== undefined
      ? `CAG ${settings.targetOutputDbuv.toFixed(1)} dBuV`
      : 'Pre-Ampli';
  const topInputs: [number, string, string][] = [
    [102, 'FM', ''],
    [124, 'VHF', '0/12V'],
    [146, 'UHF 1', '0/12V'],
    [168, 'UHF 2', '0/12V'],
    [190, 'SAT', '13/18V'],
  ];
  return (
    <g>
      <EdgeConnectors layout={layout} ids={ids} />
      {/* orelles de fixació negres */}
      <rect x={16} y={7} width={18} height={11} rx={2} fill="#18181b" stroke="#3f3f46" strokeWidth={0.7} />
      <rect x={200} y={7} width={18} height={11} rx={2} fill="#18181b" stroke="#3f3f46" strokeWidth={0.7} />
      <rect x={16} y={178} width={18} height={11} rx={2} fill="#18181b" stroke="#3f3f46" strokeWidth={0.7} />
      <rect x={200} y={178} width={18} height={11} rx={2} fill="#18181b" stroke="#3f3f46" strokeWidth={0.7} />
      {/* carcassa negra principal */}
      <rect x={6} y={16} width={236} height={164} rx={8} fill="#141517" stroke="#09090b" strokeWidth={1} />
      {/* panell frontal blau reial (dreta) */}
      <rect x={82} y={36} width={156} height={116} rx={3} fill="#3152a8" />
      {/* línies diagonals decoratives */}
      {Array.from({ length: 7 }, (_, i) => (
        <path
          key={i}
          d={`M 82 ${114 + i * 5} L 138 ${128 + i * 5} L 238 ${74 + i * 5}`}
          fill="none"
          stroke="#93c5fd"
          strokeWidth={0.55}
          opacity={0.45}
        />
      ))}
      {/* bloc d'alimentació elevat a l'esquerra */}
      <rect x={10} y={14} width={68} height={168} rx={7} fill="#1b1c1f" stroke="#3f3f46" strokeWidth={0.9} />
      {/* forats de ventilació superior i inferior */}
      {Array.from({ length: 6 }, (_, i) => (
        <g key={i}>
          <circle cx={20 + i * 9.5} cy={24} r={1.2} fill="#09090b" />
          <circle cx={20 + i * 9.5} cy={30} r={1.2} fill="#09090b" />
          <circle cx={20 + i * 9.5} cy={166} r={1.2} fill="#09090b" />
          <circle cx={20 + i * 9.5} cy={172} r={1.2} fill="#09090b" />
        </g>
      ))}
      {/* panell blau del bloc esquerre amb QR Manual i SATELITE ROVER */}
      <rect x={16} y={36} width={56} height={122} rx={3} fill="#3152a8" />
      {Array.from({ length: 8 }, (_, i) => (
        <line key={i} x1={16} y1={72 + i * 5} x2={72} y2={92 + i * 5} stroke="#93c5fd" strokeWidth={0.5} opacity={0.4} />
      ))}
      <text x={28} y={48} textAnchor="middle" fontSize={3.2} fill="#ffffff">
        Manual
      </text>
      <rect x={42} y={42} width={18} height={18} rx={0.8} fill="#ffffff" />
      {AVANT_QR_DOTS.slice(0, 10).map(([c, r]) => (
        <rect key={`${c}-${r}`} x={44 + c * 2} y={44 + r * 2} width={1.3} height={1.3} fill="#111827" />
      ))}
      <text x={44} y={96} textAnchor="middle" fontSize={6.4} fontWeight={700} fill="#e0f2fe" letterSpacing={0.6}>
        SATELITE
      </text>
      <text x={44} y={106} textAnchor="middle" fontSize={9.4} fontWeight={800} fill="#ffffff" letterSpacing={0.5}>
        ROVER
      </text>
      <text x={44} y={113.5} textAnchor="middle" fontSize={3.6} fill="#dbeafe">
        Digital Signal Processor
      </text>
      {/* serigrafia de les 5 entrades superiors */}
      {topInputs.map(([x, lbl, dc]) => (
        <g key={lbl}>
          <path d={`M ${x - 2.6} 40 L ${x + 2.6} 40 L ${x} 45 Z`} fill="#ffffff" />
          <text x={x} y={50.5} textAnchor="middle" fontSize={3.8} fontWeight={700} fill="#ffffff">
            {lbl}
          </text>
          {dc && (
            <text x={x - 6} y={44.5} textAnchor="end" fontSize={2.4} fill="#dbeafe">
              {dc}
            </text>
          )}
        </g>
      ))}
      {/* logotip POLAR amb òrbita */}
      <ellipse cx={166} cy={70} rx={7} ry={14} fill="none" stroke="#ffffff" strokeWidth={1.1} transform="rotate(14 166 70)" />
      <text x={150} y={74} textAnchor="middle" fontSize={12.5} fontWeight={800} fill="#ffffff" letterSpacing={0.8}>
        POLAR
      </text>
      {/* LED POWER blau */}
      <circle cx={96} cy={98} r={3.6} fill={powered ? '#38bdf8' : '#1e3a8a'} stroke="#e0f2fe" strokeWidth={0.8} />
      <text x={96} y={107} textAnchor="middle" fontSize={3.2} fontWeight={700} fill="#ffffff">
        POWER
      </text>
      {/* pantalla LCD verd-llima retroil·luminada */}
      <rect x={112} y={88} width={72} height={27} rx={2.5} fill="#09090b" stroke="#1e293b" strokeWidth={0.8} />
      <rect x={115} y={91} width={66} height={21} rx={1.5} fill={powered ? '#a3e635' : '#4d7c0f'} />
      <text x={119} y={100} fontSize={6.2} fontWeight={700} fill="#14532d" fontFamily="monospace">
        {lcd1}
      </text>
      <text x={119} y={108.5} fontSize={6.2} fontWeight={700} fill="#14532d" fontFamily="monospace">
        {lcd2}
      </text>
      {/* creueta direccional negra de 4 botons */}
      <path
        d="M 204 78 H 216 V 92 H 230 V 104 H 216 V 118 H 204 V 104 H 190 V 92 H 204 Z"
        fill="#111214"
        stroke="#27272a"
        strokeWidth={0.6}
      />
      <circle cx={210} cy={85} r={4} fill="#1f2937" />
      <circle cx={210} cy={111} r={4} fill="#1f2937" />
      <circle cx={197} cy={98} r={4} fill="#1f2937" />
      <circle cx={223} cy={98} r={4} fill="#1f2937" />
      {/* peu: USB, TV, TV+SAT, 5G CE Ref. 85140 */}
      <rect x={120} y={139} width={12} height={7} rx={1.2} fill="none" stroke="#ffffff" strokeWidth={0.6} />
      <text x={126} y={144} textAnchor="middle" fontSize={3.4} fontWeight={700} fill="#ffffff">
        USB
      </text>
      <text x={178} y={138} textAnchor="middle" fontSize={3.8} fontWeight={700} fill="#ffffff">
        TV
      </text>
      <path d="M 175.4 140.5 H 180.6 L 178 145.5 Z" fill="#ffffff" />
      <text x={202} y={138} textAnchor="middle" fontSize={3.6} fontWeight={700} fill="#ffffff">
        TV+SAT
      </text>
      <path d="M 199.4 140.5 H 204.6 L 202 145.5 Z" fill="#ffffff" />
      <text x={226} y={142} textAnchor="middle" fontSize={4.2} fontWeight={700} fill="#ffffff">
        5G CE
      </text>
      <text x={226} y={147.5} textAnchor="middle" fontSize={3} fill="#dbeafe">
        Ref. {shortRef(model.reference)}
      </text>
    </g>
  );
};

// ---------------------------------------------------------------------------
const IkusiOneBox: React.FC<{
  model: CatalogEquipmentModel;
  settings?: NodeSettings;
  layout: PhysicalLayout;
  ids: Ids;
}> = ({ model, settings, layout, ids }) => {
  const isSat = layout.kind === 'ikusi_one_sat';
  const lcdText = settings?.targetOutputDbuv !== undefined
    ? `OUT ${settings.targetOutputDbuv.toFixed(0)} dBuV`
    : model.commercialName;
  return (
    <g>
      <EdgeConnectors layout={layout} ids={ids} />
      {(isSat ? [85, 138] : [138]).map((position) => (
        <FConnectorSide key={position} anchor={{ x: position, y: 210, side: 'bottom', mount: 'edge' }} ids={ids} />
      ))}
      {/* orelles de fixació */}
      <rect x={isSat ? 6 : 18} y={8} width={isSat ? 9 : 14} height={9} rx={2} fill="#cbd5e1" stroke="#64748b" strokeWidth={0.6} />
      <rect x={188} y={8} width={14} height={9} rx={2} fill="#cbd5e1" stroke="#64748b" strokeWidth={0.6} />
      <rect x={188} y={195} width={14} height={9} rx={2} fill="#cbd5e1" stroke="#64748b" strokeWidth={0.6} />
      {/* cos principal gris plata (78% esquerra) */}
      <rect x={6} y={16} width={190} height={180} rx={5} fill="#d6dadd" stroke="#6b7280" strokeWidth={0.9} />
      {/* línies de relleu corbes del frontal platejat */}
      <path d="M 6 92 C 74 78 144 106 196 154" fill="none" stroke="#9ca3af" strokeWidth={2.4} opacity={0.55} />
      <path d="M 74 16 C 102 58 146 88 196 106" fill="none" stroke="#ffffff" strokeWidth={1.2} opacity={0.65} />
      {/* mòdul de font d'alimentació extraïble gris fosc a la dreta */}
      <path
        d="M 196 16 H 236 C 248 48 250 144 236 196 H 196 Z"
        fill="#8e949b"
        stroke="#52525b"
        strokeWidth={0.9}
      />
      {/* reixeta de ventilació horitzontal superior de la font */}
      {Array.from({ length: 14 }, (_, i) => (
        <rect key={i} x={210} y={28 + i * 5.2} width={28} height={2.4} rx={1} fill="#4b5563" />
      ))}
      {/* 3 ranures diagonals inferiors de la font */}
      {[0, 1, 2].map((i) => (
        <line key={i} x1={212 + i * 6} y1={164 + i * 6} x2={224 + i * 6} y2={192} stroke="#27272a" strokeWidth={1.6} strokeLinecap="round" />
      ))}
      {isSat && (
        <g textAnchor="middle" fontSize={6} fontWeight={700} fill="#374151">
          {Object.entries({
            rf_in_fm: 'BI-FM', rf_in_vhf: 'BIII', rf_in_terr: 'EXT',
            rf_in_uhf3: 'UHF3', rf_in_uhf2: 'UHF2', rf_in_uhf1: 'UHF1', rf_in_sat1: 'SAT1',
            rf_in_sat2: 'SAT2', rf_out_2: 'TV+SAT2', rf_out_1: 'TV+SAT1',
          }).map(([portId, label]) => (
            <text key={portId} x={layout.ports[portId].x} y={layout.ports[portId].side === 'top' ? 28 : 193}>{label}</text>
          ))}
          <text x={85} y={193} fontSize={4.5}>TEST</text>
          <text x={138} y={193} fontSize={4.5}>TEST</text>
        </g>
      )}
      <path
        d="M 18 186 C 14 156 26 118 46 100 C 108 100 156 126 184 164 C 190 174 186 188 174 188 H 24 Q 18 188 18 186 Z"
        fill={isSat ? '#ffffff' : '#0d0e10'}
        stroke="#3f3f46"
        strokeWidth={0.8}
      />
      <text x={48} y={118} fontSize={10.5} fontWeight={800} fill={isSat ? SZB_GREEN : '#ffffff'} letterSpacing={-0.3}>
        ONE<tspan fontWeight={400}>{isSat ? ' SAT' : '118'}</tspan>
      </text>
      <text x={isSat ? 92 : 87} y={118} fontSize={4.4} fill={isSat ? '#374151' : '#d1d5db'}>
        Ref.{shortRef(model.reference)}
      </text>
      {isSat ? (
        <g fill="#374151" fontSize={4.6} textAnchor="middle">
          <text x={39} y={132}>SAT2</text>
          <text x={57} y={132}>TV</text>
          <text x={76} y={132}>SAT1</text>
          <path d="M 39 135 V 164 H 47 V 174 M 57 135 V 155 H 47 V 164 M 57 155 H 68 V 174 M 76 135 V 164 H 68" fill="none" stroke="#374151" />
          <path d="M 71 142 H 81 L 76 150 Z" fill={SZB_GREEN} />
          <rect x={50} y={140} width={14} height={10} fill="#e2e8f0" />
          <text x={57} y={147}>10 F</text>
          <text x={44} y={180}>TV+SAT2</text>
          <text x={73} y={180}>TV+SAT1</text>
        </g>
      ) : <>
      <text x={36} y={131} textAnchor="middle" fontSize={2.8} fill="#d1d5db">
        BI-FM
      </text>
      <text x={49} y={131} textAnchor="middle" fontSize={2.8} fill="#d1d5db">
        BIII-DAB
      </text>
      <text x={66} y={131} textAnchor="middle" fontSize={2.8} fill="#d1d5db">
        UHF1
      </text>
      <text x={76} y={131} textAnchor="middle" fontSize={2.8} fill="#d1d5db">
        UHF2
      </text>
      <text x={86} y={131} textAnchor="middle" fontSize={2.8} fill="#d1d5db">
        UHF3
      </text>
      <rect x={30} y={133} width={62} height={41} rx={2} fill="#cbd5e1" stroke="#64748b" strokeWidth={0.5} />
      {/* barres de filtres de colors al diagrama */}
      <rect x={58} y={137} width={28} height={6} rx={1} fill="#38bdf8" opacity={0.75} />
      <rect x={58} y={145} width={28} height={6} rx={1} fill="#a855f7" opacity={0.65} />
      <rect x={34} y={155} width={52} height={6} rx={1} fill="#22c55e" opacity={0.65} />
      <path d="M 36 133 V 168 H 80 V 174" fill="none" stroke="#334155" strokeWidth={0.7} />
      <text x={70} y={180} textAnchor="middle" fontSize={2.8} fill="#d1d5db">
        TEST
      </text>
      <text x={81} y={180} textAnchor="middle" fontSize={2.8} fill="#d1d5db">
        TV
      </text>
      </>}
      {/* pantalla LCD verd-gris */}
      <rect x={100} y={142} width={44} height={14} rx={1.2} fill="#9caea0" stroke="#4b5563" strokeWidth={0.6} />
      <text x={122} y={151.2} textAnchor="middle" fontSize={4.8} fontWeight={700} fill="#1f2937" fontFamily="monospace">
        {lcdText}
      </text>
      {/* logotip IKUSI sota la pantalla */}
      <IkusiLogo cx={112} cy={170} r={4.2} />
      <text x={119} y={172} fontSize={5.8} fontWeight={800} fill={isSat ? '#374151' : '#e5e7eb'} letterSpacing={0.3}>
        IKUSI
      </text>
      {/* roda direccional platejada a baix dreta */}
      <circle cx={162} cy={168} r={14} fill={`url(#${ids.metal})`} stroke="#3f3f46" strokeWidth={0.7} />
      <circle cx={162} cy={168} r={4.2} fill="#374151" stroke="#e5e7eb" strokeWidth={0.5} />
      <path d="M 162 157 L 164.5 161 H 159.5 Z" fill="#1f2937" />
      <path d="M 162 179 L 164.5 175 H 159.5 Z" fill="#1f2937" />
      <path d="M 151 168 L 155 165.5 V 170.5 Z" fill="#1f2937" />
      <path d="M 173 168 L 169 165.5 V 170.5 Z" fill="#1f2937" />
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

// ---------------------------------------------------------------------------
// Atenuador variable Televés 4005 (0–20 dB), segons la foto del fabricant
// ---------------------------------------------------------------------------
const Televes4005Box: React.FC<{ model: CatalogEquipmentModel; settings?: NodeSettings; layout: PhysicalLayout; ids: Ids }> = ({
  model,
  settings,
  layout,
  ids,
}) => {
  const att = settings?.attenuationDb ?? 0;
  return (
    <g>
      <EdgeConnectors layout={layout} ids={ids} />
      {/* carcassa compacta de zamak arrodonida */}
      <rect x={EDGE_BODY_INSET} y={4} width={layout.width - 2 * EDGE_BODY_INSET} height={44} rx={6} fill={`url(#${ids.zamak})`} stroke="#4b5563" strokeWidth={0.9} />
      {/* cargol d'ajust blau al cantell inferior */}
      <rect x={47} y={46} width={14} height={4} rx={2} fill="#2563eb" stroke="#1e40af" strokeWidth={0.5} />
      <line x1={54} y1={46} x2={54} y2={50} stroke="#1e3a8a" strokeWidth={0.8} />
      {/* etiqueta blanca */}
      <rect x={EDGE_BODY_INSET + 4} y={8} width={layout.width - 2 * EDGE_BODY_INSET - 8} height={36} rx={2.5} fill="#f8fafc" stroke="#cbd5e1" strokeWidth={0.5} />
      <text x={24} y={17} fontSize={7.2} fontWeight={800} fill="#111827" letterSpacing={-0.3}>
        Televes
      </text>
      <text x={55} y={18} fontSize={8.5} fontWeight={600} fill="#111827">
        CE
      </text>
      {/* símbol d'atenuador regulable [T↗] */}
      <rect x={71} y={10.5} width={14} height={13} fill="none" stroke="#111827" strokeWidth={1.1} />
      <path d="M 74 13.5 H 82 M 78 13.5 V 21 M 75 20.5 L 81 14.5" stroke="#111827" strokeWidth={1} />
      <text x={24} y={24} fontSize={5.4} fontWeight={800} fill="#111827">
        {shortRef(model.reference)}
      </text>
      <text x={24} y={30.5} fontSize={4.2} fontWeight={700} fill="#111827">
        5 - 2200 MHz + DC
      </text>
      <text x={78} y={30.5} textAnchor="middle" fontSize={4.8} fontWeight={800} fill="#111827">
        −{att.toLocaleString('ca-ES')} dB
      </text>
      <rect x={24} y={33} width={7} height={7} fill="#111827" />
      <rect x={25.5} y={34.5} width={1.8} height={1.8} fill="#ffffff" />
      <text x={35} y={39} fontSize={3.6} fill="#374151">
        0–20 dB
      </text>
    </g>
  );
};

// ---------------------------------------------------------------------------
// Atenuador variable Alcad AV-315 (9090033), segons la foto del fabricant
// ---------------------------------------------------------------------------
const AlcadAv315Box: React.FC<{ model: CatalogEquipmentModel; settings?: NodeSettings; layout: PhysicalLayout; ids: Ids }> = ({
  model,
  settings,
  layout,
  ids,
}) => {
  const range = model.rfSpecs.variableAttenuationRangeDb ?? [3, 18];
  const att = settings?.attenuationDb ?? range[0];
  const frac = range[1] === range[0] ? 0 : (att - range[0]) / (range[1] - range[0]);
  return (
    <g>
      <EdgeConnectors layout={layout} ids={ids} />
      {/* cub metàl·lic compacte */}
      <rect x={EDGE_BODY_INSET} y={4} width={layout.width - 2 * EDGE_BODY_INSET} height={48} rx={3.5} fill={`url(#${ids.plate})`} stroke="#4b5563" strokeWidth={0.9} />
      {/* logotip ALCAD dalt esquerra */}
      <path d="M 21 8 L 25 12.5 L 21 17 Z M 29 8 L 25 12.5 L 29 17 Z" fill="#111827" />
      <text x={25} y={22} textAnchor="middle" fontSize={4} fontWeight={800} fill="#111827">
        ALCAD
      </text>
      {/* forat circular d'ajust i arc negre */}
      <path d="M 55 11 A 8 8 0 0 1 56 23" fill="none" stroke="#111827" strokeWidth={1.8} />
      <circle cx={48} cy={17} r={4.2} fill="#374151" stroke="#6b7280" strokeWidth={0.5} />
      <line
        x1={48}
        y1={14}
        x2={48}
        y2={20}
        stroke="#e5e7eb"
        strokeWidth={0.9}
        transform={`rotate(${-120 + 240 * frac} 48 17)`}
      />
      <text x={50} y={33} textAnchor="middle" fontSize={8} fontWeight={800} fill="#111827">
        AV-315
      </text>
      <text x={50} y={39.5} textAnchor="middle" fontSize={3.8} fill="#374151">
        cod. {shortRef(model.reference)}
      </text>
      <text x={50} y={47} textAnchor="middle" fontSize={4.4} fontWeight={700} fill="#1f2937">
        −{att.toLocaleString('ca-ES')} dB · 5–2400 MHz
      </text>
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

const AttenuatorFixed: React.FC<{ model: CatalogEquipmentModel; ids: Ids }> = ({ model, ids }) => {
  const isFagor = model.id === 'fagor-fat-010';
  return (
    <g>
      <FConnectorSide anchor={getPhysicalLayout(model).ports.rf_in} ids={ids} />
      <rect x={EDGE_BODY_INSET} y={4} width={86 - 2 * EDGE_BODY_INSET} height={20} rx={3} fill={`url(#${ids.zamak})`} stroke="#4b5563" strokeWidth={0.8} />
      {/* extrem mascle: femella hexagonal giratòria vista de perfil */}
      <rect x={86 - EDGE_BODY_INSET} y={5.5} width={12} height={17} rx={0.8} fill={`url(#${ids.nut})`} stroke="#3f454d" strokeWidth={0.6} />
      <line x1={86 - EDGE_BODY_INSET} y1={11} x2={86 - EDGE_BODY_INSET + 12} y2={11} stroke="#6b7280" strokeWidth={0.45} />
      <line x1={86 - EDGE_BODY_INSET} y1={17} x2={86 - EDGE_BODY_INSET + 12} y2={17} stroke="#6b7280" strokeWidth={0.45} />
      <line x1={86 - EDGE_BODY_INSET + 12} y1={14} x2={85} y2={14} stroke="#b07a12" strokeWidth={0.9} />
      {isFagor ? (
        /* Fagor FAT 010 (85041): cos cilíndric niquelat amb etiqueta blanca envoltant */
        <>
          <rect x={22} y={4.8} width={42} height={18.4} rx={1} fill="#f8fafc" stroke="#cbd5e1" strokeWidth={0.45} />
          <text x={25} y={11.5} fontSize={4.2} fontWeight={800} fill="#111827">
            FAGOR
          </text>
          <circle cx={30} cy={17.2} r={3.2} fill="#111827" />
          <path d="M 28.2 16 H 32 M 28.2 17.5 H 31.3 M 28.2 19 H 30.5" stroke="#ffffff" strokeWidth={0.7} />
          <text x={49} y={11.8} textAnchor="middle" fontSize={5.2} fontWeight={800} fill="#111827">
            FAT 010
          </text>
          <text x={49} y={17.2} textAnchor="middle" fontSize={4.2} fontWeight={700} fill="#1f2937">
            85041
          </text>
          <text x={49} y={21.6} textAnchor="middle" fontSize={2.8} fill="#4b5563">
            DC Block · −10 dB
          </text>
        </>
      ) : (
        <text x={43} y={17} textAnchor="middle" fontSize={7} fontWeight={800} fill="#1f2937">
          −{model.rfSpecs.fixedAttenuationDb ?? 0} dB
        </text>
      )}
    </g>
  );
};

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
      content = (
        <Load75
          ids={ids}
          iec={model.ports[0]?.connector === 'IEC_male'}
          variant={
            model.id === 'alcad-rc-110'
              ? 'alcad_rc110'
              : model.id === 'televes-4061' || model.id === 'fagor-cx-75f'
                ? 'metallic'
                : 'default'
          }
        />
      );
      break;
    case 'televes_easyf_splitter':
      content = <TelevesEasyFSplitter model={model} layout={layout} ids={ids} />;
      break;
    case 'ikusi_v2t_splitter':
      content = <IkusiV2tSplitter model={model} layout={layout} ids={ids} />;
      break;
    case 'televes_filter_lte':
      content = <TelevesFilterLte model={model} layout={layout} ids={ids} />;
      break;
    case 'splitter':
      content = <SplitterBox model={model} layout={layout} ids={ids} />;
      break;
    case 'mixer_matv_sat':
      content = <MixerMatvSat model={model} layout={layout} ids={ids} />;
      break;
    case 'televes_5363':
      content = <Televes5363Box model={model} settings={settings} powered={powered} layout={layout} ids={ids} />;
      break;
    case 'televes_562522':
      content = <Televes562521Box model={model} settings={settings} powered={powered} layout={layout} ids={ids} />;
      break;
    case 'alcad_ca_662':
      content = <AlcadCa662Box model={model} settings={settings} powered={powered} layout={layout} ids={ids} />;
      break;
    case 'alcad_ca_360':
      content = <AlcadCa360Box model={model} settings={settings} powered={powered} layout={layout} ids={ids} />;
      break;
    case 'broadband_amp':
      content = <BroadbandAmpBox model={model} settings={settings} layout={layout} ids={ids} />;
      break;
    case 'televes_avant_12':
      content = <TelevesAvant12 model={model} powered={powered} layout={layout} ids={ids} />;
      break;
    case 'alcad_cad_824':
      content = <AlcadCad824 model={model} settings={settings} powered={powered} layout={layout} ids={ids} />;
      break;
    case 'rover_polar':
      content = <RoverPolarBox model={model} settings={settings} powered={powered} layout={layout} ids={ids} />;
      break;
    case 'ikusi_one_118':
    case 'ikusi_one_sat':
      content = <IkusiOneBox model={model} settings={settings} layout={layout} ids={ids} />;
      break;
    case 'programmable_headend':
      content = <ProgrammableHeadendBox model={model} settings={settings} layout={layout} ids={ids} />;
      break;
    case 'televes_4005':
      content = <Televes4005Box model={model} settings={settings} layout={layout} ids={ids} />;
      break;
    case 'alcad_av_315':
      content = <AlcadAv315Box model={model} settings={settings} layout={layout} ids={ids} />;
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
