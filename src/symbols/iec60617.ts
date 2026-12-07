import type { EquipmentFamily, EquipmentSubtype } from '../contracts';

export type NormalizedSymbolKind =
  | 'antenna_uhf'
  | 'monocanal_uhf'
  | 'broadband_uhf'
  | 'programmable_uhf'
  | 'attenuator_fixed'
  | 'attenuator_variable'
  | 'filter_lte'
  | 'splitter_2way'
  | 'mixer_matv_sat'
  | 'load_75ohm'
  | 'power_supply'
  | 'distribution_exit';

export interface VectorLine {
  kind: 'line';
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  strokeWidth?: number;
  dashed?: boolean;
}

export interface VectorRect {
  kind: 'rect';
  x: number;
  y: number;
  width: number;
  height: number;
  rx?: number;
  fill?: 'none' | 'surface' | 'accent';
}

export interface VectorPolygon {
  kind: 'polygon';
  points: [number, number][];
  fill?: 'none' | 'surface' | 'accent';
}

export interface VectorCircle {
  kind: 'circle';
  cx: number;
  cy: number;
  r: number;
  fill?: 'none' | 'surface' | 'accent';
}

export interface VectorPath {
  kind: 'path';
  d: string;
}

export interface VectorText {
  kind: 'text';
  x: number;
  y: number;
  text: string;
  fontSize: number;
}

export type SymbolPrimitive =
  | VectorLine
  | VectorRect
  | VectorPolygon
  | VectorCircle
  | VectorPath
  | VectorText;

export interface SymbolDefinition {
  kind: NormalizedSymbolKind;
  standardRef: string;
  labelCa: string;
  labelEs: string;
  legendDescCa: string;
  /** Logical bounding box: 0..64 x 0..48 */
  viewBox: [number, number, number, number];
  primitives: SymbolPrimitive[];
}

export const IEC60617_SYMBOLS: Record<NormalizedSymbolKind, SymbolDefinition> = {
  antenna_uhf: {
    kind: 'antenna_uhf',
    standardRef: 'UNE-EN 60617 / IEC 60617-9 (S00948 adaptat UHF)',
    labelCa: 'Antena receptora UHF',
    labelEs: 'Antena receptora UHF',
    legendDescCa: 'Captació terrestre UHF (470–694 MHz, 75 Ω)',
    viewBox: [0, 0, 64, 48],
    primitives: [
      { kind: 'line', x1: 28, y1: 6, x2: 28, y2: 34, strokeWidth: 2 },
      { kind: 'line', x1: 16, y1: 6, x2: 28, y2: 20, strokeWidth: 2 },
      { kind: 'line', x1: 40, y1: 6, x2: 28, y2: 20, strokeWidth: 2 },
      { kind: 'line', x1: 28, y1: 34, x2: 56, y2: 34, strokeWidth: 2 },
      { kind: 'circle', cx: 56, cy: 34, r: 2.5, fill: 'accent' },
    ],
  },
  monocanal_uhf: {
    kind: 'monocanal_uhf',
    standardRef: 'UNE-EN 60617 + convenció ICT RITS (amplificador + filtre passa-banda Z)',
    labelCa: 'Amplificador monocanal (en Z)',
    labelEs: 'Amplificador monocanal (en Z)',
    legendDescCa: 'Amplificació selectiva d’un múltiplex amb desmescla d’entrada i mescla de sortida en Z',
    viewBox: [0, 0, 64, 48],
    primitives: [
      { kind: 'rect', x: 8, y: 6, width: 48, height: 36, rx: 3, fill: 'surface' },
      { kind: 'polygon', points: [[20, 14], [20, 34], [42, 24]], fill: 'none' },
      { kind: 'line', x1: 10, y1: 24, x2: 20, y2: 24, strokeWidth: 1.5 },
      { kind: 'line', x1: 42, y1: 24, x2: 54, y2: 24, strokeWidth: 1.5 },
      { kind: 'line', x1: 46, y1: 12, x2: 52, y2: 12, strokeWidth: 1.5 },
      { kind: 'line', x1: 52, y1: 12, x2: 46, y2: 18, strokeWidth: 1.5 },
      { kind: 'line', x1: 46, y1: 18, x2: 52, y2: 18, strokeWidth: 1.5 },
    ],
  },
  broadband_uhf: {
    kind: 'broadband_uhf',
    standardRef: 'UNE-EN 60617-7 (amplificador de banda ampla)',
    labelCa: 'Amplificador de banda ampla',
    labelEs: 'Amplificador de banda ancha',
    legendDescCa: 'Amplificació comuna de tota la banda UHF',
    viewBox: [0, 0, 64, 48],
    primitives: [
      { kind: 'rect', x: 8, y: 6, width: 48, height: 36, rx: 3, fill: 'surface' },
      { kind: 'polygon', points: [[18, 12], [18, 36], [46, 24]], fill: 'none' },
      { kind: 'line', x1: 8, y1: 24, x2: 18, y2: 24, strokeWidth: 1.5 },
      { kind: 'line', x1: 46, y1: 24, x2: 56, y2: 24, strokeWidth: 1.5 },
      { kind: 'text', x: 24, y: 27, text: 'BA', fontSize: 9 },
    ],
  },
  programmable_uhf: {
    kind: 'programmable_uhf',
    standardRef: 'UNE-EN 60617 + convenció ICT (central programable amb filtres digitals)',
    labelCa: 'Central programable',
    labelEs: 'Central programable',
    legendDescCa: 'Processament i filtratge selectiu per múltiplex o grup',
    viewBox: [0, 0, 64, 48],
    primitives: [
      { kind: 'rect', x: 6, y: 5, width: 52, height: 38, rx: 3, fill: 'surface' },
      { kind: 'polygon', points: [[16, 12], [16, 36], [38, 24]], fill: 'none' },
      { kind: 'rect', x: 40, y: 15, width: 12, height: 18, rx: 2, fill: 'none' },
      { kind: 'text', x: 46, y: 27, text: 'P', fontSize: 9 },
    ],
  },
  attenuator_fixed: {
    kind: 'attenuator_fixed',
    standardRef: 'UNE-EN 60617-6 (atenuador fix)',
    labelCa: 'Atenuador fix',
    labelEs: 'Atenuador fijo',
    legendDescCa: 'Atenuació fixa en dB sense variació',
    viewBox: [0, 0, 64, 48],
    primitives: [
      { kind: 'line', x1: 6, y1: 24, x2: 16, y2: 24, strokeWidth: 1.8 },
      { kind: 'rect', x: 16, y: 14, width: 32, height: 20, rx: 2, fill: 'surface' },
      { kind: 'line', x1: 20, y1: 24, x2: 44, y2: 24, strokeWidth: 1.2 },
      { kind: 'path', d: 'M 22 24 L 26 18 L 30 30 L 34 18 L 38 30 L 42 24' },
      { kind: 'line', x1: 48, y1: 24, x2: 58, y2: 24, strokeWidth: 1.8 },
    ],
  },
  attenuator_variable: {
    kind: 'attenuator_variable',
    standardRef: 'UNE-EN 60617-6 (atenuador regulable)',
    labelCa: 'Atenuador regulable',
    labelEs: 'Atenuador variable',
    legendDescCa: 'Atenuació ajustable dins del marge del model',
    viewBox: [0, 0, 64, 48],
    primitives: [
      { kind: 'line', x1: 6, y1: 24, x2: 16, y2: 24, strokeWidth: 1.8 },
      { kind: 'rect', x: 16, y: 14, width: 32, height: 20, rx: 2, fill: 'surface' },
      { kind: 'path', d: 'M 22 24 L 26 18 L 30 30 L 34 18 L 38 30 L 42 24' },
      { kind: 'line', x1: 20, y1: 38, x2: 44, y2: 10, strokeWidth: 1.8 },
      { kind: 'polygon', points: [[44, 10], [38, 12], [42, 16]], fill: 'accent' },
      { kind: 'line', x1: 48, y1: 24, x2: 58, y2: 24, strokeWidth: 1.8 },
    ],
  },
  filter_lte: {
    kind: 'filter_lte',
    standardRef: 'UNE-EN 60617-10 (filtre passa-baix / rebuig LTE)',
    labelCa: 'Filtre LTE/5G',
    labelEs: 'Filtro LTE/5G',
    legendDescCa: 'Filtratge de banda (>694 MHz)',
    viewBox: [0, 0, 64, 48],
    primitives: [
      { kind: 'rect', x: 14, y: 10, width: 36, height: 28, rx: 2, fill: 'surface' },
      { kind: 'path', d: 'M 20 19 Q 32 14 44 19' },
      { kind: 'path', d: 'M 20 26 Q 32 21 44 26' },
      { kind: 'path', d: 'M 20 33 Q 32 28 44 33' },
      { kind: 'line', x1: 28, y1: 31, x2: 36, y2: 22, strokeWidth: 1.5 },
    ],
  },
  splitter_2way: {
    kind: 'splitter_2way',
    standardRef: 'UNE-EN 60617 + convenció ICT (repartidor de 2 direccions)',
    labelCa: 'Repartidor 2D',
    labelEs: 'Repartidor 2D',
    legendDescCa: 'Divisió simètrica de senyal RF en 2 sortides',
    viewBox: [0, 0, 64, 48],
    primitives: [
      { kind: 'rect', x: 14, y: 10, width: 36, height: 28, rx: 2, fill: 'surface' },
      { kind: 'line', x1: 8, y1: 24, x2: 28, y2: 24, strokeWidth: 1.8 },
      { kind: 'line', x1: 28, y1: 24, x2: 46, y2: 16, strokeWidth: 1.8 },
      { kind: 'line', x1: 28, y1: 24, x2: 46, y2: 32, strokeWidth: 1.8 },
      { kind: 'line', x1: 46, y1: 16, x2: 56, y2: 16, strokeWidth: 1.8 },
      { kind: 'line', x1: 46, y1: 32, x2: 56, y2: 32, strokeWidth: 1.8 },
    ],
  },
  mixer_matv_sat: {
    kind: 'mixer_matv_sat',
    standardRef: 'UNE-EN 60617 + convenció ICT2 (mesclador MATV + 2×SAT)',
    labelCa: 'Mesclador MATV + 2×SAT',
    labelEs: 'Mezclador MATV + 2×SAT',
    legendDescCa: 'Combinació passiva d’1 entrada MATV i 2 entrades FI cap a les 2 baixants ICT2',
    viewBox: [0, 0, 64, 48],
    primitives: [
      { kind: 'rect', x: 14, y: 8, width: 36, height: 32, rx: 2, fill: 'surface' },
      { kind: 'line', x1: 6, y1: 14, x2: 24, y2: 14, strokeWidth: 1.5 },
      { kind: 'line', x1: 6, y1: 24, x2: 28, y2: 24, strokeWidth: 1.8 },
      { kind: 'line', x1: 6, y1: 34, x2: 24, y2: 34, strokeWidth: 1.5 },
      { kind: 'line', x1: 28, y1: 24, x2: 46, y2: 16, strokeWidth: 1.6 },
      { kind: 'line', x1: 28, y1: 24, x2: 46, y2: 32, strokeWidth: 1.6 },
      { kind: 'line', x1: 46, y1: 16, x2: 58, y2: 16, strokeWidth: 1.6 },
      { kind: 'line', x1: 46, y1: 32, x2: 58, y2: 32, strokeWidth: 1.6 },
      { kind: 'text', x: 34, y: 27, text: 'M', fontSize: 9 },
    ],
  },
  load_75ohm: {
    kind: 'load_75ohm',
    standardRef: 'UNE-EN 60617-4 (resistència / càrrega adaptada de 75 Ω)',
    labelCa: 'Càrrega terminal 75 Ω',
    labelEs: 'Carga terminal 75 Ω',
    legendDescCa: 'Terminació d’impedància 75 Ω per a ports Z o sortides lliures',
    viewBox: [0, 0, 64, 48],
    primitives: [
      { kind: 'line', x1: 10, y1: 24, x2: 22, y2: 24, strokeWidth: 2 },
      { kind: 'rect', x: 22, y: 17, width: 22, height: 14, rx: 1, fill: 'surface' },
      { kind: 'line', x1: 44, y1: 24, x2: 52, y2: 24, strokeWidth: 2 },
      { kind: 'line', x1: 52, y1: 16, x2: 52, y2: 32, strokeWidth: 2 },
      { kind: 'text', x: 33, y: 27, text: '75Ω', fontSize: 8 },
    ],
  },
  power_supply: {
    kind: 'power_supply',
    standardRef: 'UNE-EN 60617-6 (convertidor CA/CC 24 V)',
    labelCa: "Font d'alimentació CC",
    labelEs: 'Fuente de alimentación CC',
    legendDescCa: 'Alimentació 230 V~ → +24 Vcc amb límit de corrent màxim',
    viewBox: [0, 0, 64, 48],
    primitives: [
      { kind: 'rect', x: 12, y: 8, width: 40, height: 32, rx: 3, fill: 'surface' },
      { kind: 'line', x1: 16, y1: 36, x2: 48, y2: 12, strokeWidth: 1.4 },
      { kind: 'text', x: 22, y: 20, text: '~', fontSize: 13 },
      { kind: 'line', x1: 36, y1: 29, x2: 46, y2: 29, strokeWidth: 1.8 },
      { kind: 'line', x1: 36, y1: 33, x2: 46, y2: 33, strokeWidth: 1.5, dashed: true },
    ],
  },
  distribution_exit: {
    kind: 'distribution_exit',
    standardRef: 'Convenció ICT RITS (sortida troncal cap a xarxa de distribució)',
    labelCa: 'Sortida cap a distribució',
    labelEs: 'Salida hacia distribución',
    legendDescCa: 'Punt límit de capçalera RITS cap a la xarxa de distribució de l’edifici',
    viewBox: [0, 0, 64, 48],
    primitives: [
      { kind: 'line', x1: 8, y1: 24, x2: 30, y2: 24, strokeWidth: 2 },
      { kind: 'polygon', points: [[30, 14], [48, 24], [30, 34]], fill: 'accent' },
      { kind: 'line', x1: 48, y1: 12, x2: 48, y2: 36, strokeWidth: 2 },
    ],
  },
};

export function resolveSymbolKind(
  family: EquipmentFamily,
  subtype?: EquipmentSubtype,
): NormalizedSymbolKind {
  if (subtype === 'attenuator_fixed') return 'attenuator_fixed';
  if (subtype === 'attenuator_variable') return 'attenuator_variable';
  if (subtype === 'filter_lte') return 'filter_lte';
  if (subtype === 'splitter_2way' || subtype === 'splitter_3way' || subtype === 'splitter_4way') {
    return 'splitter_2way';
  }
  if (subtype === 'mixer_matv_sat') return 'mixer_matv_sat';
  if (subtype === 'load_75ohm') return 'load_75ohm';
  if (subtype === 'power_supply') return 'power_supply';
  if (subtype === 'rits_output') return 'distribution_exit';
  switch (family) {
    case 'antenna':
      return 'antenna_uhf';
    case 'monocanal':
      return 'monocanal_uhf';
    case 'broadband':
      return 'broadband_uhf';
    case 'programmable':
      return 'programmable_uhf';
    case 'distribution_exit':
      return 'distribution_exit';
    case 'accessory_power':
    case 'interconnect':
      return 'power_supply';
    case 'passive':
    default:
      return 'attenuator_variable';
  }
}
