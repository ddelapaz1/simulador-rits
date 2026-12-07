import { RITS_FIXED_OUTPUT_Y } from '../components/physical/ritsRoom';
import { CATALOG_BY_ID } from '../catalog';
import { syncMountedPositions } from '../domain/rack/rackLayout';
import {
  CATALOG_VERSION,
  PROJECT_SCHEMA_VERSION,
  type PlacedLink,
  type PlacedNode,
  type ProjectDocument,
} from '../contracts';
import {
  computeEvaluatedProjectFingerprint,
  deriveEffectiveSeed,
  evaluateProject,
  loadIctProfileForDate,
  simulateHeadend,
} from '../domain';
import { PRACTICA_01_SCENARIO } from './practica01';

const REFERENCE_UPDATED_AT = `${PRACTICA_01_SCENARIO.statementDate}T12:00:00.000Z`;

function clampAndRoundStep(value: number, min: number, max: number, step: number): number {
  const rounded = step > 0 ? Math.round(value / step) * step : value;
  const clamped = Math.min(max, Math.max(min, rounded));
  return Number(clamped.toFixed(2));
}

const RACK_POSITION = { x: 230, y: 60 };
const LOAD_IN_POSITION = { x: 440, y: -40 };
/** Sortida a la xarxa de distribució (tub corrugat) a la paret inferior fixa del RITS. */
const RITS_OUT_POSITION = { x: 380, y: RITS_FIXED_OUTPUT_Y };
/** Repartidor que genera els dos cables de la xarxa de distribució. */
const SPLITTER_POSITION = { x: 392, y: 545 };
/** Antenes a l'exterior (coberta), per sobre del RITS. */
const ANTENNA_POSITION = { x: 40, y: -330 };
const DC_BRIDGE_ID = 'did-pont-pwr';

function createBaseNodes(gains: [number, number, number, number], includeLoads = true): PlacedNode[] {
  const nodes: PlacedNode[] = [
    { id: 'ant-1', modelId: 'televes-149221', position: ANTENNA_POSITION, settings: {} },
    { id: 'rack-1', modelId: 'televes-5239', position: RACK_POSITION, settings: {} },
    {
      id: 'mono-1',
      modelId: 'televes-509812',
      position: { x: 0, y: 0 },
      settings: { channel: 22, gainDb: gains[0] },
      mount: { rackNodeId: 'rack-1', slot: 0 },
    },
    {
      id: 'mono-2',
      modelId: 'televes-509812',
      position: { x: 0, y: 0 },
      settings: { channel: 28, gainDb: gains[1] },
      mount: { rackNodeId: 'rack-1', slot: 1 },
    },
    {
      id: 'mono-3',
      modelId: 'televes-509812',
      position: { x: 0, y: 0 },
      settings: { channel: 35, gainDb: gains[2] },
      mount: { rackNodeId: 'rack-1', slot: 2 },
    },
    {
      id: 'mono-4',
      modelId: 'televes-509812',
      position: { x: 0, y: 0 },
      settings: { channel: 44, gainDb: gains[3] },
      mount: { rackNodeId: 'rack-1', slot: 3 },
    },
    {
      id: 'psu-1',
      modelId: 'televes-549812',
      position: { x: 0, y: 0 },
      settings: {},
      mount: { rackNodeId: 'rack-1', slot: 4 },
    },
  ];

  if (includeLoads) {
    nodes.push(
      { id: 'load-in', modelId: 'televes-4061', position: LOAD_IN_POSITION, settings: {} },
      { id: 'load-out', modelId: 'televes-4061', position: { x: 170, y: 300 }, settings: {} },
    );
  }

  nodes.push(
    { id: 'split-1', modelId: 'televes-543503', position: SPLITTER_POSITION, settings: {} },
    { id: 'rits-out', modelId: 'rits-dist-out', position: RITS_OUT_POSITION, settings: {} },
  );
  return nodes;
}

function createBaseLinks(includeLoadIn: boolean, includeLoadOut: boolean): PlacedLink[] {
  const links: PlacedLink[] = [
    {
      id: 'l1',
      sourceNodeId: 'ant-1',
      sourcePortId: 'rf_out',
      targetNodeId: 'mono-1',
      targetPortId: 'rf_in_a',
      linkType: 'coax_rg6',
      catalogModelId: 'televes-214102',
      lengthMeters: 5,
    },
    {
      id: 'l2',
      sourceNodeId: 'mono-1',
      sourcePortId: 'rf_in_b',
      targetNodeId: 'mono-2',
      targetPortId: 'rf_in_a',
      linkType: 'bridge_z',
      catalogModelId: 'televes-5074',
    },
    {
      id: 'l3',
      sourceNodeId: 'mono-2',
      sourcePortId: 'rf_in_b',
      targetNodeId: 'mono-3',
      targetPortId: 'rf_in_a',
      linkType: 'bridge_z',
      catalogModelId: 'televes-5074',
    },
    {
      id: 'l4',
      sourceNodeId: 'mono-3',
      sourcePortId: 'rf_in_b',
      targetNodeId: 'mono-4',
      targetPortId: 'rf_in_a',
      linkType: 'bridge_z',
      catalogModelId: 'televes-5074',
    },
  ];

  if (includeLoadIn) {
    links.push({
      id: 'l5',
      sourceNodeId: 'mono-4',
      sourcePortId: 'rf_in_b',
      targetNodeId: 'load-in',
      targetPortId: 'rf_term',
      linkType: 'direct_f',
    });
  }

  if (includeLoadOut) {
    links.push({
      id: 'l6',
      sourceNodeId: 'load-out',
      sourcePortId: 'rf_term',
      targetNodeId: 'mono-1',
      targetPortId: 'rf_out_a',
      linkType: 'direct_f',
    });
  }

  links.push(
    {
      id: 'l7',
      sourceNodeId: 'mono-1',
      sourcePortId: 'rf_out_b',
      targetNodeId: 'mono-2',
      targetPortId: 'rf_out_a',
      linkType: 'bridge_z',
      catalogModelId: 'televes-5074',
    },
    {
      id: 'l8',
      sourceNodeId: 'mono-2',
      sourcePortId: 'rf_out_b',
      targetNodeId: 'mono-3',
      targetPortId: 'rf_out_a',
      linkType: 'bridge_z',
      catalogModelId: 'televes-5074',
    },
    {
      id: 'l9',
      sourceNodeId: 'mono-3',
      sourcePortId: 'rf_out_b',
      targetNodeId: 'mono-4',
      targetPortId: 'rf_out_a',
      linkType: 'bridge_z',
      catalogModelId: 'televes-5074',
    },
    {
      id: 'l10',
      sourceNodeId: 'mono-4',
      sourcePortId: 'rf_out_b',
      targetNodeId: 'split-1',
      targetPortId: 'rf_in',
      linkType: 'coax_rg6',
      catalogModelId: 'televes-214102',
      lengthMeters: 1,
    },
    // Dos cables cap a la xarxa de distribució (RD 346/2011, annex I): MATV + SAT1 i MATV + SAT2
    {
      id: 'l11',
      sourceNodeId: 'split-1',
      sourcePortId: 'rf_out_1',
      targetNodeId: 'rits-out',
      targetPortId: 'rf_in',
      linkType: 'coax_rg6',
      catalogModelId: 'televes-214102',
      lengthMeters: 1,
    },
    {
      id: 'l12',
      sourceNodeId: 'split-1',
      sourcePortId: 'rf_out_2',
      targetNodeId: 'rits-out',
      targetPortId: 'rf_in_2',
      linkType: 'coax_rg6',
      catalogModelId: 'televes-214102',
      lengthMeters: 1,
    },
    // Alimentació en cadena: font → mono-4 → mono-3 → mono-2 → mono-1 (ponts entre mòduls contigus)
    { id: 'p1', sourceNodeId: 'psu-1', sourcePortId: 'dc_out', targetNodeId: 'mono-4', targetPortId: 'dc_in', linkType: 'dc_power', catalogModelId: DC_BRIDGE_ID },
    { id: 'p2', sourceNodeId: 'mono-4', sourcePortId: 'dc_in', targetNodeId: 'mono-3', targetPortId: 'dc_in', linkType: 'dc_power', catalogModelId: DC_BRIDGE_ID },
    { id: 'p3', sourceNodeId: 'mono-3', sourcePortId: 'dc_in', targetNodeId: 'mono-2', targetPortId: 'dc_in', linkType: 'dc_power', catalogModelId: DC_BRIDGE_ID },
    { id: 'p4', sourceNodeId: 'mono-2', sourcePortId: 'dc_in', targetNodeId: 'mono-1', targetPortId: 'dc_in', linkType: 'dc_power', catalogModelId: DC_BRIDGE_ID },
  );

  return links;
}

function buildDocumentShell(
  studentId: string,
  group: string,
  nodes: PlacedNode[],
  links: PlacedLink[],
  observations: string,
): ProjectDocument {
  const ictProfile = loadIctProfileForDate(PRACTICA_01_SCENARIO.statementDate);
  const effectiveSeed = deriveEffectiveSeed(PRACTICA_01_SCENARIO.baseSeed, studentId);

  const draft: ProjectDocument = {
    schemaVersion: PROJECT_SCHEMA_VERSION,
    scenarioId: PRACTICA_01_SCENARIO.id,
    scenarioVersion: PRACTICA_01_SCENARIO.version,
    catalogVersion: CATALOG_VERSION,
    ictProfileId: ictProfile.id,
    statementDate: PRACTICA_01_SCENARIO.statementDate,
    student: {
      nameOrId: studentId,
      group,
    },
    effectiveSeed,
    nodes: syncMountedPositions(nodes, CATALOG_BY_ID),
    links,
    activeFaults: [],
    observations,
    actionLog: [],
    fingerprintSha256: '0'.repeat(64),
    updatedAt: REFERENCE_UPDATED_AT,
  };

  const simulation = simulateHeadend({
    project: draft,
    scenario: PRACTICA_01_SCENARIO,
    catalogMap: CATALOG_BY_ID,
  });
  const verification = evaluateProject({
    project: draft,
    scenario: PRACTICA_01_SCENARIO,
    catalogMap: CATALOG_BY_ID,
    simulation,
    profile: ictProfile,
  });

  const fingerprintSha256 = computeEvaluatedProjectFingerprint({
    project: draft,
    scenario: PRACTICA_01_SCENARIO,
    simulation,
    verification,
  });

  return {
    ...draft,
    fingerprintSha256,
  };
}

/**
 * Construeix el projecte de referència resolt i calibrat automàticament per a qualsevol
 * variant d'alumne de la Pràctica 1, ajustant cada monocanal en passos de 0,5 dB per
 * assolir la consigna de 96,0 dBµV (±1,5 dB) i desnivell < 3 dB.
 */
export function buildPractica01ReferenceProject(
  studentId = 'Alumne Referència',
  group = '2n STI',
): ProjectDocument {
  const nominalGains: [number, number, number, number] = [38.0, 38.0, 38.0, 38.0];
  const initialDraft = buildDocumentShell(
    studentId,
    group,
    createBaseNodes(nominalGains, true),
    createBaseLinks(true, true),
    'Muntatge complet de referència de la Pràctica 1 amb cadena Z T12, càrregues de 75 Ω i guanys ajustats a 96,0 dBµV.',
  );

  const initialSim = simulateHeadend({
    project: initialDraft,
    scenario: PRACTICA_01_SCENARIO,
    catalogMap: CATALOG_BY_ID,
  });

  const headendPoint = initialSim.headendOutputPointId
    ? initialSim.measurementPoints[initialSim.headendOutputPointId]
    : undefined;

  const calibratedNodes = initialDraft.nodes.map((node) => {
    const model = CATALOG_BY_ID[node.modelId];
    if (model?.family !== 'monocanal' || node.settings.channel === undefined) {
      return node;
    }

    const mux = PRACTICA_01_SCENARIO.muxes.find((m) => m.channel === node.settings.channel);
    const sample = headendPoint?.channels.find((c) => c.channel === node.settings.channel);
    if (!mux || sample?.levelDbuv === null || sample?.levelDbuv === undefined) {
      return node;
    }

    const [minGain, maxGain] = model.rfSpecs.gainRegulationRangeDb ?? [20, 50];
    const step = model.rfSpecs.gainStepDb ?? 0.5;
    const currentGain = node.settings.gainDb ?? 38.0;
    const deltaDb = mux.targetHeadendOutputDbuv - sample.levelDbuv;
    const calibratedGain = clampAndRoundStep(currentGain + deltaDb, minGain, maxGain, step);

    return {
      ...node,
      settings: {
        ...node.settings,
        gainDb: calibratedGain,
      },
    };
  });

  return buildDocumentShell(
    studentId,
    group,
    calibratedNodes,
    initialDraft.links,
    initialDraft.observations,
  );
}

/**
 * Construeix un muntatge amb fallades realistes (excés de guany en MPE2 > 113 dBµV,
 * desnivell > 3 dB i absència de càrrega terminal de 75 Ω a la sortida Z lliure)
 * per a validació d'informes PDF i proves de no compliment.
 */
export function buildPractica01FailingProject(
  studentId = 'Alumne No Compleix',
  group = '2n STI',
): ProjectDocument {
  const nodes = createBaseNodes([41.5, 50.0, 34.0, 40.0], false);
  nodes.splice(6, 0, { id: 'load-in', modelId: 'televes-4061', position: LOAD_IN_POSITION, settings: {} });

  const links = createBaseLinks(true, false);

  return buildDocumentShell(
    studentId,
    group,
    nodes,
    links,
    'Muntatge amb incidències reals: guany excessiu a C28 (MPE2 > 113 dBµV i sobrecàrrega en presa favorable), desnivell > 3 dB i port Z de sortida sense càrrega de 75 Ω.',
  );
}

/**
 * Construeix un muntatge parcialment cablejat (sense tots els canals ni alimentació completa)
 * per verificar el comportament de muntatge incomplet (`no_avaluable`) al simulador i al PDF.
 */
export function buildPractica01IncompleteProject(
  studentId = 'Alumne Incomplet',
  group = '2n STI',
): ProjectDocument {
  const nodes: PlacedNode[] = [
    { id: 'ant-1', modelId: 'televes-149221', position: ANTENNA_POSITION, settings: {} },
    { id: 'rack-1', modelId: 'televes-5239', position: RACK_POSITION, settings: {} },
    {
      id: 'mono-1',
      modelId: 'televes-509812',
      position: { x: 0, y: 0 },
      settings: { channel: 22, gainDb: 41.5 },
      mount: { rackNodeId: 'rack-1', slot: 2 },
    },
    {
      id: 'mono-2',
      modelId: 'televes-509812',
      position: { x: 0, y: 0 },
      settings: { channel: 28, gainDb: 30.0 },
      mount: { rackNodeId: 'rack-1', slot: 3 },
    },
    {
      id: 'psu-1',
      modelId: 'televes-549812',
      position: { x: 0, y: 0 },
      settings: {},
      mount: { rackNodeId: 'rack-1', slot: 0 },
    },
    { id: 'rits-out', modelId: 'rits-dist-out', position: RITS_OUT_POSITION, settings: {} },
  ];

  const links: PlacedLink[] = [
    {
      id: 'l1',
      sourceNodeId: 'ant-1',
      sourcePortId: 'rf_out',
      targetNodeId: 'mono-1',
      targetPortId: 'rf_in_a',
      linkType: 'coax_rg6',
      catalogModelId: 'televes-214102',
      lengthMeters: 10,
    },
    {
      id: 'l2',
      sourceNodeId: 'mono-1',
      sourcePortId: 'rf_in_b',
      targetNodeId: 'mono-2',
      targetPortId: 'rf_in_a',
      linkType: 'bridge_z',
      catalogModelId: 'televes-5074',
    },
    {
      id: 'l3',
      sourceNodeId: 'mono-1',
      sourcePortId: 'rf_out_b',
      targetNodeId: 'rits-out',
      targetPortId: 'rf_in',
      linkType: 'coax_rg6',
      catalogModelId: 'televes-214102',
      lengthMeters: 1,
    },
    {
      id: 'p1',
      sourceNodeId: 'psu-1',
      sourcePortId: 'dc_out',
      targetNodeId: 'mono-1',
      targetPortId: 'dc_in',
      linkType: 'dc_power',
      catalogModelId: DC_BRIDGE_ID,
    },
  ];

  return buildDocumentShell(
    studentId,
    group,
    nodes,
    links,
    'Muntatge en curs incomplet: només s’ha connectat parcialment C22 i falten C28, C35, C44 i les terminacions de 75 Ω.',
  );
}
