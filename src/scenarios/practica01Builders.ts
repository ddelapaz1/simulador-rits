import { RITS_FIXED_OUTPUT_Y } from '../components/physical/ritsRoom';
import { CATALOG_BY_ID } from '../catalog';
import { syncMountedPositions } from '../domain/rack/rackLayout';
import {
  CATALOG_VERSION,
  PROJECT_SCHEMA_VERSION,
  type PlacedLink,
  type PlacedNode,
  type PracticeScenario,
  type ProjectDocument,
} from '../contracts';
import {
  computeEvaluatedProjectFingerprint,
  DEFAULT_STATEMENT_CODE,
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
 * Construeix un muntatge de referència complet i calibrat per a qualsevol enunciat
 * configurat o regenerat aleatòriament (4–6 canals UHF, 80–105 dBµV, FM, DAB i 0–2 parabòliques).
 * Per a l'enunciat base per defecte, retorna exactament el muntatge clàssic de `buildPractica01ReferenceProject`.
 */
export function buildReferenceProjectForScenario(
  scenario: PracticeScenario,
  studentId = 'Alumne Referència',
  group = '2n STI',
): ProjectDocument {
  const isDefault =
    !scenario.statementCode || scenario.statementCode === DEFAULT_STATEMENT_CODE;
  if (isDefault) {
    return buildPractica01ReferenceProject(studentId, group);
  }

  const ictProfile = loadIctProfileForDate(scenario.statementDate);
  const effectiveSeed = deriveEffectiveSeed(scenario.baseSeed, studentId);

  // Ordenem els múltiplexs del més feble al més fort per minimitzar les pèrdues de pas Z al més feble.
  const orderedMuxes = [...scenario.muxes].sort(
    (a, b) => (a.baseLevelDbuv ?? 60) - (b.baseLevelDbuv ?? 60) || a.channel - b.channel,
  );

  const req = scenario.requiredServices;
  const needFm = Boolean(req?.fm);
  const needDab = Boolean(req?.dab);
  const satDishes = req?.satDishes ?? 0;

  const nodes: PlacedNode[] = [
    { id: 'ant-1', modelId: 'televes-149221', position: ANTENNA_POSITION, settings: {} },
    { id: 'rack-1', modelId: 'televes-5239', position: RACK_POSITION, settings: {} },
  ];
  const links: PlacedLink[] = [];
  let linkIdx = 1;
  const nextL = () => `l${linkIdx++}`;

  // Mòduls monocanal UHF (4..6)
  const mountedModuleIds: string[] = [];
  orderedMuxes.forEach((mux, idx) => {
    const id = `mono-${idx + 1}`;
    mountedModuleIds.push(id);
    nodes.push({
      id,
      modelId: 'televes-509812',
      position: { x: 0, y: 0 },
      settings: { channel: mux.channel, gainDb: 38.0 },
      mount: { rackNodeId: 'rack-1', slot: idx },
    });
  });

  // Cablejat entrada UHF (antena -> mono-1 -> ... -> mono-N -> càrrega 75 Ω)
  links.push({
    id: nextL(),
    sourceNodeId: 'ant-1',
    sourcePortId: 'rf_out',
    targetNodeId: 'mono-1',
    targetPortId: 'rf_in_a',
    linkType: 'coax_rg6',
    catalogModelId: 'televes-214102',
    lengthMeters: 5,
  });
  for (let i = 0; i < orderedMuxes.length - 1; i += 1) {
    links.push({
      id: nextL(),
      sourceNodeId: `mono-${i + 1}`,
      sourcePortId: 'rf_in_b',
      targetNodeId: `mono-${i + 2}`,
      targetPortId: 'rf_in_a',
      linkType: 'bridge_z',
      catalogModelId: 'televes-5074',
    });
  }
  nodes.push({
    id: 'load-in',
    modelId: 'televes-4061',
    position: LOAD_IN_POSITION,
    settings: {},
  });
  links.push({
    id: nextL(),
    sourceNodeId: `mono-${orderedMuxes.length}`,
    sourcePortId: 'rf_in_b',
    targetNodeId: 'load-in',
    targetPortId: 'rf_term',
    linkType: 'direct_f',
  });

  // Mòdul de banda FM / DAB opcional
  let nextSlot = orderedMuxes.length;
  let nextAntX = ANTENNA_POSITION.x + 190;
  if (needFm || needDab) {
    const antModelId =
      needFm && needDab ? 'iskra-dab-fm-f' : needFm ? 'televes-1201' : 'televes-1050';
    const modModelId = needFm ? 'televes-509012' : 'televes-508312';
    const radioModId = 'mono-radio';
    mountedModuleIds.push(radioModId);

    nodes.push(
      { id: 'ant-radio', modelId: antModelId, position: { x: nextAntX, y: -330 }, settings: {} },
      {
        id: radioModId,
        modelId: modModelId,
        position: { x: 0, y: 0 },
        settings: { gainDb: needFm ? 40 : 45 },
        mount: { rackNodeId: 'rack-1', slot: nextSlot },
      },
      { id: 'load-radio-in', modelId: 'televes-4061', position: { x: 520, y: -40 }, settings: {} },
    );
    nextSlot += 1;
    nextAntX += 190;

    links.push(
      {
        id: nextL(),
        sourceNodeId: 'ant-radio',
        sourcePortId: 'rf_out',
        targetNodeId: radioModId,
        targetPortId: 'rf_in_a',
        linkType: 'coax_rg6',
        catalogModelId: 'televes-214102',
        lengthMeters: 5,
      },
      {
        id: nextL(),
        sourceNodeId: radioModId,
        sourcePortId: 'rf_in_b',
        targetNodeId: 'load-radio-in',
        targetPortId: 'rf_term',
        linkType: 'direct_f',
      },
    );
  }

  // Font d'alimentació T12 al costat dels mòduls (fins a 6×195 + 220 = 1390 mA <= 1500 mA)
  nodes.push({
    id: 'psu-1',
    modelId: 'televes-549812',
    position: { x: 0, y: 0 },
    settings: {},
    mount: { rackNodeId: 'rack-1', slot: nextSlot },
  });

  // Bus Z de sortida (càrrega 75 Ω a mono-1:rf_out_a -> cadena completa fins a l'últim mòdul)
  nodes.push({
    id: 'load-out',
    modelId: 'televes-4061',
    position: { x: 170, y: 300 },
    settings: {},
  });
  links.push({
    id: nextL(),
    sourceNodeId: 'load-out',
    sourcePortId: 'rf_term',
    targetNodeId: mountedModuleIds[0],
    targetPortId: 'rf_out_a',
    linkType: 'direct_f',
  });
  for (let i = 0; i < mountedModuleIds.length - 1; i += 1) {
    links.push({
      id: nextL(),
      sourceNodeId: mountedModuleIds[i],
      sourcePortId: 'rf_out_b',
      targetNodeId: mountedModuleIds[i + 1],
      targetPortId: 'rf_out_a',
      linkType: 'bridge_z',
      catalogModelId: 'televes-5074',
    });
  }

  // Ponts d'alimentació +24 Vcc en cadena des de psu-1 cap a l'esquerra
  const lastModuleId = mountedModuleIds[mountedModuleIds.length - 1];
  links.push({
    id: `p1`,
    sourceNodeId: 'psu-1',
    sourcePortId: 'dc_out',
    targetNodeId: lastModuleId,
    targetPortId: 'dc_in',
    linkType: 'dc_power',
    catalogModelId: DC_BRIDGE_ID,
  });
  for (let i = mountedModuleIds.length - 1; i > 0; i -= 1) {
    links.push({
      id: `p${mountedModuleIds.length - i + 1}`,
      sourceNodeId: mountedModuleIds[i],
      sourcePortId: 'dc_in',
      targetNodeId: mountedModuleIds[i - 1],
      targetPortId: 'dc_in',
      linkType: 'dc_power',
      catalogModelId: DC_BRIDGE_ID,
    });
  }

  // Repartidor 2D i sortida RITS (amb 0, 1 o 2 amplificadors de FI satèl·lit Televés 5363)
  nodes.push(
    { id: 'split-1', modelId: 'televes-543503', position: SPLITTER_POSITION, settings: {} },
    { id: 'rits-out', modelId: 'rits-dist-out', position: RITS_OUT_POSITION, settings: {} },
  );
  links.push({
    id: nextL(),
    sourceNodeId: lastModuleId,
    sourcePortId: 'rf_out_b',
    targetNodeId: 'split-1',
    targetPortId: 'rf_in',
    linkType: 'coax_rg6',
    catalogModelId: 'televes-214102',
    lengthMeters: 1,
  });

  if (satDishes === 0) {
    links.push(
      {
        id: nextL(),
        sourceNodeId: 'split-1',
        sourcePortId: 'rf_out_1',
        targetNodeId: 'rits-out',
        targetPortId: 'rf_in',
        linkType: 'coax_rg6',
        catalogModelId: 'televes-214102',
        lengthMeters: 1,
      },
      {
        id: nextL(),
        sourceNodeId: 'split-1',
        sourcePortId: 'rf_out_2',
        targetNodeId: 'rits-out',
        targetPortId: 'rf_in_2',
        linkType: 'coax_rg6',
        catalogModelId: 'televes-214102',
        lengthMeters: 1,
      },
    );
  } else {
    // Cable 1: MATV + SAT1 mitjançant amplificador FI Televés 5363
    nodes.push(
      { id: 'ant-sat-1', modelId: 'televes-7903-7475', position: { x: nextAntX, y: -330 }, settings: {} },
      { id: 'fi-1', modelId: 'televes-5363', position: { x: 760, y: 400 }, settings: { gainDb: 40 } },
    );
    nextAntX += 190;
    links.push(
      {
        id: nextL(),
        sourceNodeId: 'ant-sat-1',
        sourcePortId: 'rf_out',
        targetNodeId: 'fi-1',
        targetPortId: 'rf_in_sat',
        linkType: 'coax_rg6',
        catalogModelId: 'televes-214102',
        lengthMeters: 5,
      },
      {
        id: nextL(),
        sourceNodeId: 'split-1',
        sourcePortId: 'rf_out_1',
        targetNodeId: 'fi-1',
        targetPortId: 'rf_in_terr',
        linkType: 'coax_rg6',
        catalogModelId: 'televes-214102',
        lengthMeters: 1,
      },
      {
        id: nextL(),
        sourceNodeId: 'fi-1',
        sourcePortId: 'rf_out',
        targetNodeId: 'rits-out',
        targetPortId: 'rf_in',
        linkType: 'coax_rg6',
        catalogModelId: 'televes-214102',
        lengthMeters: 1,
      },
    );

    if (satDishes === 2) {
      nodes.push(
        { id: 'ant-sat-2', modelId: 'televes-7903-7475', position: { x: nextAntX, y: -330 }, settings: {} },
        { id: 'fi-2', modelId: 'televes-5363', position: { x: 760, y: 540 }, settings: { gainDb: 40 } },
      );
      links.push(
        {
          id: nextL(),
          sourceNodeId: 'ant-sat-2',
          sourcePortId: 'rf_out',
          targetNodeId: 'fi-2',
          targetPortId: 'rf_in_sat',
          linkType: 'coax_rg6',
          catalogModelId: 'televes-214102',
          lengthMeters: 5,
        },
        {
          id: nextL(),
          sourceNodeId: 'split-1',
          sourcePortId: 'rf_out_2',
          targetNodeId: 'fi-2',
          targetPortId: 'rf_in_terr',
          linkType: 'coax_rg6',
          catalogModelId: 'televes-214102',
          lengthMeters: 1,
        },
        {
          id: nextL(),
          sourceNodeId: 'fi-2',
          sourcePortId: 'rf_out',
          targetNodeId: 'rits-out',
          targetPortId: 'rf_in_2',
          linkType: 'coax_rg6',
          catalogModelId: 'televes-214102',
          lengthMeters: 1,
        },
      );
    } else {
      links.push({
        id: nextL(),
        sourceNodeId: 'split-1',
        sourcePortId: 'rf_out_2',
        targetNodeId: 'rits-out',
        targetPortId: 'rf_in_2',
        linkType: 'coax_rg6',
        catalogModelId: 'televes-214102',
        lengthMeters: 1,
      });
    }
  }

  const finalize = (docNodes: PlacedNode[]): ProjectDocument => {
    const draft: ProjectDocument = {
      schemaVersion: PROJECT_SCHEMA_VERSION,
      scenarioId: scenario.id,
      scenarioVersion: scenario.version,
      catalogVersion: CATALOG_VERSION,
      ictProfileId: ictProfile.id,
      statementDate: scenario.statementDate,
      student: { nameOrId: studentId, group },
      effectiveSeed,
      statementCode: scenario.statementCode,
      nodes: syncMountedPositions(docNodes, CATALOG_BY_ID),
      links,
      activeFaults: [],
      observations: `Muntatge complet de referència per a l'enunciat ${scenario.statementCode} (${scenario.muxes.length} canals UHF a ${scenario.muxes[0]?.targetHeadendOutputDbuv ?? 96},0 dBµV).`,
      actionLog: [],
      fingerprintSha256: '0'.repeat(64),
      updatedAt: REFERENCE_UPDATED_AT,
    };

    const simulation = simulateHeadend({ project: draft, scenario, catalogMap: CATALOG_BY_ID });
    const verification = evaluateProject({
      project: draft,
      scenario,
      catalogMap: CATALOG_BY_ID,
      simulation,
      profile: ictProfile,
    });
    const fingerprintSha256 = computeEvaluatedProjectFingerprint({
      project: draft,
      scenario,
      simulation,
      verification,
    });
    return { ...draft, fingerprintSha256 };
  };

  const initialDoc = finalize(nodes);
  const initialSim = simulateHeadend({ project: initialDoc, scenario, catalogMap: CATALOG_BY_ID });
  const headendPoint = initialSim.headendOutputPointId
    ? initialSim.measurementPoints[initialSim.headendOutputPointId]
    : undefined;

  const calibratedNodes = initialDoc.nodes.map((node) => {
    const model = CATALOG_BY_ID[node.modelId];
    if (model?.family !== 'monocanal' || model.rfSpecs.serviceBand || node.settings.channel === undefined) {
      return node;
    }
    const mux = scenario.muxes.find((m) => m.channel === node.settings.channel);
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

  return finalize(calibratedNodes);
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
