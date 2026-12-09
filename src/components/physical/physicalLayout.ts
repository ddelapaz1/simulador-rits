import { isSplitterSubtype } from '../../catalog/classify';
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
  | 'fagor_nex_mono'
  | 'alcad_zg_mono'
  | 'generic_mono'
  | 'televes_t12_psu'
  | 'generic_psu'
  | 'alcad_as125_psu'
  | 'fagor_sps_psu'
  | 'ikusi_szb_psu'
  | 'antenna_yagi'
  | 'antenna_fm'
  | 'antenna_dab'
  | 'antenna_fm_dab'
  | 'antenna_dish'
  | 'load_75'
  | 'splitter'
  | 'mixer_matv_sat'
  | 'televes_5363'
  | 'broadband_amp'
  | 'programmable_headend'
  | 'attenuator_variable'
  | 'attenuator_fixed'
  | 'rits_output'
  | 'generic';

export type AnchorSide = 'left' | 'right' | 'top' | 'bottom';

/**
 * Com està muntat el connector F respecte de la vista frontal:
 * - `front`: el connector mira cap a l'observador (mòduls T12/SZB): es veu de cara.
 * - `edge`: el connector surt pel cantell de l'equip, paral·lel al frontal (repartidors,
 *   mescladors, amplificadors de banda ampla…): es veu de perfil i el connector F del cable
 *   hi entra lateralment, en el mateix eix. Les coordenades `x`/`y` són la punta del connector.
 */
export type ConnectorMount = 'front' | 'edge';

export interface PortAnchor {
  x: number;
  y: number;
  side: AnchorSide;
  mount?: ConnectorMount;
  /**
   * Connector de cantell situat darrere d'un altre (més a prop del fons de l'equip): vist de
   * front queda gairebé tapat. Es dibuixa una mica desplaçat i enfosquit perquè es pugui
   * distingir i connectar.
   */
  rear?: boolean;
}

/** Gir que porta l'eix local (−y, cap enfora) a la direcció del cantell on surt el connector. */
export const SIDE_ANGLE: Record<AnchorSide, number> = { top: 0, right: 90, bottom: 180, left: 270 };

/** Longitud d'un connector F femella vist de perfil (femella hexagonal + rosca), en px. */
export const EDGE_CONNECTOR_LENGTH = 14;
/** Distància de la punta del connector al cantell del cos de l'equip. */
const TIP_INSET = 2;
/** Posició del cantell del cos quan hi ha connectors laterals. */
export const EDGE_BODY_INSET = TIP_INSET + EDGE_CONNECTOR_LENGTH;

function edge(x: number, y: number, side: AnchorSide): PortAnchor {
  return { x, y, side, mount: 'edge' };
}

/** Reparteix `n` posicions dins [from, to] amb marges iguals. */
function spread(n: number, from: number, to: number): number[] {
  return Array.from({ length: n }, (_, i) => Math.round(from + ((to - from) * (i + 1)) / (n + 1)));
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
    if (model.rfSpecs.zBridgeFamily === 'FAGOR_NEX') return 'fagor_nex_mono';
    if (model.rfSpecs.zBridgeFamily === 'ALCAD_ZG') return 'alcad_zg_mono';
    return 'generic_mono';
  }
  if (model.subtype === 'power_supply') {
    if (model.manufacturer === 'Televés') return 'televes_t12_psu';
    if (model.id === 'alcad-as-125') return 'alcad_as125_psu';
    if (model.id === 'fagor-sps-523') return 'fagor_sps_psu';
    if (model.id === 'ikusi-2250') return 'ikusi_szb_psu';
    return 'generic_psu';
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
  if (isSplitterSubtype(model.subtype)) return 'splitter';
  if (model.subtype === 'mixer_matv_sat') return 'mixer_matv_sat';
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

/**
 * Mòdul Fagor NEXUM (NEX 645): dues F d'entrada a dalt, connector +24 V al mig i dues F
 * de sortida a baix, totes al frontal (mesurat sobre la foto del fabricant, 300 px d'alt).
 */
export const MONO_NEX_PORTS: Record<string, PortAnchor> = {
  rf_in_a: { x: 30, y: 57, side: 'left' },
  rf_in_b: { x: 30, y: 82, side: 'right' },
  dc_in: { x: 31, y: 163, side: 'bottom' },
  rf_out_a: { x: 30, y: 209, side: 'left' },
  rf_out_b: { x: 30, y: 234, side: 'right' },
};

/**
 * Mòdul Alcad 905-ZG (ZG-421): dues preses IEC d'entrada a dalt, connector +24 V al mig i
 * dues preses IEC de sortida a baix, al frontal (mesurat sobre la foto, 280 px d'alt).
 */
export const MONO_ZG_PORTS: Record<string, PortAnchor> = {
  rf_in_a: { x: 28, y: 35, side: 'left' },
  rf_in_b: { x: 28, y: 59, side: 'right' },
  dc_in: { x: 28, y: 163, side: 'bottom' },
  rf_out_a: { x: 28, y: 219, side: 'left' },
  rf_out_b: { x: 28, y: 246, side: 'right' },
};

/**
 * Mòdul Ikusi SZB (SZB-148, SZB+550): les dues F d'entrada surten pel cantell superior i les
 * dues de sortida per l'inferior, l'una darrere de l'altra (a la tapa negra de cada extrem).
 * Vist de front només es veu la davantera; la del darrere es desplaça 9 px per poder-la
 * distingir. L'alimentació arriba per la base del suport (no hi ha connector al frontal):
 * `dc_in` se situa al LED «+24».
 */
export const MONO_SZB_PORTS: Record<string, PortAnchor> = {
  rf_in_a: { x: 24, y: 2, side: 'top', mount: 'edge' },
  rf_in_b: { x: 33, y: 2, side: 'top', mount: 'edge', rear: true },
  dc_in: { x: 28, y: 204, side: 'bottom' },
  rf_out_a: { x: 24, y: 298, side: 'bottom', mount: 'edge' },
  rf_out_b: { x: 33, y: 298, side: 'bottom', mount: 'edge', rear: true },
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
    result[p.id] = edge(TIP_INSET, (height * (i + 1)) / (left.length + 1), 'left');
  });
  right.forEach((p, i) => {
    result[p.id] = edge(width - TIP_INSET, (height * (i + 1)) / (right.length + 1), 'right');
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
    case 'fagor_nex_mono':
      return { kind, width: 56, height: 300, ports: MONO_NEX_PORTS };
    case 'alcad_zg_mono':
      return { kind, width: 56, height: 280, ports: MONO_ZG_PORTS };
    case 'ikusi_szb_mono':
      return { kind, width: 56, height: 300, ports: MONO_SZB_PORTS };
    case 'generic_mono':
      return { kind, width: 56, height: 286, ports: MONO_GENERIC_PORTS };
    case 'televes_t12_psu':
      return {
        kind,
        width: 104,
        height: 300,
        ports: { dc_out: { x: 52, y: 192.5, side: 'bottom' } },
      };
    case 'alcad_as125_psu':
      // Alcad AS-125: sortida al connector «BUS» del frontal (mesurat sobre la foto).
      return { kind, width: 88, height: 300, ports: { dc_out: { x: 54, y: 141, side: 'right' } } };
    case 'fagor_sps_psu':
      // Fagor SPS 523: connector +24 V negre a l'etiqueta superior.
      return { kind, width: 92, height: 300, ports: { dc_out: { x: 25, y: 85, side: 'bottom' } } };
    case 'ikusi_szb_psu':
      // Ikusi SZB-214: els +24 V passen per la base del suport (com els mòduls SZB).
      return { kind, width: 78, height: 300, ports: { dc_out: { x: 39, y: 92, side: 'bottom' } } };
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
    case 'splitter': {
      const outs = model.ports.filter((p) => p.role === 'rf' && p.direction === 'out');
      const width = Math.max(84, outs.length * 30 + 24);
      const height = 80;
      const ports: Record<string, PortAnchor> = {};
      const inPort = model.ports.find((p) => p.role === 'rf' && p.direction === 'in');
      if (inPort) ports[inPort.id] = edge(width / 2, TIP_INSET, 'top');
      spread(outs.length, 0, width).forEach((x, i) => {
        ports[outs[i].id] = edge(x, height - TIP_INSET, 'bottom');
      });
      return { kind, width, height, ports };
    }
    case 'mixer_matv_sat': {
      // Com el Televés 740710 (ESW201LTE): entrades SAT/A · TER · SAT/B al cantell superior
      // i sortides SAT/A+TER i SAT/B+TER al cantell inferior.
      const twoSat = model.ports.some((p) => p.id === 'rf_in_sat2');
      const width = twoSat ? 156 : 116;
      const height = 116;
      const top = TIP_INSET;
      const bottom = height - TIP_INSET;
      const ports: Record<string, PortAnchor> = twoSat
        ? {
            rf_in_sat1: edge(38, top, 'top'),
            rf_in_terr: edge(78, top, 'top'),
            rf_in_sat2: edge(118, top, 'top'),
            rf_out_1: edge(38, bottom, 'bottom'),
            rf_out_2: edge(118, bottom, 'bottom'),
          }
        : {
            rf_in_sat1: edge(36, top, 'top'),
            rf_in_terr: edge(80, top, 'top'),
            rf_out_1: edge(58, bottom, 'bottom'),
          };
      return { kind, width, height, ports };
    }
    case 'televes_5363':
      return {
        kind,
        width: 196,
        height: 132,
        ports: {
          rf_in_terr: edge(52, TIP_INSET, 'top'),
          rf_in_sat: edge(144, TIP_INSET, 'top'),
          rf_out: edge(98, 132 - TIP_INSET, 'bottom'),
        },
      };
    case 'broadband_amp': {
      const width = 184;
      const height = 136;
      const ports: Record<string, PortAnchor> = {};
      const inPorts = model.ports.filter((p) => p.role === 'rf' && p.direction === 'in');
      const outPorts = model.ports.filter((p) => p.role === 'rf' && p.direction === 'out');
      inPorts.forEach((p, i) => {
        ports[p.id] = edge(Math.round((width * (i + 1)) / (inPorts.length + 1)), TIP_INSET, 'top');
      });
      outPorts.forEach((p, i) => {
        ports[p.id] = edge(Math.round((width * (i + 1)) / (outPorts.length + 1)), height - TIP_INSET, 'bottom');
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
        ports[p.id] = edge(Math.round((width * (i + 1)) / (inPorts.length + 1)), TIP_INSET, 'top');
      });
      outPorts.forEach((p, i) => {
        ports[p.id] = edge(Math.round((width * (i + 1)) / (outPorts.length + 1)), height - TIP_INSET, 'bottom');
      });
      return { kind, width, height, ports };
    }
    case 'attenuator_variable':
      return {
        kind,
        width: 86,
        height: 52,
        ports: {
          rf_in: edge(TIP_INSET, 26, 'left'),
          rf_out: edge(86 - TIP_INSET, 26, 'right'),
        },
      };
    case 'attenuator_fixed':
      return {
        kind,
        width: 86,
        height: 28,
        ports: {
          rf_in: edge(TIP_INSET, 14, 'left'),
          rf_out: edge(86 - TIP_INSET, 14, 'right'),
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
