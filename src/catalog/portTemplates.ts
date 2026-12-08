import type { PortSpec, ZBridgeFamily } from '../contracts';

export function buildAntennaPorts(): PortSpec[] {
  return [
    {
      id: 'rf_out',
      labelCa: 'Sortida RF (75 Ω)',
      labelEs: 'Salida RF (75 Ω)',
      role: 'rf',
      direction: 'out',
      connector: 'F_female',
      acceptedLinkTypes: ['coax_rg6', 'direct_f'],
      impedanceOhm: 75,
      maxConnections: 1,
      supportsCoaxDcPass: false,
    },
  ];
}

export function buildMonocanalPorts(
  zBridgeFamily: ZBridgeFamily,
  connector: 'F_female' | 'IEC_female' = 'F_female',
): PortSpec[] {
  return [
    {
      id: 'rf_in_a',
      labelCa: 'Entrada RF A (bus Z)',
      labelEs: 'Entrada RF A (bus Z)',
      role: 'rf',
      direction: 'in',
      connector,
      acceptedLinkTypes: ['coax_rg6', 'bridge_z', 'direct_f'],
      zBridgeFamily,
      impedanceOhm: 75,
      maxConnections: 1,
      requires75OhmTerminationWhenUnused: true,
    },
    {
      id: 'rf_in_b',
      labelCa: 'Pas / desmescla RF B (bus Z)',
      labelEs: 'Paso / desmezcla RF B (bus Z)',
      role: 'rf',
      direction: 'loop_out',
      connector,
      acceptedLinkTypes: ['coax_rg6', 'bridge_z', 'direct_f'],
      zBridgeFamily,
      impedanceOhm: 75,
      maxConnections: 1,
      requires75OhmTerminationWhenUnused: true,
    },
    {
      id: 'rf_out_a',
      labelCa: 'Mescla sortida RF A (bus Z)',
      labelEs: 'Mezcla salida RF A (bus Z)',
      role: 'rf',
      direction: 'mix_in',
      connector,
      acceptedLinkTypes: ['coax_rg6', 'bridge_z', 'direct_f'],
      zBridgeFamily,
      impedanceOhm: 75,
      maxConnections: 1,
      requires75OhmTerminationWhenUnused: true,
    },
    {
      id: 'rf_out_b',
      labelCa: 'Sortida RF B (bus Z)',
      labelEs: 'Salida RF B (bus Z)',
      role: 'rf',
      direction: 'out',
      connector,
      acceptedLinkTypes: ['coax_rg6', 'bridge_z', 'direct_f'],
      zBridgeFamily,
      impedanceOhm: 75,
      maxConnections: 1,
      requires75OhmTerminationWhenUnused: true,
    },
    {
      id: 'dc_in',
      labelCa: 'Alimentació +24 Vcc (PWR, pas al mòdul veí)',
      labelEs: 'Alimentación +24 Vcc (PWR, paso al módulo vecino)',
      role: 'dc_power',
      // Connector PWR amb pas: rep l'alimentació d'un costat i la passa al mòdul contigu.
      direction: 'bidirectional',
      connector: 'DC_bus',
      acceptedLinkTypes: ['dc_power'],
      impedanceOhm: null,
      maxConnections: 2,
    },
  ];
}

export function buildTwoPortAttenuatorPorts(outConnector: 'F_female' | 'F_male'): PortSpec[] {
  return [
    {
      id: 'rf_in',
      labelCa: 'Entrada RF',
      labelEs: 'Entrada RF',
      role: 'rf',
      direction: 'in',
      connector: 'F_female',
      acceptedLinkTypes: ['coax_rg6', 'direct_f'],
      impedanceOhm: 75,
      maxConnections: 1,
      supportsCoaxDcPass: true,
    },
    {
      id: 'rf_out',
      labelCa: 'Sortida RF',
      labelEs: 'Salida RF',
      role: 'rf',
      direction: 'out',
      connector: outConnector,
      acceptedLinkTypes: outConnector === 'F_male' ? ['direct_f'] : ['coax_rg6', 'direct_f'],
      impedanceOhm: 75,
      maxConnections: 1,
      supportsCoaxDcPass: true,
    },
  ];
}

export function buildSplitter2WayPorts(dcPass: boolean): PortSpec[] {
  return [
    {
      id: 'rf_in',
      labelCa: 'Entrada RF',
      labelEs: 'Entrada RF',
      role: 'rf',
      direction: 'in',
      connector: 'F_female',
      acceptedLinkTypes: ['coax_rg6', 'direct_f'],
      impedanceOhm: 75,
      maxConnections: 1,
      supportsCoaxDcPass: dcPass,
    },
    {
      id: 'rf_out_1',
      labelCa: 'Sortida 1',
      labelEs: 'Salida 1',
      role: 'rf',
      direction: 'out',
      connector: 'F_female',
      acceptedLinkTypes: ['coax_rg6', 'direct_f'],
      impedanceOhm: 75,
      maxConnections: 1,
      supportsCoaxDcPass: dcPass,
      requires75OhmTerminationWhenUnused: true,
    },
    {
      id: 'rf_out_2',
      labelCa: 'Sortida 2',
      labelEs: 'Salida 2',
      role: 'rf',
      direction: 'out',
      connector: 'F_female',
      acceptedLinkTypes: ['coax_rg6', 'direct_f'],
      impedanceOhm: 75,
      maxConnections: 1,
      supportsCoaxDcPass: dcPass,
      requires75OhmTerminationWhenUnused: true,
    },
  ];
}

export function buildLoad75OhmPorts(connector: 'F_male' | 'IEC_male' = 'F_male'): PortSpec[] {
  return [
    {
      id: 'rf_term',
      labelCa: 'Connexió terminal 75 Ω',
      labelEs: 'Conexión terminal 75 Ω',
      role: 'rf',
      direction: 'bidirectional',
      connector,
      acceptedLinkTypes: ['direct_f'],
      impedanceOhm: 75,
      maxConnections: 1,
    },
  ];
}

export function buildPowerSupplyPorts(): PortSpec[] {
  return [
    {
      id: 'dc_out',
      labelCa: 'Sortida +24 Vcc',
      labelEs: 'Salida +24 Vcc',
      role: 'dc_power',
      direction: 'out',
      connector: 'DC_bus',
      acceptedLinkTypes: ['dc_power'],
      impedanceOhm: null,
      maxConnections: 16,
    },
  ];
}

export function buildZBridgePorts(
  zBridgeFamily: ZBridgeFamily,
  connector: 'F_male' | 'IEC_male' = 'F_male',
): PortSpec[] {
  const kind = connector === 'IEC_male' ? 'IEC' : 'F';
  return [
    {
      id: 'end_a',
      labelCa: `Extrem A (${kind} mascle)`,
      labelEs: `Extremo A (${kind} macho)`,
      role: 'rf',
      direction: 'bidirectional',
      connector,
      acceptedLinkTypes: ['bridge_z'],
      zBridgeFamily,
      impedanceOhm: 75,
      maxConnections: 1,
    },
    {
      id: 'end_b',
      labelCa: `Extrem B (${kind} mascle)`,
      labelEs: `Extremo B (${kind} macho)`,
      role: 'rf',
      direction: 'bidirectional',
      connector,
      acceptedLinkTypes: ['bridge_z'],
      zBridgeFamily,
      impedanceOhm: 75,
      maxConnections: 1,
    },
  ];
}

export function buildCoaxCablePorts(): PortSpec[] {
  return [
    {
      id: 'end_a',
      labelCa: 'Connector F extrem A',
      labelEs: 'Conector F extremo A',
      role: 'rf',
      direction: 'bidirectional',
      connector: 'F_male',
      acceptedLinkTypes: ['coax_rg6'],
      impedanceOhm: 75,
      maxConnections: 1,
      supportsCoaxDcPass: true,
    },
    {
      id: 'end_b',
      labelCa: 'Connector F extrem B',
      labelEs: 'Conector F extremo B',
      role: 'rf',
      direction: 'bidirectional',
      connector: 'F_male',
      acceptedLinkTypes: ['coax_rg6'],
      impedanceOhm: 75,
      maxConnections: 1,
      supportsCoaxDcPass: true,
    },
  ];
}

export function buildFiAmplifierMixerPorts(): PortSpec[] {
  return [
    {
      id: 'rf_in_terr',
      labelCa: 'Entrada VHF/UHF (pas passiu MATV)',
      labelEs: 'Entrada VHF/UHF (paso pasivo MATV)',
      role: 'rf',
      direction: 'in',
      connector: 'F_female',
      acceptedLinkTypes: ['coax_rg6', 'direct_f'],
      impedanceOhm: 75,
      maxConnections: 1,
      supportsCoaxDcPass: false,
    },
    {
      id: 'rf_in_sat',
      labelCa: 'Entrada FI satèl·lit (950–2150 MHz)',
      labelEs: 'Entrada FI satélite (950–2150 MHz)',
      role: 'rf',
      direction: 'in',
      connector: 'F_female',
      acceptedLinkTypes: ['coax_rg6', 'direct_f'],
      impedanceOhm: 75,
      maxConnections: 1,
      supportsCoaxDcPass: true,
    },
    {
      id: 'rf_out',
      labelCa: 'Sortida RF (MATV + FI SAT)',
      labelEs: 'Salida RF (MATV + FI SAT)',
      role: 'rf',
      direction: 'out',
      connector: 'F_female',
      acceptedLinkTypes: ['coax_rg6', 'direct_f'],
      impedanceOhm: 75,
      maxConnections: 1,
      supportsCoaxDcPass: false,
      requires75OhmTerminationWhenUnused: true,
    },
  ];
}

export function buildMixerMatv2SatPorts(): PortSpec[] {
  return [
    {
      id: 'rf_in_terr',
      labelCa: 'Entrada MATV (47–790 MHz)',
      labelEs: 'Entrada MATV (47–790 MHz)',
      role: 'rf',
      direction: 'in',
      connector: 'F_female',
      acceptedLinkTypes: ['coax_rg6', 'direct_f'],
      impedanceOhm: 75,
      maxConnections: 1,
      supportsCoaxDcPass: false,
    },
    {
      id: 'rf_in_sat1',
      labelCa: 'Entrada SAT 1 (950–2400 MHz)',
      labelEs: 'Entrada SAT 1 (950–2400 MHz)',
      role: 'rf',
      direction: 'in',
      connector: 'F_female',
      acceptedLinkTypes: ['coax_rg6', 'direct_f'],
      impedanceOhm: 75,
      maxConnections: 1,
      supportsCoaxDcPass: true,
    },
    {
      id: 'rf_in_sat2',
      labelCa: 'Entrada SAT 2 (950–2400 MHz)',
      labelEs: 'Entrada SAT 2 (950–2400 MHz)',
      role: 'rf',
      direction: 'in',
      connector: 'F_female',
      acceptedLinkTypes: ['coax_rg6', 'direct_f'],
      impedanceOhm: 75,
      maxConnections: 1,
      supportsCoaxDcPass: true,
    },
    {
      id: 'rf_out_1',
      labelCa: 'Sortida 1 (MATV + SAT 1)',
      labelEs: 'Salida 1 (MATV + SAT 1)',
      role: 'rf',
      direction: 'out',
      connector: 'F_female',
      acceptedLinkTypes: ['coax_rg6', 'direct_f'],
      impedanceOhm: 75,
      maxConnections: 1,
      supportsCoaxDcPass: true,
      requires75OhmTerminationWhenUnused: true,
    },
    {
      id: 'rf_out_2',
      labelCa: 'Sortida 2 (MATV + SAT 2)',
      labelEs: 'Salida 2 (MATV + SAT 2)',
      role: 'rf',
      direction: 'out',
      connector: 'F_female',
      acceptedLinkTypes: ['coax_rg6', 'direct_f'],
      impedanceOhm: 75,
      maxConnections: 1,
      supportsCoaxDcPass: true,
      requires75OhmTerminationWhenUnused: true,
    },
  ];
}

export interface MultibandInputSpec {
  id: string;
  labelCa: string;
  labelEs: string;
  dcPass?: boolean;
}

export function buildMultibandAmplifierPorts(
  inputs: MultibandInputSpec[],
  outputCount: 1 | 2 = 1,
  outputLabels?: [string, string],
): PortSpec[] {
  const inPorts: PortSpec[] = inputs.map((inp) => ({
    id: inp.id,
    labelCa: inp.labelCa,
    labelEs: inp.labelEs,
    role: 'rf',
    direction: 'in',
    connector: 'F_female',
    acceptedLinkTypes: ['coax_rg6', 'direct_f'],
    impedanceOhm: 75,
    maxConnections: 1,
    supportsCoaxDcPass: Boolean(inp.dcPass),
  }));

  if (outputCount === 2) {
    return [
      ...inPorts,
      {
        id: 'rf_out_1',
        labelCa: outputLabels?.[0] ?? 'Sortida RF 1',
        labelEs: outputLabels?.[0] ?? 'Salida RF 1',
        role: 'rf',
        direction: 'out',
        connector: 'F_female',
        acceptedLinkTypes: ['coax_rg6', 'direct_f'],
        impedanceOhm: 75,
        maxConnections: 1,
        requires75OhmTerminationWhenUnused: true,
      },
      {
        id: 'rf_out_2',
        labelCa: outputLabels?.[1] ?? 'Sortida RF 2',
        labelEs: outputLabels?.[1] ?? 'Salida RF 2',
        role: 'rf',
        direction: 'out',
        connector: 'F_female',
        acceptedLinkTypes: ['coax_rg6', 'direct_f'],
        impedanceOhm: 75,
        maxConnections: 1,
        requires75OhmTerminationWhenUnused: true,
      },
    ];
  }

  return [
    ...inPorts,
    {
      id: 'rf_out',
      labelCa: 'Sortida RF',
      labelEs: 'Salida RF',
      role: 'rf',
      direction: 'out',
      connector: 'F_female',
      acceptedLinkTypes: ['coax_rg6', 'direct_f'],
      impedanceOhm: 75,
      maxConnections: 1,
      requires75OhmTerminationWhenUnused: true,
    },
  ];
}

/** Repartidor d'N sortides (N = 2, 3 o 4) amb entrada F i sortides que cal carregar si queden lliures. */
export function buildSplitterPorts(outputs: 2 | 3 | 4, dcPass: boolean): PortSpec[] {
  const [input] = buildSplitter2WayPorts(dcPass);
  const outs: PortSpec[] = Array.from({ length: outputs }, (_, i) => ({
    id: `rf_out_${i + 1}`,
    labelCa: `Sortida ${i + 1}`,
    labelEs: `Salida ${i + 1}`,
    role: 'rf',
    direction: 'out',
    connector: 'F_female',
    acceptedLinkTypes: ['coax_rg6', 'direct_f'],
    impedanceOhm: 75,
    maxConnections: 1,
    supportsCoaxDcPass: dcPass,
    requires75OhmTerminationWhenUnused: true,
  }));
  return [input, ...outs];
}

/** Mesclador terrestre + 1 SAT amb una sola sortida (MATV + SAT). */
export function buildMixerTerrSatPorts(): PortSpec[] {
  const [terr, sat1] = buildMixerMatv2SatPorts();
  return [
    terr,
    { ...sat1, labelCa: 'Entrada SAT (950–2400 MHz)', labelEs: 'Entrada SAT (950–2400 MHz)' },
    {
      id: 'rf_out_1',
      labelCa: 'Sortida (MATV + SAT)',
      labelEs: 'Salida (MATV + SAT)',
      role: 'rf',
      direction: 'out',
      connector: 'F_female',
      acceptedLinkTypes: ['coax_rg6', 'direct_f'],
      impedanceOhm: 75,
      maxConnections: 1,
      supportsCoaxDcPass: true,
      requires75OhmTerminationWhenUnused: true,
    },
  ];
}
