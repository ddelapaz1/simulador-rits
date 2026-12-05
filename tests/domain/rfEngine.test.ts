import { describe, expect, it } from 'vitest';
import type {
  CatalogEquipmentModel,
  FaultSpec,
  PracticeScenario,
  ProjectDocument,
} from '../../src/contracts';
import {
  aggregatePowerDbuv,
  fieldStrengthToTerminalDbuv,
  getAntennaGainAtFreq,
  roundToStep,
  simulateHeadend,
  validateLink,
} from '../../src/domain';

function makeCatalog(): Record<string, CatalogEquipmentModel> {
  const coax10m2db: CatalogEquipmentModel = {
    id: 'coax-test',
    family: 'passive',
    subtype: 'coax_rg6',
    manufacturer: 'Test',
    reference: 'RG6-20',
    nameCa: 'Cable coaxial RG-6 test (20 dB/100m)',
    nameEs: 'Cable coaxial RG-6 test',
    descriptionCa: 'Cable de prova amb 20 dB/100 m plans en UHF.',
    isDidactic: true,
    activeInPhase1: true,
    ports: [],
    rfSpecs: {
      freqRangeMhz: [470, 694],
      coaxAttenuationDbPer100m: [
        { freqMhz: 470, dbPer100m: 20 },
        { freqMhz: 694, dbPer100m: 20 },
      ],
    },
    provenance: [],
    unknownFields: [],
  };

  const bridgeZ: CatalogEquipmentModel = {
    id: 'bridge-z-t12',
    family: 'passive',
    subtype: 'bridge_z',
    manufacturer: 'Test',
    reference: 'Z-T12',
    nameCa: 'Pont Z T12',
    nameEs: 'Puente Z T12',
    descriptionCa: 'Pont Z rígida família T12.',
    isDidactic: true,
    activeInPhase1: true,
    ports: [],
    rfSpecs: {
      freqRangeMhz: [470, 694],
      bridgeInsertionLossDb: 0,
      zBridgeFamily: 'T12',
    },
    provenance: [],
    unknownFields: [],
  };

  const bridgeSzB: CatalogEquipmentModel = {
    id: 'bridge-z-szb',
    family: 'passive',
    subtype: 'bridge_z',
    manufacturer: 'Test',
    reference: 'Z-SZB',
    nameCa: 'Pont Z SZB',
    nameEs: 'Puente Z SZB',
    descriptionCa: 'Pont Z família SZB.',
    isDidactic: true,
    activeInPhase1: true,
    ports: [],
    rfSpecs: {
      freqRangeMhz: [470, 694],
      bridgeInsertionLossDb: 0,
      zBridgeFamily: 'SZB',
    },
    provenance: [],
    unknownFields: [],
  };

  const antUhf: CatalogEquipmentModel = {
    id: 'ant-uhf',
    family: 'antenna_uhf',
    manufacturer: 'Test',
    reference: 'ANT-17',
    nameCa: 'Antena UHF 17 dBi',
    nameEs: 'Antena UHF 17 dBi',
    descriptionCa: 'Antena de referència.',
    isDidactic: true,
    activeInPhase1: true,
    ports: [
      {
        id: 'rf_out',
        labelCa: 'Sortida RF',
        labelEs: 'Salida RF',
        role: 'rf',
        direction: 'out',
        connector: 'F_female',
        acceptedLinkTypes: ['coax_rg6'],
        impedanceOhm: 75,
        maxConnections: 1,
      },
    ],
    rfSpecs: {
      freqRangeMhz: [470, 694],
      gainDbi: 17,
    },
    provenance: [],
    unknownFields: [],
  };

  const atten10Db: CatalogEquipmentModel = {
    id: 'atten-10db',
    family: 'passive',
    subtype: 'attenuator_fixed',
    manufacturer: 'Test',
    reference: 'ATT-10',
    nameCa: 'Atenuador fix 10 dB',
    nameEs: 'Atenuador fijo 10 dB',
    descriptionCa: 'Atenuador d’inserció de 10 dB.',
    isDidactic: true,
    activeInPhase1: true,
    ports: [
      {
        id: 'rf_in',
        labelCa: 'Entrada',
        labelEs: 'Entrada',
        role: 'rf',
        direction: 'in',
        connector: 'F_female',
        acceptedLinkTypes: ['coax_rg6', 'direct_f'],
        impedanceOhm: 75,
        maxConnections: 1,
      },
      {
        id: 'rf_out',
        labelCa: 'Sortida',
        labelEs: 'Salida',
        role: 'rf',
        direction: 'out',
        connector: 'F_female',
        acceptedLinkTypes: ['coax_rg6', 'direct_f'],
        impedanceOhm: 75,
        maxConnections: 1,
      },
    ],
    rfSpecs: {
      freqRangeMhz: [470, 694],
      fixedAttenuationDb: 10,
    },
    provenance: [],
    unknownFields: [],
  };

  const monoT12: CatalogEquipmentModel = {
    id: 'mono-t12',
    family: 'monocanal_uhf',
    manufacturer: 'Test',
    reference: 'MONO-T12',
    nameCa: 'Amplificador monocanal T12',
    nameEs: 'Amplificador monocanal T12',
    descriptionCa: 'Monocanal amb pèrdues Z diferenciades (1.5 dB entrada / 2.5 dB sortida).',
    isDidactic: true,
    activeInPhase1: true,
    ports: [
      {
        id: 'rf_in_a',
        labelCa: 'Entrada Z A',
        labelEs: 'Entrada Z A',
        role: 'rf',
        direction: 'in',
        connector: 'F_female',
        acceptedLinkTypes: ['coax_rg6', 'bridge_z'],
        zBridgeFamily: 'T12',
        impedanceOhm: 75,
        maxConnections: 1,
      },
      {
        id: 'rf_in_b',
        labelCa: 'Sortida pas Z B',
        labelEs: 'Salida paso Z B',
        role: 'rf',
        direction: 'loop_out',
        connector: 'F_female',
        acceptedLinkTypes: ['bridge_z', 'direct_f', 'coax_rg6'],
        zBridgeFamily: 'T12',
        impedanceOhm: 75,
        maxConnections: 1,
        requires75OhmTerminationWhenUnused: true,
      },
      {
        id: 'rf_out_a',
        labelCa: 'Mescla sortida Z A',
        labelEs: 'Mezcla salida Z A',
        role: 'rf',
        direction: 'mix_in',
        connector: 'F_female',
        acceptedLinkTypes: ['bridge_z', 'direct_f', 'coax_rg6'],
        zBridgeFamily: 'T12',
        impedanceOhm: 75,
        maxConnections: 1,
        requires75OhmTerminationWhenUnused: true,
      },
      {
        id: 'rf_out_b',
        labelCa: 'Sortida Z B',
        labelEs: 'Salida Z B',
        role: 'rf',
        direction: 'out',
        connector: 'F_female',
        acceptedLinkTypes: ['coax_rg6', 'bridge_z'],
        zBridgeFamily: 'T12',
        impedanceOhm: 75,
        maxConnections: 1,
      },
      {
        id: 'dc_in',
        labelCa: 'Alimentació +24V',
        labelEs: 'Alimentación +24V',
        role: 'dc_power',
        direction: 'in',
        connector: 'DC_bus',
        acceptedLinkTypes: ['dc_power'],
        impedanceOhm: null,
        maxConnections: 1,
      },
    ],
    rfSpecs: {
      freqRangeMhz: [470, 694],
      channelsSupported: [21, 48],
      nominalGainDb: 48,
      gainRegulationRangeDb: [25, 55],
      inputLoopLossDb: 1.5,
      outputThroughLossDb: 2.5,
      maxInputDbuv: 85,
      maxOutputDbuv: 118,
    },
    powerSpecs: {
      supplyVoltageVdc: 24,
      currentConsumptionMa: 150,
      requiresExternalPsu: true,
    },
    provenance: [],
    unknownFields: [],
  };

  const monoSzb: CatalogEquipmentModel = {
    ...monoT12,
    id: 'mono-szb',
    reference: 'MONO-SZB',
    nameCa: 'Amplificador monocanal SZB',
    ports: monoT12.ports.map((p) =>
      p.zBridgeFamily ? { ...p, zBridgeFamily: 'SZB' } : { ...p },
    ),
  };

  const broadbandUhf: CatalogEquipmentModel = {
    id: 'bb-uhf',
    family: 'broadband_uhf',
    manufacturer: 'Test',
    reference: 'BB-40',
    nameCa: 'Amplificador banda ampla UHF',
    nameEs: 'Amplificador banda ancha UHF',
    descriptionCa: 'Amplificador banda ampla amb retroceso multicanal.',
    isDidactic: true,
    activeInPhase1: true,
    ports: [
      {
        id: 'rf_in',
        labelCa: 'Entrada UHF',
        labelEs: 'Entrada UHF',
        role: 'rf',
        direction: 'in',
        connector: 'F_female',
        acceptedLinkTypes: ['coax_rg6'],
        impedanceOhm: 75,
        maxConnections: 1,
      },
      {
        id: 'rf_out',
        labelCa: 'Sortida UHF',
        labelEs: 'Salida UHF',
        role: 'rf',
        direction: 'out',
        connector: 'F_female',
        acceptedLinkTypes: ['coax_rg6'],
        impedanceOhm: 75,
        maxConnections: 1,
      },
    ],
    rfSpecs: {
      freqRangeMhz: [470, 694],
      nominalGainDb: 40,
      gainRegulationRangeDb: [20, 45],
      maxInputDbuv: 85,
      maxOutputDbuv: 114,
      multichannelBackoffFormula: 'didactic_7_5_log',
    },
    powerSpecs: {
      requiresExternalPsu: false,
    },
    provenance: [],
    unknownFields: [],
  };

  const psu350: CatalogEquipmentModel = {
    id: 'psu-350',
    family: 'accessory_power',
    subtype: 'power_supply',
    manufacturer: 'Test',
    reference: 'PSU-350',
    nameCa: 'Font 24V 350 mA',
    nameEs: 'Fuente 24V 350 mA',
    descriptionCa: 'Font de capçalera de 350 mA màxims.',
    isDidactic: true,
    activeInPhase1: true,
    ports: [
      {
        id: 'dc_out',
        labelCa: 'Sortida +24V',
        labelEs: 'Salida +24V',
        role: 'dc_power',
        direction: 'out',
        connector: 'DC_bus',
        acceptedLinkTypes: ['dc_power'],
        impedanceOhm: null,
        maxConnections: 10,
      },
    ],
    rfSpecs: { freqRangeMhz: [0, 0] },
    powerSpecs: {
      supplyVoltageVdc: 24,
      maxOutputCurrentMa: 350,
    },
    provenance: [],
    unknownFields: [],
  };

  const load75: CatalogEquipmentModel = {
    id: 'load-75',
    family: 'passive',
    subtype: 'load_75ohm',
    manufacturer: 'Test',
    reference: 'R-75',
    nameCa: 'Càrrega terminal 75 Ω',
    nameEs: 'Carga terminal 75 Ω',
    descriptionCa: 'Terminació de 75 Ω connector F mascle.',
    isDidactic: true,
    activeInPhase1: true,
    ports: [
      {
        id: 'rf_term',
        labelCa: 'Terminal 75 Ω',
        labelEs: 'Terminal 75 Ω',
        role: 'rf',
        direction: 'bidirectional',
        connector: 'F_male',
        acceptedLinkTypes: ['direct_f'],
        impedanceOhm: 75,
        maxConnections: 1,
      },
    ],
    rfSpecs: { freqRangeMhz: [47, 2150] },
    provenance: [],
    unknownFields: [],
  };

  const ritsOut: CatalogEquipmentModel = {
    id: 'rits-out',
    family: 'distribution_exit',
    subtype: 'rits_output',
    manufacturer: 'Test',
    reference: 'RITS-OUT',
    nameCa: 'Sortida distribució RITS',
    nameEs: 'Salida distribución RITS',
    descriptionCa: 'Punt de connexió troncal.',
    isDidactic: true,
    activeInPhase1: true,
    ports: [
      {
        id: 'rf_in',
        labelCa: 'Entrada troncal',
        labelEs: 'Entrada troncal',
        role: 'rf',
        direction: 'in',
        connector: 'F_female',
        acceptedLinkTypes: ['coax_rg6'],
        impedanceOhm: 75,
        maxConnections: 1,
      },
    ],
    rfSpecs: { freqRangeMhz: [47, 2150] },
    provenance: [],
    unknownFields: [],
  };

  const rackTest: CatalogEquipmentModel = {
    id: 'rack-test',
    family: 'accessory_power',
    subtype: 'rack_rail',
    manufacturer: 'Test',
    reference: 'RACK-8',
    nameCa: 'Bastidor de prova (8 posicions)',
    nameEs: 'Bastidor de prueba',
    descriptionCa: 'Bastidor T12 de prova.',
    isDidactic: true,
    activeInPhase1: true,
    ports: [],
    rackSpec: { system: 'T12', slots: 8, slotPitchMm: 35 },
    rfSpecs: { freqRangeMhz: [0, 0] },
    provenance: [],
    unknownFields: [],
  };

  return {
    'rack-test': rackTest,
    'coax-test': coax10m2db,
    'bridge-z-t12': bridgeZ,
    'bridge-z-szb': bridgeSzB,
    'ant-uhf': antUhf,
    'atten-10db': atten10Db,
    'mono-t12': monoT12,
    'mono-szb': monoSzb,
    'bb-uhf': broadbandUhf,
    'psu-350': psu350,
    'load-75': load75,
    'rits-out': ritsOut,
  };
}

const RACK_NODE: ProjectDocument['nodes'][number] = {
  id: 'rack-1',
  modelId: 'rack-test',
  position: { x: 100, y: 0 },
  settings: {},
};

/** Munta els mòduls indicats en posicions contigües del bastidor de prova (en l'ordre donat). */
function mountInOrder(
  nodes: ProjectDocument['nodes'],
  order: string[],
): ProjectDocument['nodes'] {
  return [
    RACK_NODE,
    ...nodes.map((n) =>
      order.includes(n.id) ? { ...n, mount: { rackNodeId: 'rack-1', slot: order.indexOf(n.id) } } : n,
    ),
  ];
}

function makeBaseScenario(muxChannels: number[], baseLevels: number[]): PracticeScenario {
  return {
    id: 'test-scenario',
    version: '1.0.0',
    phase: 1,
    titleCa: 'Escenari de prova',
    titleEs: 'Escenario de prueba',
    statementCa: 'Prova RF.',
    statementEs: 'Prueba RF.',
    statementDate: '2026-12-04',
    baseSeed: 'test-fixed-seed',
    referenceAntennaGainDbi: 17,
    totalOutletsServed: 24,
    muxes: muxChannels.map((ch, idx) => ({
      muxId: `mux-${ch}`,
      label: `MUX ${ch}`,
      channel: ch,
      nature: 'COFDM-TV',
      baseLevelDbuv: baseLevels[idx],
      targetHeadendOutputDbuv: 92,
      toleranceDb: 2,
      mandatory: true,
    })),
    outletLossProfiles: [
      {
        outletId: 'presa-1',
        labelCa: 'Presa tipus (-31 dB)',
        lossAt470MhzDb: 31,
        lossAt694MhzDb: 31,
      },
    ],
    allowedFamilies: ['antenna_uhf', 'monocanal_uhf', 'broadband_uhf', 'passive', 'accessory_power', 'distribution_exit'],
    curriculumCriteriaIds: ['2.4'],
    objectivesCa: [],
  };
}

function makeProjectBase(
  nodes: ProjectDocument['nodes'],
  links: ProjectDocument['links'],
  activeFaults?: FaultSpec[],
): ProjectDocument {
  return {
    schemaVersion: '1.0.0',
    scenarioId: 'test-scenario',
    scenarioVersion: '1.0.0',
    catalogVersion: '1.0.0',
    ictProfileId: 'ict-rd346-2025-vigente',
    statementDate: '2026-12-04',
    student: { nameOrId: '', group: '2n STI' },
    effectiveSeed: 'test-fixed-seed',
    nodes,
    links,
    activeFaults,
    observations: '',
    actionLog: [],
    fingerprintSha256: '0'.repeat(64),
    updatedAt: '2026-12-04T19:00:00.000Z',
  };
}

describe('RF Engine (simulateHeadend & physical helpers)', () => {
  it('1. Simple chain: 57 dBµV ant - 2 dB downlead - 10 dB atten + 48 dB gain - 1 dB output = 92.0 dBµV headend; - 31 dB network = 61.0 dBµV outlet', () => {
    // Balance pas a pas:
    //   Sortida antena (C22):                         +57.0 dBµV
    //   Baixada coaxial (10 m * 20 dB/100m):           -2.0 dB  -> 55.0 dBµV (before_attenuator)
    //   Atenuador fix d'entrada:                      -10.0 dB  -> 45.0 dBµV (after_attenuator)
    //   Amplificació monocanal C22:                   +48.0 dB  -> 93.0 dBµV (mono-1:rf_out_b)
    //   Latiguillo sortida capçalera (5 m * 20/100m):  -1.0 dB  -> 92.0 dBµV (headend_output)
    //   Xarxa de distribució fins a presa:            -31.0 dB  -> 61.0 dBµV (outlet_estimate)
    const catalogMap = makeCatalog();
    const scenario = makeBaseScenario([22], [57]);
    const project = makeProjectBase(
      [
        { id: 'ant-1', modelId: 'ant-uhf', position: { x: 0, y: 0 }, settings: {} },
        { id: 'att-1', modelId: 'atten-10db', position: { x: 100, y: 0 }, settings: {} },
        { id: 'mono-1', modelId: 'mono-t12', position: { x: 200, y: 0 }, settings: { channel: 22, gainDb: 48 } },
        { id: 'psu-1', modelId: 'psu-350', position: { x: 200, y: 150 }, settings: {} },
        { id: 'load-in', modelId: 'load-75', position: { x: 300, y: -50 }, settings: {} },
        { id: 'load-out', modelId: 'load-75', position: { x: 150, y: 50 }, settings: {} },
        { id: 'rits-1', modelId: 'rits-out', position: { x: 350, y: 0 }, settings: {} },
      ],
      [
        { id: 'l1', sourceNodeId: 'ant-1', sourcePortId: 'rf_out', targetNodeId: 'att-1', targetPortId: 'rf_in', linkType: 'coax_rg6', catalogModelId: 'coax-test', lengthMeters: 10 },
        { id: 'l2', sourceNodeId: 'att-1', sourcePortId: 'rf_out', targetNodeId: 'mono-1', targetPortId: 'rf_in_a', linkType: 'coax_rg6', catalogModelId: 'coax-test', lengthMeters: 0 },
        { id: 'l3', sourceNodeId: 'mono-1', sourcePortId: 'rf_in_b', targetNodeId: 'load-in', targetPortId: 'rf_term', linkType: 'direct_f' },
        { id: 'l4', sourceNodeId: 'load-out', sourcePortId: 'rf_term', targetNodeId: 'mono-1', targetPortId: 'rf_out_a', linkType: 'direct_f' },
        { id: 'l5', sourceNodeId: 'mono-1', sourcePortId: 'rf_out_b', targetNodeId: 'rits-1', targetPortId: 'rf_in', linkType: 'coax_rg6', catalogModelId: 'coax-test', lengthMeters: 5 },
        { id: 'p1', sourceNodeId: 'psu-1', sourcePortId: 'dc_out', targetNodeId: 'mono-1', targetPortId: 'dc_in', linkType: 'dc_power' },
      ],
    );

    const sim = simulateHeadend({ project, scenario, catalogMap });

    expect(sim.wiringErrors).toHaveLength(0);
    expect(sim.measurementPoints['ant-1:rf_out'].kind).toBe('antenna_out');
    expect(sim.measurementPoints['ant-1:rf_out'].channels[0].levelDbuv).toBeCloseTo(57.0, 5);
    expect(sim.measurementPoints['att-1:rf_in'].kind).toBe('before_attenuator');
    expect(sim.measurementPoints['att-1:rf_in'].channels[0].levelDbuv).toBeCloseTo(55.0, 5);
    expect(sim.measurementPoints['att-1:rf_out'].kind).toBe('after_attenuator');
    expect(sim.measurementPoints['att-1:rf_out'].channels[0].levelDbuv).toBeCloseTo(45.0, 5);
    expect(sim.headendOutputPointId).toBe('rits-1:rf_in');
    expect(sim.measurementPoints['rits-1:rf_in'].channels[0].levelDbuv).toBeCloseTo(92.0, 5);
    expect(sim.outletEstimates[0].channels[0].levelDbuv).toBeCloseTo(61.0, 5);
    expect(sim.outletEstimates[0].channels[0].trace.length).toBeGreaterThanOrEqual(5);
  });

  it('2. Three monocanal modules in Z in two orders ([M1, M2, M3] vs [M3, M2, M1]) change output levels by Z-path hops', () => {
    // Balance pas a pas (entrada antena = 60.0 dBµV a tots els canals, 0 dB coaxial, guany = 40.0 dB,
    //   pèrdua pas entrada Z = 1.5 dB/salt, pèrdua pas sortida Z = 2.5 dB/salt):
    //   Ordre [M1(C22), M2(C28), M3(C35)]:
    //     C22 (M1): 60.0 - 0*1.5 + 40.0 - 2*2.5 = 95.0 dBµV
    //     C28 (M2): 60.0 - 1*1.5 + 40.0 - 1*2.5 = 96.0 dBµV
    //     C35 (M3): 60.0 - 2*1.5 + 40.0 - 0*2.5 = 97.0 dBµV
    //   Ordre invertit [M3(C35), M2(C28), M1(C22)]:
    //     C35 (M3): 60.0 - 0*1.5 + 40.0 - 2*2.5 = 95.0 dBµV
    //     C28 (M2): 60.0 - 1*1.5 + 40.0 - 1*2.5 = 96.0 dBµV
    //     C22 (M1): 60.0 - 2*1.5 + 40.0 - 0*2.5 = 97.0 dBµV
    const catalogMap = makeCatalog();
    const scenario = makeBaseScenario([22, 28, 35], [60, 60, 60]);

    const buildChain = (order: [string, string, string]) => {
      const [first, second, third] = order;
      return makeProjectBase(
        mountInOrder([
          { id: 'ant-1', modelId: 'ant-uhf', position: { x: 0, y: 0 }, settings: {} },
          { id: 'psu-1', modelId: 'psu-350', position: { x: 0, y: 200 }, settings: {} },
          { id: 'm1', modelId: 'mono-t12', position: { x: 100, y: 0 }, settings: { channel: 22, gainDb: 40 } },
          { id: 'm2', modelId: 'mono-t12', position: { x: 200, y: 0 }, settings: { channel: 28, gainDb: 40 } },
          { id: 'm3', modelId: 'mono-t12', position: { x: 300, y: 0 }, settings: { channel: 35, gainDb: 40 } },
          { id: 'load-in', modelId: 'load-75', position: { x: 400, y: -40 }, settings: {} },
          { id: 'load-out', modelId: 'load-75', position: { x: 50, y: 40 }, settings: {} },
          { id: 'rits-1', modelId: 'rits-out', position: { x: 420, y: 40 }, settings: {} },
        ], order),
        [
          { id: 'l1', sourceNodeId: 'ant-1', sourcePortId: 'rf_out', targetNodeId: first, targetPortId: 'rf_in_a', linkType: 'coax_rg6', catalogModelId: 'coax-test', lengthMeters: 0 },
          { id: 'l2', sourceNodeId: first, sourcePortId: 'rf_in_b', targetNodeId: second, targetPortId: 'rf_in_a', linkType: 'bridge_z', catalogModelId: 'bridge-z-t12' },
          { id: 'l3', sourceNodeId: second, sourcePortId: 'rf_in_b', targetNodeId: third, targetPortId: 'rf_in_a', linkType: 'bridge_z', catalogModelId: 'bridge-z-t12' },
          { id: 'l4', sourceNodeId: third, sourcePortId: 'rf_in_b', targetNodeId: 'load-in', targetPortId: 'rf_term', linkType: 'direct_f' },
          { id: 'l5', sourceNodeId: 'load-out', sourcePortId: 'rf_term', targetNodeId: first, targetPortId: 'rf_out_a', linkType: 'direct_f' },
          { id: 'l6', sourceNodeId: first, sourcePortId: 'rf_out_b', targetNodeId: second, targetPortId: 'rf_out_a', linkType: 'bridge_z', catalogModelId: 'bridge-z-t12' },
          { id: 'l7', sourceNodeId: second, sourcePortId: 'rf_out_b', targetNodeId: third, targetPortId: 'rf_out_a', linkType: 'bridge_z', catalogModelId: 'bridge-z-t12' },
          { id: 'l8', sourceNodeId: third, sourcePortId: 'rf_out_b', targetNodeId: 'rits-1', targetPortId: 'rf_in', linkType: 'coax_rg6', catalogModelId: 'coax-test', lengthMeters: 0 },
          { id: 'p1', sourceNodeId: 'psu-1', sourcePortId: 'dc_out', targetNodeId: 'm1', targetPortId: 'dc_in', linkType: 'dc_power' },
          { id: 'p2', sourceNodeId: 'psu-1', sourcePortId: 'dc_out', targetNodeId: 'm2', targetPortId: 'dc_in', linkType: 'dc_power' },
          { id: 'p3', sourceNodeId: 'psu-1', sourcePortId: 'dc_out', targetNodeId: 'm3', targetPortId: 'dc_in', linkType: 'dc_power' },
        ],
      );
    };

    const simA = simulateHeadend({ project: buildChain(['m1', 'm2', 'm3']), scenario, catalogMap });
    const simB = simulateHeadend({ project: buildChain(['m3', 'm2', 'm1']), scenario, catalogMap });

    const outA = simA.measurementPoints['rits-1:rf_in'].channels;
    const outB = simB.measurementPoints['rits-1:rf_in'].channels;

    expect(outA.find((c) => c.channel === 22)?.levelDbuv).toBeCloseTo(95.0, 5);
    expect(outA.find((c) => c.channel === 28)?.levelDbuv).toBeCloseTo(96.0, 5);
    expect(outA.find((c) => c.channel === 35)?.levelDbuv).toBeCloseTo(97.0, 5);

    expect(outB.find((c) => c.channel === 22)?.levelDbuv).toBeCloseTo(97.0, 5);
    expect(outB.find((c) => c.channel === 28)?.levelDbuv).toBeCloseTo(96.0, 5);
    expect(outB.find((c) => c.channel === 35)?.levelDbuv).toBeCloseTo(95.0, 5);
  });

  it('3. Input overload clears when inserting a 10 dB attenuator before amplification', () => {
    // Balance pas a pas:
    //   Sense atenuador: antena = 90.0 dBµV -> entrada monocanal = 90.0 dBµV > maxInput 85.0 dBµV
    //     => input_overload (reliable=false), sortida teòrica lineal = 90.0 + 25.0 = 115.0 dBµV
    //   Amb atenuador fix 10 dB: antena = 90.0 - 10.0 = 80.0 dBµV <= 85.0 dBµV
    //     => sense sobrecàrrega (reliable=true), sortida = 80.0 + 25.0 = 105.0 dBµV
    const catalogMap = makeCatalog();
    const scenario = makeBaseScenario([22], [90]);

    const overloadedProject = makeProjectBase(
      [
        { id: 'ant-1', modelId: 'ant-uhf', position: { x: 0, y: 0 }, settings: {} },
        { id: 'mono-1', modelId: 'mono-t12', position: { x: 150, y: 0 }, settings: { channel: 22, gainDb: 25 } },
        { id: 'psu-1', modelId: 'psu-350', position: { x: 150, y: 120 }, settings: {} },
        { id: 'load-in', modelId: 'load-75', position: { x: 240, y: -40 }, settings: {} },
        { id: 'load-out', modelId: 'load-75', position: { x: 80, y: 40 }, settings: {} },
        { id: 'rits-1', modelId: 'rits-out', position: { x: 300, y: 0 }, settings: {} },
      ],
      [
        { id: 'l1', sourceNodeId: 'ant-1', sourcePortId: 'rf_out', targetNodeId: 'mono-1', targetPortId: 'rf_in_a', linkType: 'coax_rg6', catalogModelId: 'coax-test', lengthMeters: 0 },
        { id: 'l2', sourceNodeId: 'mono-1', sourcePortId: 'rf_in_b', targetNodeId: 'load-in', targetPortId: 'rf_term', linkType: 'direct_f' },
        { id: 'l3', sourceNodeId: 'load-out', sourcePortId: 'rf_term', targetNodeId: 'mono-1', targetPortId: 'rf_out_a', linkType: 'direct_f' },
        { id: 'l4', sourceNodeId: 'mono-1', sourcePortId: 'rf_out_b', targetNodeId: 'rits-1', targetPortId: 'rf_in', linkType: 'coax_rg6', catalogModelId: 'coax-test', lengthMeters: 0 },
        { id: 'p1', sourceNodeId: 'psu-1', sourcePortId: 'dc_out', targetNodeId: 'mono-1', targetPortId: 'dc_in', linkType: 'dc_power' },
      ],
    );

    const simOver = simulateHeadend({ project: overloadedProject, scenario, catalogMap });
    expect(simOver.equipmentDiagnostics.some((d) => d.code === 'input_overload')).toBe(true);
    const outOver = simOver.measurementPoints['rits-1:rf_in'].channels[0];
    expect(outOver.reliable).toBe(false);
    expect(outOver.overloadFlags).toContain('input_overload');
    expect(outOver.levelDbuv).toBeCloseTo(115.0, 5);

    const attenuatedProject = makeProjectBase(
      [
        { id: 'ant-1', modelId: 'ant-uhf', position: { x: 0, y: 0 }, settings: {} },
        { id: 'att-1', modelId: 'atten-10db', position: { x: 80, y: 0 }, settings: {} },
        { id: 'mono-1', modelId: 'mono-t12', position: { x: 160, y: 0 }, settings: { channel: 22, gainDb: 25 } },
        { id: 'psu-1', modelId: 'psu-350', position: { x: 160, y: 120 }, settings: {} },
        { id: 'load-in', modelId: 'load-75', position: { x: 240, y: -40 }, settings: {} },
        { id: 'load-out', modelId: 'load-75', position: { x: 80, y: 40 }, settings: {} },
        { id: 'rits-1', modelId: 'rits-out', position: { x: 320, y: 0 }, settings: {} },
      ],
      [
        { id: 'l1', sourceNodeId: 'ant-1', sourcePortId: 'rf_out', targetNodeId: 'att-1', targetPortId: 'rf_in', linkType: 'coax_rg6', catalogModelId: 'coax-test', lengthMeters: 0 },
        { id: 'l1b', sourceNodeId: 'att-1', sourcePortId: 'rf_out', targetNodeId: 'mono-1', targetPortId: 'rf_in_a', linkType: 'coax_rg6', catalogModelId: 'coax-test', lengthMeters: 0 },
        { id: 'l2', sourceNodeId: 'mono-1', sourcePortId: 'rf_in_b', targetNodeId: 'load-in', targetPortId: 'rf_term', linkType: 'direct_f' },
        { id: 'l3', sourceNodeId: 'load-out', sourcePortId: 'rf_term', targetNodeId: 'mono-1', targetPortId: 'rf_out_a', linkType: 'direct_f' },
        { id: 'l4', sourceNodeId: 'mono-1', sourcePortId: 'rf_out_b', targetNodeId: 'rits-1', targetPortId: 'rf_in', linkType: 'coax_rg6', catalogModelId: 'coax-test', lengthMeters: 0 },
        { id: 'p1', sourceNodeId: 'psu-1', sourcePortId: 'dc_out', targetNodeId: 'mono-1', targetPortId: 'dc_in', linkType: 'dc_power' },
      ],
    );

    const simOk = simulateHeadend({ project: attenuatedProject, scenario, catalogMap });
    expect(simOk.equipmentDiagnostics).toHaveLength(0);
    const outOk = simOk.measurementPoints['rits-1:rf_in'].channels[0];
    expect(outOk.reliable).toBe(true);
    expect(outOk.overloadFlags).toHaveLength(0);
    expect(outOk.levelDbuv).toBeCloseTo(105.0, 5);
  });

  it('4. Two equal-level channels produce +3.01 dB aggregate power (+3.0 dB rounded)', () => {
    // Balance pas a pas:
    //   2 canals iguals a 90.0 dBµV:
    //   10 * log10(10^9.0 + 10^9.0) = 90.0 + 10*log10(2) = 93.0103 dBµV (arrodonit 0.1 dB -> 93.0 dBµV)
    const rawAgg = aggregatePowerDbuv([90, 90]);
    expect(rawAgg).not.toBeNull();
    expect(rawAgg as number).toBeCloseTo(93.0103, 3);
    expect(roundToStep(rawAgg as number, 0.1)).toBe(93.0);

    // També verificat a través de simulació banda ampla amb 2 canals iguals a 50.0 dBµV + 40.0 dB = 90.0 dBµV
    const catalogMap = makeCatalog();
    const scenario = makeBaseScenario([22, 28], [50, 50]);
    const project = makeProjectBase(
      [
        { id: 'ant-1', modelId: 'ant-uhf', position: { x: 0, y: 0 }, settings: {} },
        { id: 'bb-1', modelId: 'bb-uhf', position: { x: 100, y: 0 }, settings: { gainDb: 40 } },
        { id: 'rits-1', modelId: 'rits-out', position: { x: 200, y: 0 }, settings: {} },
      ],
      [
        { id: 'l1', sourceNodeId: 'ant-1', sourcePortId: 'rf_out', targetNodeId: 'bb-1', targetPortId: 'rf_in', linkType: 'coax_rg6', catalogModelId: 'coax-test', lengthMeters: 0 },
        { id: 'l2', sourceNodeId: 'bb-1', sourcePortId: 'rf_out', targetNodeId: 'rits-1', targetPortId: 'rf_in', linkType: 'coax_rg6', catalogModelId: 'coax-test', lengthMeters: 0 },
      ],
    );
    const sim = simulateHeadend({ project, scenario, catalogMap });
    const pt = sim.measurementPoints['rits-1:rf_in'];
    expect(pt.aggregatePowerDbuv).toBeCloseTo(93.0103, 3);
    expect(roundToStep(pt.aggregatePowerDbuv as number, 0.1)).toBe(93.0);
  });

  it('5. Broadband amplifier applies multichannel output backoff Lmax - 7.5*log10(N-1)', () => {
    // Balance pas a pas:
    //   bb-uhf maxOutputDbuv = 114.0 dBµV
    //   Amb N = 4 canals a 69.0 dBµV cadascun i guany = 42.0 dB:
    //     Sortida per canal = 69.0 + 42.0 = 111.0 dBµV
    //     Límit multicanal = 114.0 - 7.5 * log10(4 - 1) = 114.0 - 3.5784 = 110.4216 dBµV
    //     Com 111.0 > 110.42 => output_overload (didàctic) malgrat ser < 114.0 dBµV!
    //   Amb 1 sol canal (N = 1) a 111.0 dBµV <= 114.0 dBµV => sense sobrecàrrega!
    const catalogMap = makeCatalog();
    const scenario4 = makeBaseScenario([22, 28, 35, 44], [69, 69, 69, 69]);
    const bbProject = makeProjectBase(
      [
        { id: 'ant-1', modelId: 'ant-uhf', position: { x: 0, y: 0 }, settings: {} },
        { id: 'bb-1', modelId: 'bb-uhf', position: { x: 100, y: 0 }, settings: { gainDb: 42 } },
        { id: 'rits-1', modelId: 'rits-out', position: { x: 200, y: 0 }, settings: {} },
      ],
      [
        { id: 'l1', sourceNodeId: 'ant-1', sourcePortId: 'rf_out', targetNodeId: 'bb-1', targetPortId: 'rf_in', linkType: 'coax_rg6', catalogModelId: 'coax-test', lengthMeters: 0 },
        { id: 'l2', sourceNodeId: 'bb-1', sourcePortId: 'rf_out', targetNodeId: 'rits-1', targetPortId: 'rf_in', linkType: 'coax_rg6', catalogModelId: 'coax-test', lengthMeters: 0 },
      ],
    );

    const sim4 = simulateHeadend({ project: bbProject, scenario: scenario4, catalogMap });
    const outOverDiags = sim4.equipmentDiagnostics.filter((d) => d.code === 'output_overload');
    expect(outOverDiags).toHaveLength(4);
    expect(outOverDiags[0].limitValue).toBeCloseTo(114 - 7.5 * Math.log10(3), 3);
    expect(outOverDiags[0].isDidacticLimit).toBe(true);

    const scenario1 = makeBaseScenario([22], [69]);
    const sim1 = simulateHeadend({ project: bbProject, scenario: scenario1, catalogMap });
    expect(sim1.equipmentDiagnostics).toHaveLength(0);
    expect(sim1.measurementPoints['rits-1:rf_in'].channels[0].levelDbuv).toBeCloseTo(111.0, 5);
  });

  it('6. All 6 fault types produce measurable symptoms at the expected point and clear when repaired', () => {
    // Balance base sa sense avaries (2 canals C22 i C28 a 60.0 dBµV, 0 dB coax, guany = 40.0 dB):
    //   C22 (M1): 60.0 + 40.0 - 2.5 = 97.5 dBµV
    //   C28 (M2): 60.0 - 1.5 + 40.0 = 98.5 dBµV
    //   1) faulty_connector a l1 (12 dB pèrdua): tots dos canals cauen 12.0 dB (85.5 i 86.5 dBµV)
    //   2) cut_cable a l2 (entre M1 i M2): C22 arriba a 97.5 dBµV; C28 queda absent (null)
    //   3) failed_module a m1: C22 queda absent (null); C28 arriba intacte a 98.5 dBµV
    //   4) failed_psu a psu-1: tots dos mòduls sense alimentació -> C22 i C28 absents + diagnostic unpowered
    //   5) faulty_z_bridge a l5 (pont Z sortida m1 -> m2, 18 dB): C22 cau 18.0 dB (79.5 dBµV); C28 intacte (98.5 dBµV)
    //   6) altered_config a m2 (forcedGainDb: 28.0): C22 intacte (97.5 dBµV); C28 cau a 86.5 dBµV
    const catalogMap = makeCatalog();
    const scenario = makeBaseScenario([22, 28], [60, 60]);
    const nodes: ProjectDocument['nodes'] = mountInOrder([
      { id: 'ant-1', modelId: 'ant-uhf', position: { x: 0, y: 0 }, settings: {} },
      { id: 'psu-1', modelId: 'psu-350', position: { x: 0, y: 160 }, settings: {} },
      { id: 'm1', modelId: 'mono-t12', position: { x: 100, y: 0 }, settings: { channel: 22, gainDb: 40 } },
      { id: 'm2', modelId: 'mono-t12', position: { x: 200, y: 0 }, settings: { channel: 28, gainDb: 40 } },
      { id: 'load-in', modelId: 'load-75', position: { x: 280, y: -40 }, settings: {} },
      { id: 'load-out', modelId: 'load-75', position: { x: 50, y: 40 }, settings: {} },
      { id: 'rits-1', modelId: 'rits-out', position: { x: 300, y: 40 }, settings: {} },
    ], ['m1', 'm2']);
    const links: ProjectDocument['links'] = [
      { id: 'l1', sourceNodeId: 'ant-1', sourcePortId: 'rf_out', targetNodeId: 'm1', targetPortId: 'rf_in_a', linkType: 'coax_rg6', catalogModelId: 'coax-test', lengthMeters: 0 },
      { id: 'l2', sourceNodeId: 'm1', sourcePortId: 'rf_in_b', targetNodeId: 'm2', targetPortId: 'rf_in_a', linkType: 'bridge_z', catalogModelId: 'bridge-z-t12' },
      { id: 'l3', sourceNodeId: 'm2', sourcePortId: 'rf_in_b', targetNodeId: 'load-in', targetPortId: 'rf_term', linkType: 'direct_f' },
      { id: 'l4', sourceNodeId: 'load-out', sourcePortId: 'rf_term', targetNodeId: 'm1', targetPortId: 'rf_out_a', linkType: 'direct_f' },
      { id: 'l5', sourceNodeId: 'm1', sourcePortId: 'rf_out_b', targetNodeId: 'm2', targetPortId: 'rf_out_a', linkType: 'bridge_z', catalogModelId: 'bridge-z-t12' },
      { id: 'l6', sourceNodeId: 'm2', sourcePortId: 'rf_out_b', targetNodeId: 'rits-1', targetPortId: 'rf_in', linkType: 'coax_rg6', catalogModelId: 'coax-test', lengthMeters: 0 },
      { id: 'p1', sourceNodeId: 'psu-1', sourcePortId: 'dc_out', targetNodeId: 'm1', targetPortId: 'dc_in', linkType: 'dc_power' },
      { id: 'p2', sourceNodeId: 'psu-1', sourcePortId: 'dc_out', targetNodeId: 'm2', targetPortId: 'dc_in', linkType: 'dc_power' },
    ];

    const healthy = simulateHeadend({ project: makeProjectBase(nodes, links), scenario, catalogMap });
    expect(healthy.measurementPoints['rits-1:rf_in'].channels.find((c) => c.channel === 22)?.levelDbuv).toBeCloseTo(97.5, 5);
    expect(healthy.measurementPoints['rits-1:rf_in'].channels.find((c) => c.channel === 28)?.levelDbuv).toBeCloseTo(98.5, 5);

    // 1. faulty_connector
    const fConn = simulateHeadend({
      project: makeProjectBase(nodes, links, [{ id: 'f1', type: 'faulty_connector', targetLinkId: 'l1', extraLossDb: 12 }]),
      scenario,
      catalogMap,
    });
    expect(fConn.measurementPoints['m1:rf_in_a'].channels.find((c) => c.channel === 22)?.levelDbuv).toBeCloseTo(48.0, 5);
    expect(fConn.measurementPoints['rits-1:rf_in'].channels.find((c) => c.channel === 22)?.levelDbuv).toBeCloseTo(85.5, 5);
    expect(fConn.measurementPoints['rits-1:rf_in'].channels.find((c) => c.channel === 28)?.levelDbuv).toBeCloseTo(86.5, 5);

    // 2. cut_cable
    const fCut = simulateHeadend({
      project: makeProjectBase(nodes, links, [{ id: 'f2', type: 'cut_cable', targetLinkId: 'l2' }]),
      scenario,
      catalogMap,
    });
    expect(fCut.measurementPoints['rits-1:rf_in'].channels.find((c) => c.channel === 22)?.levelDbuv).toBeCloseTo(97.5, 5);
    const cutC28 = fCut.measurementPoints['rits-1:rf_in'].channels.find((c) => c.channel === 28);
    expect(cutC28?.levelDbuv).toBeNull();
    expect(cutC28?.overloadFlags).toContain('fault_affected');

    // 3. failed_module
    const fMod = simulateHeadend({
      project: makeProjectBase(nodes, links, [{ id: 'f3', type: 'failed_module', targetNodeId: 'm1' }]),
      scenario,
      catalogMap,
    });
    const deadC22 = fMod.measurementPoints['rits-1:rf_in'].channels.find((c) => c.channel === 22);
    expect(deadC22?.levelDbuv).toBeNull();
    expect(deadC22?.overloadFlags).toContain('fault_affected');
    expect(fMod.measurementPoints['rits-1:rf_in'].channels.find((c) => c.channel === 28)?.levelDbuv).toBeCloseTo(98.5, 5);

    // 4. failed_psu
    const fPsu = simulateHeadend({
      project: makeProjectBase(nodes, links, [{ id: 'f4', type: 'failed_psu', targetNodeId: 'psu-1' }]),
      scenario,
      catalogMap,
    });
    expect(fPsu.powerSummary[0].failedByFault).toBe(true);
    expect(fPsu.equipmentDiagnostics.filter((d) => d.code === 'unpowered')).toHaveLength(2);
    expect(fPsu.measurementPoints['rits-1:rf_in'].channels.every((c) => c.levelDbuv === null)).toBe(true);

    // 5. faulty_z_bridge
    const fBridge = simulateHeadend({
      project: makeProjectBase(nodes, links, [{ id: 'f5', type: 'faulty_z_bridge', targetLinkId: 'l5', extraLossDb: 18 }]),
      scenario,
      catalogMap,
    });
    expect(fBridge.measurementPoints['rits-1:rf_in'].channels.find((c) => c.channel === 22)?.levelDbuv).toBeCloseTo(79.5, 5);
    expect(fBridge.measurementPoints['rits-1:rf_in'].channels.find((c) => c.channel === 28)?.levelDbuv).toBeCloseTo(98.5, 5);

    // 6. altered_config
    const fCfg = simulateHeadend({
      project: makeProjectBase(nodes, links, [{ id: 'f6', type: 'altered_config', targetNodeId: 'm2', forcedGainDb: 28 }]),
      scenario,
      catalogMap,
    });
    expect(fCfg.measurementPoints['rits-1:rf_in'].channels.find((c) => c.channel === 22)?.levelDbuv).toBeCloseTo(97.5, 5);
    expect(fCfg.measurementPoints['rits-1:rf_in'].channels.find((c) => c.channel === 28)?.levelDbuv).toBeCloseTo(86.5, 5);

    // Repaired (activeFaults = []) restores nominal output
    const repaired = simulateHeadend({ project: makeProjectBase(nodes, links, []), scenario, catalogMap });
    expect(repaired.measurementPoints['rits-1:rf_in'].channels.find((c) => c.channel === 22)?.levelDbuv).toBeCloseTo(97.5, 5);
    expect(repaired.measurementPoints['rits-1:rf_in'].channels.find((c) => c.channel === 28)?.levelDbuv).toBeCloseTo(98.5, 5);
  });

  it('7. PSU overcurrent error, unpowered amp no-amplification, F/Z mismatch, RF cycle rejection, and field-strength conversion', () => {
    // Balance pas a pas:
    //   a) 3 monocanals (3 * 150 mA = 450 mA) sobre PSU de 350 mA -> psu_overcurrent warning (450 > 350)
    //   b) Monocanal desconnectat de DC -> no amplifica (levelDbuv null) + diagnostic unpowered
    //   c) Pont Z entre T12 i SZB o entre família T12 i pont SZB -> incompatible_connector_or_z
    //   d) Bucle RF tancat (m1.rf_out_b -> bb-1.rf_in -> m1.rf_in_a) -> rf_loop
    //   e) Conversió de camp: E=65 dBµV/m, G=17 dBi, f=482 MHz => 65 + 17 - 20*log10(482) + 31.53 = 59.87 dBµV
    const catalogMap = makeCatalog();
    const scenario = makeBaseScenario([22, 28, 35], [60, 60, 60]);

    // a) PSU overcurrent (3 * 150 mA = 450 mA > 350 mA)
    const overcurrentProj = makeProjectBase(
      mountInOrder([
        { id: 'ant-1', modelId: 'ant-uhf', position: { x: 0, y: 0 }, settings: {} },
        { id: 'psu-1', modelId: 'psu-350', position: { x: 0, y: 150 }, settings: {} },
        { id: 'm1', modelId: 'mono-t12', position: { x: 100, y: 0 }, settings: { channel: 22, gainDb: 35 } },
        { id: 'm2', modelId: 'mono-t12', position: { x: 200, y: 0 }, settings: { channel: 28, gainDb: 35 } },
        { id: 'm3', modelId: 'mono-t12', position: { x: 300, y: 0 }, settings: { channel: 35, gainDb: 35 } },
        { id: 'rits-1', modelId: 'rits-out', position: { x: 400, y: 0 }, settings: {} },
      ], ['m1', 'm2', 'm3']),
      [
        { id: 'l1', sourceNodeId: 'ant-1', sourcePortId: 'rf_out', targetNodeId: 'm1', targetPortId: 'rf_in_a', linkType: 'coax_rg6', catalogModelId: 'coax-test', lengthMeters: 0 },
        { id: 'l2', sourceNodeId: 'm1', sourcePortId: 'rf_in_b', targetNodeId: 'm2', targetPortId: 'rf_in_a', linkType: 'bridge_z', catalogModelId: 'bridge-z-t12' },
        { id: 'l3', sourceNodeId: 'm2', sourcePortId: 'rf_in_b', targetNodeId: 'm3', targetPortId: 'rf_in_a', linkType: 'bridge_z', catalogModelId: 'bridge-z-t12' },
        { id: 'l4', sourceNodeId: 'm1', sourcePortId: 'rf_out_b', targetNodeId: 'm2', targetPortId: 'rf_out_a', linkType: 'bridge_z', catalogModelId: 'bridge-z-t12' },
        { id: 'l5', sourceNodeId: 'm2', sourcePortId: 'rf_out_b', targetNodeId: 'm3', targetPortId: 'rf_out_a', linkType: 'bridge_z', catalogModelId: 'bridge-z-t12' },
        { id: 'l6', sourceNodeId: 'm3', sourcePortId: 'rf_out_b', targetNodeId: 'rits-1', targetPortId: 'rf_in', linkType: 'coax_rg6', catalogModelId: 'coax-test', lengthMeters: 0 },
        { id: 'p1', sourceNodeId: 'psu-1', sourcePortId: 'dc_out', targetNodeId: 'm1', targetPortId: 'dc_in', linkType: 'dc_power' },
        { id: 'p2', sourceNodeId: 'psu-1', sourcePortId: 'dc_out', targetNodeId: 'm2', targetPortId: 'dc_in', linkType: 'dc_power' },
        { id: 'p3', sourceNodeId: 'psu-1', sourcePortId: 'dc_out', targetNodeId: 'm3', targetPortId: 'dc_in', linkType: 'dc_power' },
      ],
    );
    const simPsuOver = simulateHeadend({ project: overcurrentProj, scenario, catalogMap });
    expect(simPsuOver.powerSummary[0].totalLoadMa).toBe(450);
    expect(simPsuOver.powerSummary[0].overloaded).toBe(true);
    expect(simPsuOver.equipmentDiagnostics.some((d) => d.code === 'psu_overcurrent' && d.severity === 'error')).toBe(true);

    // b) Unpowered monocanal does not amplify
    const unpoweredProj = makeProjectBase(
      [
        { id: 'ant-1', modelId: 'ant-uhf', position: { x: 0, y: 0 }, settings: {} },
        { id: 'm1', modelId: 'mono-t12', position: { x: 100, y: 0 }, settings: { channel: 22, gainDb: 35 } },
        { id: 'rits-1', modelId: 'rits-out', position: { x: 200, y: 0 }, settings: {} },
      ],
      [
        { id: 'l1', sourceNodeId: 'ant-1', sourcePortId: 'rf_out', targetNodeId: 'm1', targetPortId: 'rf_in_a', linkType: 'coax_rg6', catalogModelId: 'coax-test', lengthMeters: 0 },
        { id: 'l2', sourceNodeId: 'm1', sourcePortId: 'rf_out_b', targetNodeId: 'rits-1', targetPortId: 'rf_in', linkType: 'coax_rg6', catalogModelId: 'coax-test', lengthMeters: 0 },
      ],
    );
    const simUnpow = simulateHeadend({ project: unpoweredProj, scenario: makeBaseScenario([22], [60]), catalogMap });
    expect(simUnpow.equipmentDiagnostics.some((d) => d.code === 'unpowered' && d.nodeId === 'm1')).toBe(true);
    expect(simUnpow.measurementPoints['rits-1:rf_in'].channels[0].levelDbuv).toBeNull();
    expect(simUnpow.measurementPoints['rits-1:rf_in'].channels[0].overloadFlags).toContain('unpowered');

    // c) F/Z bridge family mismatch (T12 vs SZB, and T12 ports with SZB bridge)
    const nodesZ = [
      { id: 'm1', modelId: 'mono-t12', position: { x: 0, y: 0 }, settings: { channel: 22 } },
      { id: 'm2', modelId: 'mono-t12', position: { x: 100, y: 0 }, settings: { channel: 28 } },
      { id: 'm3', modelId: 'mono-szb', position: { x: 200, y: 0 }, settings: { channel: 35 } },
    ];
    expect(
      validateLink({
        candidate: { id: 'bad1', sourceNodeId: 'm1', sourcePortId: 'rf_in_b', targetNodeId: 'm3', targetPortId: 'rf_in_a', linkType: 'bridge_z', catalogModelId: 'bridge-z-t12' },
        nodes: nodesZ,
        existingLinks: [],
        catalogMap,
      }).errorCode,
    ).toBe('incompatible_connector_or_z');

    expect(
      validateLink({
        candidate: { id: 'bad2', sourceNodeId: 'm1', sourcePortId: 'rf_in_b', targetNodeId: 'm2', targetPortId: 'rf_in_a', linkType: 'bridge_z', catalogModelId: 'bridge-z-szb' },
        nodes: nodesZ,
        existingLinks: [],
        catalogMap,
      }).errorCode,
    ).toBe('incompatible_connector_or_z');

    // d) RF loop rejection
    const loopNodes = [
      { id: 'bb1', modelId: 'bb-uhf', position: { x: 0, y: 0 }, settings: {} },
      { id: 'bb2', modelId: 'bb-uhf', position: { x: 100, y: 0 }, settings: {} },
    ];
    const loopRes = validateLink({
      candidate: { id: 'cyc2', sourceNodeId: 'bb2', sourcePortId: 'rf_out', targetNodeId: 'bb1', targetPortId: 'rf_in', linkType: 'coax_rg6' },
      nodes: loopNodes,
      existingLinks: [
        { id: 'cyc1', sourceNodeId: 'bb1', sourcePortId: 'rf_out', targetNodeId: 'bb2', targetPortId: 'rf_in', linkType: 'coax_rg6' },
      ],
      catalogMap,
    });
    expect(loopRes.valid).toBe(false);
    expect(loopRes.errorCode).toBe('rf_loop');

    // e) Field strength to terminal dBµV conversion formula check
    const vTerm = fieldStrengthToTerminalDbuv(65, 17, 482);
    expect(vTerm).toBeCloseTo(65 + 17 - 20 * Math.log10(482) + 31.53, 6);
    expect(getAntennaGainAtFreq(catalogMap['ant-uhf'], 482)).toBe(17);

    // f) Channel collision when two monocanals amplify the same channel (C22) + unterminated 75Ω warning
    // Balance: M1(C22: 60+40-2.5=97.5 dBµV) + M2(C22: 60-1.5+40=98.5 dBµV) => col·lisió al combinador M2
    const collisionProj = makeProjectBase(
      mountInOrder([
        { id: 'ant-1', modelId: 'ant-uhf', position: { x: 0, y: 0 }, settings: {} },
        { id: 'psu-1', modelId: 'psu-350', position: { x: 0, y: 150 }, settings: {} },
        { id: 'm1', modelId: 'mono-t12', position: { x: 100, y: 0 }, settings: { channel: 22, gainDb: 40 } },
        { id: 'm2', modelId: 'mono-t12', position: { x: 200, y: 0 }, settings: { channel: 22, gainDb: 40 } },
        { id: 'rits-1', modelId: 'rits-out', position: { x: 300, y: 0 }, settings: {} },
      ], ['m1', 'm2']),
      [
        { id: 'l1', sourceNodeId: 'ant-1', sourcePortId: 'rf_out', targetNodeId: 'm1', targetPortId: 'rf_in_a', linkType: 'coax_rg6', catalogModelId: 'coax-test', lengthMeters: 0 },
        { id: 'l2', sourceNodeId: 'm1', sourcePortId: 'rf_in_b', targetNodeId: 'm2', targetPortId: 'rf_in_a', linkType: 'bridge_z', catalogModelId: 'bridge-z-t12' },
        { id: 'l3', sourceNodeId: 'm1', sourcePortId: 'rf_out_b', targetNodeId: 'm2', targetPortId: 'rf_out_a', linkType: 'bridge_z', catalogModelId: 'bridge-z-t12' },
        { id: 'l4', sourceNodeId: 'm2', sourcePortId: 'rf_out_b', targetNodeId: 'rits-1', targetPortId: 'rf_in', linkType: 'coax_rg6', catalogModelId: 'coax-test', lengthMeters: 0 },
        { id: 'p1', sourceNodeId: 'psu-1', sourcePortId: 'dc_out', targetNodeId: 'm1', targetPortId: 'dc_in', linkType: 'dc_power' },
        { id: 'p2', sourceNodeId: 'psu-1', sourcePortId: 'dc_out', targetNodeId: 'm2', targetPortId: 'dc_in', linkType: 'dc_power' },
      ],
    );
    const simCol = simulateHeadend({ project: collisionProj, scenario: makeBaseScenario([22], [60]), catalogMap });
    expect(simCol.equipmentDiagnostics.some((d) => d.code === 'channel_collision' && d.channel === 22)).toBe(true);
    expect(simCol.measurementPoints['rits-1:rf_in'].channels[0].overloadFlags).toContain('channel_collision');
    expect(simCol.measurementPoints['rits-1:rf_in'].channels[0].reliable).toBe(false);
    expect(simCol.wiringErrors.some((w) => w.code === 'unterminated_75ohm')).toBe(true);
  });
});
