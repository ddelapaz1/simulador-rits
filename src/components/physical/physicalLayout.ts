import type { CatalogEquipmentModel, NodeSettings, PortSpec } from '../../contracts';

/**
 * Geometria de la vista física 2D (vista frontal dels equips).
 *
 * Les coordenades són píxels del node al llenç (unitats del viewBox de cada
 * frontal). Els mòduls de capçalera es dibuixen a ~1,5 px/mm a partir de les
 * dimensions de la fitxa tècnica, de manera que les proporcions entre equips
 * siguin coherents.
 */

export type FaceplateKind =
  | 'televes_t12_mono'
  | 'ikusi_szb_mono'
  | 'generic_mono'
  | 'televes_t12_psu'
  | 'generic_psu'
  | 'antenna_yagi'
  | 'antenna_fm'
  | 'antenna_dab'
  | 'antenna_fm_dab'
  | 'antenna_dish'
  | 'load_75'
  | 'splitter_2way'
  | 'mixer_matv_sat'
  | 'televes_5363'
  | 'broadband_amp'
  | 'programmable_headend'
  | 'attenuator_variable'
  | 'attenuator_fixed'
  | 'rits_output'
  | 'generic';

export type AnchorSide = 'left' | 'right' | 'top' | 'bottom';

export interface PortAnchor {
  x: number;
  y: number;
  side: AnchorSide;
}

export interface PhysicalLayout {
  kind: FaceplateKind;
  width: number;
  height: number;
  ports: Record<string, PortAnchor>;
}

export function getFaceplateKind(model: CatalogEquipmentModel): FaceplateKind {
  if (model.family === 'monocanal') {
    if (model.rfSpecs.zBridgeFamily === 'T12') return 'televes_t12_mono';
    if (model.rfSpecs.zBridgeFamily === 'SZB') return 'ikusi_szb_mono';
    return 'generic_mono';
  }
  if (model.subtype === 'power_supply') {
    return model.manufacturer === 'Televés' ? 'televes_t12_psu' : 'generic_psu';
  }
  if (model.family === 'antenna') {
    switch (model.rfSpecs.serviceBand) {
      case 'FM':
        return 'antenna_fm';
      case 'BIII_DAB':
        return 'antenna_dab';
      case 'FM_DAB':
        return 'antenna_fm_dab';
      case 'SAT_FI':
        return 'antenna_dish';
      default:
        return 'antenna_yagi';
    }
  }
  if (model.subtype === 'load_75ohm') return 'load_75';
  if (model.subtype === 'splitter_2way') return 'splitter_2way';
  if (model.subtype === 'mixer_matv_sat') {
    // El frontal dibuixat correspon al mesclador de 2 entrades SAT; la resta usa el genèric.
    return model.ports.some((p) => p.id === 'rf_in_sat2') ? 'mixer_matv_sat' : 'generic';
  }
  if (model.family === 'broadband') {
    return model.rfSpecs.serviceBand === 'SAT_FI' ? 'televes_5363' : 'broadband_amp';
  }
  if (model.family === 'programmable') return 'programmable_headend';
  if (model.subtype === 'attenuator_variable') return 'attenuator_variable';
  if (model.subtype === 'attenuator_fixed') return 'attenuator_fixed';
  if (model.family === 'distribution_exit') return 'rits_output';
  return 'generic';
}

/** Posicions dels 4 connectors F i del connector d'alimentació dels mòduls monocanal. */
export const MONO_T12_PORTS: Record<string, PortAnchor> = {
  rf_in_a: { x: 25, y: 46, side: 'left' },
  rf_in_b: { x: 25, y: 73, side: 'right' },
  dc_in: { x: 30, y: 192, side: 'bottom' },
  rf_out_a: { x: 25, y: 214, side: 'left' },
  rf_out_b: { x: 25, y: 250, side: 'right' },
};

export const MONO_GENERIC_PORTS: Record<string, PortAnchor> = {
  rf_in_a: { x: 28, y: 50, side: 'left' },
  rf_in_b: { x: 28, y: 80, side: 'right' },
  dc_in: { x: 28, y: 186, side: 'bottom' },
  rf_out_a: { x: 28, y: 214, side: 'left' },
  rf_out_b: { x: 28, y: 244, side: 'right' },
};

function genericPorts(
  model: CatalogEquipmentModel,
  width: number,
  height: number,
): Record<string, PortAnchor> {
  const result: Record<string, PortAnchor> = {};
  const isLeft = (p: PortSpec) =>
    p.role === 'rf' && (p.direction === 'in' || p.direction === 'mix_in');
  const left = model.ports.filter(isLeft);
  const right = model.ports.filter((p) => p.role === 'rf' && !isLeft(p));
  const dc = model.ports.filter((p) => p.role === 'dc_power');
  left.forEach((p, i) => {
    result[p.id] = { x: 6, y: (height * (i + 1)) / (left.length + 1), side: 'left' };
  });
  right.forEach((p, i) => {
    result[p.id] = { x: width - 6, y: (height * (i + 1)) / (right.length + 1), side: 'right' };
  });
  dc.forEach((p, i) => {
    result[p.id] = {
      x: (width * (i + 1)) / (dc.length + 1),
      y: p.direction === 'out' ? 6 : height - 6,
      side: p.direction === 'out' ? 'top' : 'bottom',
    };
  });
  return result;
}

function baseLayout(model: CatalogEquipmentModel): PhysicalLayout {
  const kind = getFaceplateKind(model);
  switch (kind) {
    case 'televes_t12_mono':
      return { kind, width: 52, height: 300, ports: MONO_T12_PORTS };
    case 'ikusi_szb_mono':
    case 'generic_mono':
      return { kind, width: 56, height: 286, ports: MONO_GENERIC_PORTS };
    case 'televes_t12_psu':
      return {
        kind,
        width: 104,
        height: 300,
        ports: { dc_out: { x: 52, y: 192.5, side: 'bottom' } },
      };
    case 'generic_psu':
      return {
        kind,
        width: 96,
        height: 190,
        ports: { dc_out: { x: 48, y: 142, side: 'bottom' } },
      };
    case 'antenna_yagi':
      return {
        kind,
        width: 180,
        height: 96,
        ports: { rf_out: { x: 52, y: 78, side: 'bottom' } },
      };
    case 'antenna_fm':
      return { kind, width: 120, height: 120, ports: { rf_out: { x: 60, y: 104, side: 'bottom' } } };
    case 'antenna_dab':
      return { kind, width: 150, height: 110, ports: { rf_out: { x: 48, y: 94, side: 'bottom' } } };
    case 'antenna_fm_dab':
      return { kind, width: 90, height: 150, ports: { rf_out: { x: 45, y: 134, side: 'bottom' } } };
    case 'antenna_dish':
      return { kind, width: 160, height: 170, ports: { rf_out: { x: 118, y: 120, side: 'bottom' } } };
    case 'load_75':
      return {
        kind,
        width: 22,
        height: 46,
        ports: { rf_term: { x: 11, y: 8, side: 'top' } },
      };
    case 'splitter_2way':
      return {
        kind,
        width: 78,
        height: 70,
        ports: {
          rf_in: { x: 39, y: 9, side: 'top' },
          rf_out_1: { x: 20, y: 61, side: 'bottom' },
          rf_out_2: { x: 58, y: 61, side: 'bottom' },
        },
      };
    case 'mixer_matv_sat':
      return {
        kind,
        width: 136,
        height: 92,
        ports: {
          rf_in_sat1: { x: 28, y: 11, side: 'top' },
          rf_in_terr: { x: 68, y: 11, side: 'top' },
          rf_in_sat2: { x: 108, y: 11, side: 'top' },
          rf_out_1: { x: 44, y: 81, side: 'bottom' },
          rf_out_2: { x: 92, y: 81, side: 'bottom' },
        },
      };
    case 'televes_5363':
      return {
        kind,
        width: 196,
        height: 132,
        ports: {
          rf_in_terr: { x: 52, y: 12, side: 'top' },
          rf_in_sat: { x: 144, y: 12, side: 'top' },
          rf_out: { x: 98, y: 120, side: 'bottom' },
        },
      };
    case 'broadband_amp': {
      const width = 184;
      const height = 136;
      const ports: Record<string, PortAnchor> = {};
      const inPorts = model.ports.filter((p) => p.role === 'rf' && p.direction === 'in');
      const outPorts = model.ports.filter((p) => p.role === 'rf' && p.direction === 'out');
      inPorts.forEach((p, i) => {
        ports[p.id] = { x: Math.round((width * (i + 1)) / (inPorts.length + 1)), y: 12, side: 'top' };
      });
      outPorts.forEach((p, i) => {
        ports[p.id] = { x: Math.round((width * (i + 1)) / (outPorts.length + 1)), y: height - 12, side: 'bottom' };
      });
      return { kind, width, height, ports };
    }
    case 'programmable_headend': {
      const width = 228;
      const height = 150;
      const ports: Record<string, PortAnchor> = {};
      const inPorts = model.ports.filter((p) => p.role === 'rf' && p.direction === 'in');
      const outPorts = model.ports.filter((p) => p.role === 'rf' && p.direction === 'out');
      inPorts.forEach((p, i) => {
        ports[p.id] = { x: Math.round((width * (i + 1)) / (inPorts.length + 1)), y: 12, side: 'top' };
      });
      outPorts.forEach((p, i) => {
        ports[p.id] = { x: Math.round((width * (i + 1)) / (outPorts.length + 1)), y: height - 12, side: 'bottom' };
      });
      return { kind, width, height, ports };
    }
    case 'attenuator_variable':
      return {
        kind,
        width: 86,
        height: 52,
        ports: {
          rf_in: { x: 8, y: 26, side: 'left' },
          rf_out: { x: 78, y: 26, side: 'right' },
        },
      };
    case 'attenuator_fixed':
      return {
        kind,
        width: 86,
        height: 28,
        ports: {
          rf_in: { x: 8, y: 14, side: 'left' },
          rf_out: { x: 78, y: 14, side: 'right' },
        },
      };
    case 'rits_output':
      return {
        kind,
        width: 170,
        height: 150,
        // Boca del tub corrugat: dos cables (MATV+SAT1 i MATV+SAT2) hi entren per dalt
        ports: {
          rf_in: { x: 32, y: 14, side: 'top' },
          rf_in_2: { x: 48, y: 14, side: 'top' },
        },
      };
    case 'generic':
    default:
      return { kind: 'generic', width: 120, height: 64, ports: genericPorts(model, 120, 64) };
  }
}

function swapPair(ports: Record<string, PortAnchor>, a: string, b: string): Record<string, PortAnchor> {
  const pa = ports[a];
  const pb = ports[b];
  if (!pa || !pb) return ports;
  return { ...ports, [a]: pb, [b]: pa };
}

/**
 * Geometria física d'un equip. Si el node té els connectors d'un bus Z intercanviats
 * (pont «girat»), el connector lògic A es dibuixa a la posició del B i viceversa.
 */
export function getPhysicalLayout(model: CatalogEquipmentModel, settings?: NodeSettings): PhysicalLayout {
  const base = baseLayout(model);
  let ports = base.ports;
  const missing = model.ports.filter((p) => !ports[p.id]);
  if (missing.length > 0) {
    const fallback = genericPorts(model, base.width, base.height);
    ports = { ...ports };
    for (const p of missing) {
      const anchor = fallback[p.id];
      if (anchor) ports[p.id] = anchor;
    }
  }
  if (settings?.zInSwapped) ports = swapPair(ports, 'rf_in_a', 'rf_in_b');
  if (settings?.zOutSwapped) ports = swapPair(ports, 'rf_out_a', 'rf_out_b');
  return ports === base.ports ? base : { ...base, ports };
}

export { zBusRow } from '../../domain/rack/rackLayout';
