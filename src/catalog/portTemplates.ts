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

export function buildMonocanalPorts(zBridgeFamily: ZBridgeFamily): PortSpec[] {
  return [
    {
      id: 'rf_in_a',
      labelCa: 'Entrada RF A (bus Z)',
      labelEs: 'Entrada RF A (bus Z)',
      role: 'rf',
      direction: 'in',
      connector: 'F_female',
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
      connector: 'F_female',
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
      connector: 'F_female',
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
      connector: 'F_female',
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

export function buildLoad75OhmPorts(): PortSpec[] {
  return [
    {
      id: 'rf_term',
      labelCa: 'Connexió terminal 75 Ω',
      labelEs: 'Conexión terminal 75 Ω',
      role: 'rf',
      direction: 'bidirectional',
      connector: 'F_male',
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

export function buildZBridgePorts(zBridgeFamily: ZBridgeFamily): PortSpec[] {
  return [
    {
      id: 'end_a',
      labelCa: 'Extrem A (F mascle)',
      labelEs: 'Extremo A (F macho)',
      role: 'rf',
      direction: 'bidirectional',
      connector: 'F_male',
      acceptedLinkTypes: ['bridge_z'],
      zBridgeFamily,
      impedanceOhm: 75,
      maxConnections: 1,
    },
    {
      id: 'end_b',
      labelCa: 'Extrem B (F mascle)',
      labelEs: 'Extremo B (F macho)',
      role: 'rf',
      direction: 'bidirectional',
      connector: 'F_male',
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
