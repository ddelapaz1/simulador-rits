import { RITS_FIXED_OUTPUT_Y } from '../components/physical/ritsRoom';
import { alignFreeNodeForZBridge, flipZBridgeChain } from '../domain/rack/zBridges';
import React, { createContext, useCallback, useContext, useMemo, useReducer } from 'react';
import { CATALOG_MAP, isSplitterSubtype } from '../catalog';
import type {
  ActionLogEntry,
  ActionLogType,
  CatalogEquipmentModel,
  IctProfileVersion,
  LinkType,
  NodeSettings,
  PlacedLink,
  PlacedNode,
  PracticeScenario,
  ProjectDocument,
  ProjectVerificationSummary,
  SimulationResult,
  StatementConfig,
  StudentInfo,
} from '../contracts';
import {
  computeEvaluatedProjectFingerprint,
  decodeStatementCode,
  DEFAULT_STATEMENT_CODE,
  deriveEffectiveSeed,
  encodeStatementCode,
  evaluateProject,
  generateRandomStatementConfig,
  getStatementConfigFromCode,
  loadIctProfileForDate,
  resolveScenarioForStatementCode,
  simulateHeadend,
  validateLink,
} from '../domain';
import {
  areMountedAdjacent,
  canMountAt,
  findFirstFreeMount,
  findNearestFreeMount,
  hasCompatibleRack,
  syncMountedPositions,
} from '../domain/rack/rackLayout';
import {
  buildReferenceProjectForScenario,
  PRACTICA_01,
  SCENARIOS_BY_ID,
} from '../scenarios';
import {
  createEmptyProject,
  loadActiveProject,
  saveActiveProject,
  validateImportedProjectJson,
} from './projectStorage';

const MAX_UNDO_HISTORY = 60;

export interface ComputedProjectBundle {
  project: ProjectDocument;
  scenario: PracticeScenario;
  ictProfile: IctProfileVersion;
  simulation: SimulationResult;
  verification: ProjectVerificationSummary;
}

export interface ProjectStoreState extends ComputedProjectBundle {
  past: ProjectDocument[];
  future: ProjectDocument[];
  recoveredSession: boolean;
  importError: string | null;
}

export interface StoreDeps {
  catalogMap: Record<string, CatalogEquipmentModel>;
  scenariosById: Record<string, PracticeScenario>;
  defaultScenario: PracticeScenario;
  storage?: Storage;
}

const DEFAULT_DEPS: StoreDeps = {
  catalogMap: CATALOG_MAP,
  scenariosById: SCENARIOS_BY_ID,
  defaultScenario: PRACTICA_01,
};

function createActionId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `act-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function appendLog(
  log: ActionLogEntry[],
  type: ActionLogType,
  summaryCa: string,
  details?: Record<string, string | number | boolean>,
): ActionLogEntry[] {
  const entry: ActionLogEntry = {
    id: createActionId(),
    timestamp: new Date().toISOString(),
    type,
    summaryCa,
    ...(details ? { details } : {}),
  };
  return [...log, entry];
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function roundToStep(value: number, step: number): number {
  if (step <= 0) return value;
  return Math.round(value / step) * step;
}

function defaultSettingsForModel(model: CatalogEquipmentModel): NodeSettings {
  if (model.family === 'monocanal') {
    const minCh = model.rfSpecs.channelsSupported?.[0] ?? 21;
    const [minGain, maxGain] = model.rfSpecs.gainRegulationRangeDb ?? [20, 48];
    const nominal = model.rfSpecs.nominalGainDb ?? maxGain;
    if (model.rfSpecs.serviceBand) return { gainDb: clamp(nominal, minGain, maxGain) };
    return {
      channel: minCh,
      gainDb: clamp(nominal, minGain, maxGain),
    };
  }
  if (model.family === 'broadband') {
    const [minGain, maxGain] = model.rfSpecs.gainRegulationRangeDb ?? [0, 50];
    const nominal = model.rfSpecs.nominalGainDb ?? maxGain;
    return { gainDb: clamp(nominal, minGain, maxGain) };
  }
  if (model.family === 'programmable') {
    if (model.rfSpecs.targetOutputRangeDbuv) {
      const [minOut, maxOut] = model.rfSpecs.targetOutputRangeDbuv;
      return { targetOutputDbuv: clamp(100, minOut, maxOut) };
    }
    const [minGain, maxGain] = model.rfSpecs.gainRegulationRangeDb ?? [20, 60];
    const nominal = model.rfSpecs.nominalGainDb ?? maxGain;
    return { gainDb: clamp(nominal, minGain, maxGain) };
  }
  if (model.subtype === 'attenuator_variable') {
    const [minAtt] = model.rfSpecs.variableAttenuationRangeDb ?? [0, 20];
    return {
      attenuationDb: minAtt,
    };
  }
  return {};
}

function sanitizeNodeSettings(
  model: CatalogEquipmentModel | undefined,
  current: NodeSettings,
  patch: Partial<NodeSettings>,
): NodeSettings {
  const next: NodeSettings = { ...current, ...patch };
  if (!model) return next;

  if (
    model.family === 'monocanal' ||
    model.family === 'broadband' ||
    model.family === 'programmable'
  ) {
    if (model.family === 'monocanal' && next.channel !== undefined) {
      const [minCh, maxCh] = model.rfSpecs.channelsSupported ?? [21, 48];
      next.channel = Math.round(clamp(next.channel, minCh, maxCh));
    }
    if (next.gainDb !== undefined) {
      const [minGain, maxGain] = model.rfSpecs.gainRegulationRangeDb ?? [0, 80];
      const step = model.rfSpecs.gainStepDb ?? 0.5;
      next.gainDb = Number(roundToStep(clamp(next.gainDb, minGain, maxGain), step).toFixed(2));
    }
    if (next.targetOutputDbuv !== undefined && model.rfSpecs.targetOutputRangeDbuv) {
      const [minOut, maxOut] = model.rfSpecs.targetOutputRangeDbuv;
      next.targetOutputDbuv = Number(
        roundToStep(clamp(next.targetOutputDbuv, minOut, maxOut), 0.5).toFixed(1),
      );
    }
  }

  if (model.subtype === 'attenuator_variable' && next.attenuationDb !== undefined) {
    const [minAtt, maxAtt] = model.rfSpecs.variableAttenuationRangeDb ?? [0, 30];
    next.attenuationDb = Number(roundToStep(clamp(next.attenuationDb, minAtt, maxAtt), 0.5).toFixed(2));
  }

  if (next.label !== undefined && next.label === '') {
    delete next.label;
  }
  if ('targetOutputDbuv' in next && next.targetOutputDbuv === undefined) {
    delete next.targetOutputDbuv;
  }
  if ('gainDb' in next && next.gainDb === undefined) {
    delete next.gainDb;
  }

  return next;
}

function areNodeSettingsEqual(a: NodeSettings, b: NodeSettings): boolean {
  return (
    a.channel === b.channel &&
    a.gainDb === b.gainDb &&
    a.targetOutputDbuv === b.targetOutputDbuv &&
    a.attenuationDb === b.attenuationDb &&
    a.label === b.label &&
    Boolean(a.zInSwapped) === Boolean(b.zInSwapped) &&
    Boolean(a.zOutSwapped) === Boolean(b.zOutSwapped)
  );
}

function nextNodeId(model: CatalogEquipmentModel, nodes: PlacedNode[]): string {
  const prefixMap: Record<string, string> = {
    antenna: 'ant',
    monocanal: 'mono',
    broadband: 'ba',
    programmable: 'prog',
    passive:
      model.subtype === 'load_75ohm'
        ? 'load'
        : isSplitterSubtype(model.subtype)
          ? 'rep'
          : model.subtype === 'mixer_matv_sat'
            ? 'mix'
            : model.subtype === 'filter_lte'
              ? 'flt'
              : 'atn',
    accessory_power: model.subtype === 'rack_rail' ? 'rack' : 'psu',
    interconnect: 'cbl',
    distribution_exit: 'rits',
  };
  const prefix = prefixMap[model.family] ?? 'eq';
  let index = 1;
  const used = new Set(nodes.map((n) => n.id));
  while (used.has(`${prefix}-${index}`)) {
    index += 1;
  }
  return `${prefix}-${index}`;
}

function nextLinkId(links: PlacedLink[]): string {
  const used = new Set(links.map((l) => l.id));
  let index = 1;
  while (used.has(`link-${index}`)) {
    index += 1;
  }
  return `link-${index}`;
}

function defaultPositionForNewNode(
  model: CatalogEquipmentModel,
  nodes: PlacedNode[],
  catalogMap: Record<string, CatalogEquipmentModel>,
): { x: number; y: number } {
  const count = nodes.length;
  // Posicions pensades per a la vista física dins del recinte RITS de mida fixa.
  if (model.family === 'antenna') {
    // Fila d'antenes a l'exterior, per sobre del recinte RITS (les més altes fan ~170 px)
    const antennaCount = nodes.filter((n) => n.id.startsWith('ant')).length;
    return { x: 40 + antennaCount * 190, y: -330 };
  }
  if (model.family === 'monocanal') {
    const monoCount = nodes.filter((n) => n.id.startsWith('mono')).length;
    return { x: 250 + monoCount * 110, y: 60 };
  }
  if (model.rackSpec) {
    const rackCount = nodes.filter((n) => n.id.startsWith('rack')).length;
    return { x: 230, y: 60 + rackCount * 360 };
  }
  if (model.family === 'broadband' && model.rfSpecs.serviceBand === 'SAT_FI') {
    const fiCount = nodes.filter((n) => catalogMap[n.modelId]?.rfSpecs.serviceBand === 'SAT_FI').length;
    return { x: 1150, y: 60 + fiCount * 170 };
  }
  if (model.family === 'broadband' || model.family === 'programmable') {
    const ampCount = nodes.filter((n) => {
      const m = catalogMap[n.modelId];
      return (m?.family === 'broadband' || m?.family === 'programmable') && !m.rfSpecs.serviceBand;
    }).length;
    return { x: 260 + ampCount * 240, y: 80 };
  }
  if (model.family === 'accessory_power') {
    return { x: 250, y: 430 };
  }
  if (isSplitterSubtype(model.subtype) || model.subtype === 'mixer_matv_sat') {
    // Mesclador/repartidor just per sobre de la sortida RITS
    return { x: 485, y: 545 };
  }
  if (model.family === 'distribution_exit') {
    // El tub corrugat travessa la paret inferior fixa del RITS
    return { x: 520, y: RITS_FIXED_OUTPUT_Y };
  }
  return { x: 400 + (count % 5) * 100, y: 430 + Math.floor(count / 5) * 90 };
}

export function recomputeProjectBundle(
  project: ProjectDocument,
  deps: StoreDeps = DEFAULT_DEPS,
  touchUpdatedAt = true,
): ComputedProjectBundle {
  const baseScenario = deps.scenariosById[project.scenarioId] ?? deps.defaultScenario;
  const scenario = resolveScenarioForStatementCode(baseScenario, project.statementCode);
  const ictProfile = loadIctProfileForDate(project.statementDate || scenario.statementDate);
  const effectiveSeed = deriveEffectiveSeed(scenario.baseSeed, project.student.nameOrId);

  const hydrated: ProjectDocument = {
    ...project,
    nodes: syncMountedPositions(project.nodes, deps.catalogMap),
    ictProfileId: ictProfile.id,
    effectiveSeed,
    updatedAt: touchUpdatedAt ? new Date().toISOString() : project.updatedAt,
  };

  const simulation = simulateHeadend({
    project: hydrated,
    scenario,
    catalogMap: deps.catalogMap,
  });

  const verification = evaluateProject({
    project: hydrated,
    scenario,
    catalogMap: deps.catalogMap,
    simulation,
    profile: ictProfile,
  });

  const fingerprintSha256 = computeEvaluatedProjectFingerprint({
    project: hydrated,
    scenario,
    simulation,
    verification,
  });

  return {
    project: {
      ...hydrated,
      fingerprintSha256,
    },
    scenario,
    ictProfile,
    simulation,
    verification,
  };
}

function readStatementCodeFromLocation(): string | undefined {
  if (typeof window === 'undefined') return undefined;
  try {
    const params = new URLSearchParams(window.location.search);
    const raw = params.get('enunciat') ?? params.get('code');
    if (!raw) return undefined;
    const decoded = decodeStatementCode(raw);
    if (!decoded) return undefined;
    const canonical = encodeStatementCode(decoded);
    return canonical === DEFAULT_STATEMENT_CODE ? undefined : canonical;
  } catch {
    return undefined;
  }
}

export function createInitialStoreState(deps: StoreDeps = DEFAULT_DEPS): ProjectStoreState {
  const urlCode = readStatementCodeFromLocation();
  const { project: saved, error } = loadActiveProject(
    deps.catalogMap,
    deps.scenariosById,
    deps.storage,
  );

  if (saved) {
    const effectiveSaved = urlCode ? { ...saved, statementCode: urlCode } : saved;
    const bundle = recomputeProjectBundle(effectiveSaved, deps, false);
    return {
      ...bundle,
      past: [],
      future: [],
      recoveredSession: true,
      importError: null,
    };
  }

  const baseScenario = deps.defaultScenario;
  const scenario = resolveScenarioForStatementCode(baseScenario, urlCode);
  const ictProfile = loadIctProfileForDate(scenario.statementDate);
  const seed = deriveEffectiveSeed(scenario.baseSeed, '');
  const empty = createEmptyProject(scenario, seed, ictProfile.id, undefined, urlCode);
  const bundle = recomputeProjectBundle(empty, deps, false);

  return {
    ...bundle,
    past: [],
    future: [],
    recoveredSession: false,
    importError: error ? `No s'ha pogut restaurar la sessió prèvia: ${error}` : null,
  };
}

export type ProjectStoreAction =
  | { type: 'UPDATE_STUDENT'; student: Partial<StudentInfo> }
  | { type: 'UPDATE_OBSERVATIONS'; observations: string }
  | { type: 'SET_STATEMENT_CODE'; statementCode: string; summaryCa?: string }
  | { type: 'UPDATE_STATEMENT_CONFIG'; patch: Partial<StatementConfig> }
  | {
      type: 'ADD_EQUIPMENT';
      modelId: string;
      position?: { x: number; y: number };
      mount?: { rackNodeId: string; slot: number };
      autoDirectFTarget?: { targetNodeId: string; targetPortId: string };
    }
  | { type: 'MOVE_TO_SLOT'; nodeId: string; slot: number }
  | { type: 'FLIP_Z_BRIDGE'; linkId: string }
  | { type: 'SET_NODES_POSITIONS_LIVE'; updates: { id: string; position: { x: number; y: number } }[] }
  | { type: 'COMMIT_NODE_MOVE'; nodeId: string; fromPosition: { x: number; y: number }; toPosition: { x: number; y: number } }
  | { type: 'NUDGE_NODE'; nodeId: string; dx: number; dy: number }
  | { type: 'REMOVE_EQUIPMENT'; nodeId: string }
  | { type: 'COMMIT_VALID_LINK'; link: PlacedLink; summaryCa: string; nodes?: PlacedNode[] }
  | { type: 'REMOVE_LINK'; linkId: string }
  | { type: 'UPDATE_LINK_LENGTH'; linkId: string; lengthMeters: number }
  | {
      type: 'UPDATE_NODE_SETTINGS';
      nodeId: string;
      patch: Partial<NodeSettings>;
      recordHistory?: boolean;
      logChange?: boolean;
      pastSnapshot?: ProjectDocument;
    }
  | {
      type: 'RECORD_MEASUREMENT';
      pointId: string;
      pointLabelCa: string;
      comparePointId?: string;
      comparePointLabelCa?: string;
    }
  | { type: 'RUN_VERIFICATION' }
  | { type: 'LOAD_REFERENCE_EXAMPLE' }
  | { type: 'RESET_PROJECT' }
  | { type: 'APPLY_IMPORTED_PROJECT'; project: ProjectDocument }
  | { type: 'SET_IMPORT_ERROR'; message: string | null }
  | { type: 'DISMISS_RECOVERY_BANNER' }
  | { type: 'UNDO' }
  | { type: 'REDO' };

function pushUndoSnapshot(past: ProjectDocument[], snapshot: ProjectDocument): ProjectDocument[] {
  const next = [...past, snapshot];
  if (next.length > MAX_UNDO_HISTORY) {
    return next.slice(next.length - MAX_UNDO_HISTORY);
  }
  return next;
}

export function createProjectReducer(deps: StoreDeps = DEFAULT_DEPS) {
  return function projectReducer(
    state: ProjectStoreState,
    action: ProjectStoreAction,
  ): ProjectStoreState {
    const commitWithHistory = (
      nextProject: ProjectDocument,
      pastSnapshot: ProjectDocument = state.project,
    ): ProjectStoreState => {
      const bundle = recomputeProjectBundle(nextProject, deps, true);
      saveActiveProject(bundle.project, deps.storage);
      return {
        ...state,
        ...bundle,
        past: pushUndoSnapshot(state.past, pastSnapshot),
        future: [],
        importError: null,
      };
    };

    const commitWithoutHistory = (nextProject: ProjectDocument): ProjectStoreState => {
      const bundle = recomputeProjectBundle(nextProject, deps, true);
      saveActiveProject(bundle.project, deps.storage);
      return {
        ...state,
        ...bundle,
        importError: null,
      };
    };

    switch (action.type) {
      case 'UPDATE_STUDENT': {
        const nextProject: ProjectDocument = {
          ...state.project,
          student: {
            ...state.project.student,
            ...action.student,
          },
        };
        return commitWithoutHistory(nextProject);
      }

      case 'UPDATE_OBSERVATIONS': {
        const nextProject: ProjectDocument = {
          ...state.project,
          observations: action.observations,
        };
        return commitWithoutHistory(nextProject);
      }

      case 'SET_STATEMENT_CODE': {
        const decoded = decodeStatementCode(action.statementCode);
        if (!decoded) return state;
        const canonical = encodeStatementCode(decoded);
        const storedCode = canonical === DEFAULT_STATEMENT_CODE ? undefined : canonical;
        if (state.project.statementCode === storedCode) return state;
        const nextProject: ProjectDocument = {
          ...state.project,
          ...(storedCode ? { statementCode: storedCode } : {}),
          actionLog: appendLog(
            state.project.actionLog,
            'setting_changed',
            action.summaryCa ?? `Enunciat carregat amb codi ${canonical}.`,
            { statementCode: canonical },
          ),
        };
        if (!storedCode) {
          delete nextProject.statementCode;
        }
        return commitWithHistory(nextProject);
      }

      case 'UPDATE_STATEMENT_CONFIG': {
        const current = getStatementConfigFromCode(state.project.statementCode);
        const nextConfig: StatementConfig = {
          ...current,
          ...action.patch,
        };
        const canonical = encodeStatementCode(nextConfig);
        const storedCode = canonical === DEFAULT_STATEMENT_CODE ? undefined : canonical;
        if (state.project.statementCode === storedCode) return state;
        const nextProject: ProjectDocument = {
          ...state.project,
          ...(storedCode ? { statementCode: storedCode } : {}),
          actionLog: appendLog(
            state.project.actionLog,
            'setting_changed',
            `Configuració de l'enunciat actualitzada (${canonical}).`,
            { statementCode: canonical },
          ),
        };
        if (!storedCode) {
          delete nextProject.statementCode;
        }
        return commitWithHistory(nextProject);
      }

      case 'ADD_EQUIPMENT': {
        const model = deps.catalogMap[action.modelId];
        if (!model) return state;

        const id = nextNodeId(model, state.project.nodes);
        const position =
          action.position ?? defaultPositionForNewNode(model, state.project.nodes, deps.catalogMap);
        const settings = defaultSettingsForModel(model);
        const newNode: PlacedNode = {
          id,
          modelId: model.id,
          position,
          settings,
          ...(action.mount ? { mount: action.mount } : {}),
        };
        const candidateNodes = [...state.project.nodes, newNode];
        let nextLinks = state.project.links;
        let autoLinkedMsg = '';

        if (action.autoDirectFTarget && model.subtype === 'load_75ohm') {
          const loadPort = model.ports[0];
          if (loadPort) {
            const linkId = nextLinkId(state.project.links);
            const attempt = (src: [string, string], dst: [string, string]): PlacedLink => ({
              id: linkId,
              sourceNodeId: src[0],
              sourcePortId: src[1],
              targetNodeId: dst[0],
              targetPortId: dst[1],
              linkType: 'direct_f',
            });
            const tgt: [string, string] = [
              action.autoDirectFTarget.targetNodeId,
              action.autoDirectFTarget.targetPortId,
            ];
            const ld: [string, string] = [id, loadPort.id];
            const forward = attempt(tgt, ld);
            const backward = attempt(ld, tgt);
            const chosen = validateLink({
              candidate: forward,
              nodes: candidateNodes,
              existingLinks: state.project.links,
              catalogMap: deps.catalogMap,
            }).valid
              ? forward
              : validateLink({
                    candidate: backward,
                    nodes: candidateNodes,
                    existingLinks: state.project.links,
                    catalogMap: deps.catalogMap,
                  }).valid
                ? backward
                : null;
            if (chosen) {
              nextLinks = [...state.project.links, chosen];
              autoLinkedMsg = ` i roscada a ${tgt[0]}:${tgt[1]}`;
            }
          }
        }

        const nextProject: ProjectDocument = {
          ...state.project,
          nodes: candidateNodes,
          links: nextLinks,
          actionLog: appendLog(
            state.project.actionLog,
            'equipment_added',
            action.mount
              ? `Muntat ${model.nameCa} (${model.reference}) com a "${id}" al bastidor "${action.mount.rackNodeId}", posició ${action.mount.slot + 1}.`
              : `Afegit ${model.nameCa} (${model.reference}) com a "${id}"${autoLinkedMsg}.`,
            { nodeId: id, modelId: model.id },
          ),
        };
        return commitWithHistory(nextProject);
      }

      case 'MOVE_TO_SLOT': {
        const target = state.project.nodes.find((n) => n.id === action.nodeId);
        const model = target ? deps.catalogMap[target.modelId] : undefined;
        if (!target?.mount || !model || target.mount.slot === action.slot) return state;
        const rackNode = state.project.nodes.find((n) => n.id === target.mount?.rackNodeId);
        if (
          !rackNode ||
          !canMountAt(rackNode, model, action.slot, state.project.nodes, deps.catalogMap, target.id)
        ) {
          return state;
        }
        const nextProject: ProjectDocument = {
          ...state.project,
          nodes: state.project.nodes.map((n) =>
            n.id === target.id && n.mount ? { ...n, mount: { ...n.mount, slot: action.slot } } : n,
          ),
          actionLog: appendLog(
            state.project.actionLog,
            'setting_changed',
            `Desplaçat "${target.id}" a la posició ${action.slot + 1} del bastidor "${rackNode.id}".`,
            { nodeId: target.id, slot: action.slot },
          ),
        };
        return commitWithHistory(nextProject);
      }

      case 'FLIP_Z_BRIDGE': {
        const flip = flipZBridgeChain(
          state.project.nodes,
          state.project.links,
          action.linkId,
          deps.catalogMap,
        );
        if (!flip.ok || !flip.nodes) return state;
        const nextProject: ProjectDocument = {
          ...state.project,
          nodes: flip.nodes,
          actionLog: appendLog(
            state.project.actionLog,
            'setting_changed',
            `Girat el pont Z "${action.linkId}": la cadena del bus ${flip.bus === 'in' ? "d'entrada" : 'de sortida'} (${(flip.affectedNodeIds ?? []).join(', ')}) passa a l'altra diagonal.`,
            { linkId: action.linkId },
          ),
        };
        return commitWithHistory(nextProject);
      }

      case 'SET_NODES_POSITIONS_LIVE': {
        const posMap = new Map(action.updates.map((u) => [u.id, u.position]));
        const nextNodes = syncMountedPositions(
          state.project.nodes.map((node) => {
            const updatedPos = posMap.get(node.id);
            return updatedPos ? { ...node, position: updatedPos } : node;
          }),
          deps.catalogMap,
        );
        return {
          ...state,
          project: {
            ...state.project,
            nodes: nextNodes,
          },
          importError: null,
        };
      }

      case 'COMMIT_NODE_MOVE': {
        if (
          action.fromPosition.x === action.toPosition.x &&
          action.fromPosition.y === action.toPosition.y
        ) {
          return state;
        }
        const snapshot: ProjectDocument = {
          ...state.project,
          nodes: state.project.nodes.map((n) =>
            n.id === action.nodeId ? { ...n, position: action.fromPosition } : n,
          ),
        };
        const nextProject: ProjectDocument = {
          ...state.project,
          nodes: state.project.nodes.map((n) =>
            n.id === action.nodeId ? { ...n, position: action.toPosition } : n,
          ),
        };
        return commitWithHistory(nextProject, snapshot);
      }

      case 'NUDGE_NODE': {
        const target = state.project.nodes.find((n) => n.id === action.nodeId);
        if (!target) return state;
        if (target.mount) {
          // Els equips muntats només es desplacen d'una posició a la dreta o a l'esquerra del carril.
          if (action.dx === 0) return state;
          const slot = target.mount.slot + (action.dx > 0 ? 1 : -1);
          return projectReducer(state, { type: 'MOVE_TO_SLOT', nodeId: target.id, slot });
        }
        const nextPos = {
          // Sense límit a 0: les antenes queden a l'exterior, per sobre del RITS (y < 0).
          x: Math.round(target.position.x + action.dx),
          y: Math.round(target.position.y + action.dy),
        };
        const nextProject: ProjectDocument = {
          ...state.project,
          nodes: state.project.nodes.map((n) =>
            n.id === action.nodeId ? { ...n, position: nextPos } : n,
          ),
        };
        return commitWithHistory(nextProject);
      }

      case 'REMOVE_EQUIPMENT': {
        const target = state.project.nodes.find((n) => n.id === action.nodeId);
        if (!target) return state;
        const model = deps.catalogMap[target.modelId];
        // Retirar un bastidor desmunta també els equips que hi ha fixats.
        const removedIds = new Set<string>([action.nodeId]);
        for (const n of state.project.nodes) {
          if (n.mount?.rackNodeId === action.nodeId) removedIds.add(n.id);
        }
        // També retirem les càrregues de 75 Ω roscades exclusivament a equips eliminats.
        for (const n of state.project.nodes) {
          if (removedIds.has(n.id)) continue;
          if (deps.catalogMap[n.modelId]?.subtype !== 'load_75ohm') continue;
          const nodeLinks = state.project.links.filter(
            (l) => l.sourceNodeId === n.id || l.targetNodeId === n.id,
          );
          if (
            nodeLinks.length > 0 &&
            nodeLinks.every((l) => {
              const otherId = l.sourceNodeId === n.id ? l.targetNodeId : l.sourceNodeId;
              return l.linkType === 'direct_f' && removedIds.has(otherId);
            })
          ) {
            removedIds.add(n.id);
          }
        }
        const remainingLinks = state.project.links.filter(
          (l) => !removedIds.has(l.sourceNodeId) && !removedIds.has(l.targetNodeId),
        );
        const removedLinkCount = state.project.links.length - remainingLinks.length;
        const removedMounted = removedIds.size - 1;
        const nextProject: ProjectDocument = {
          ...state.project,
          nodes: state.project.nodes.filter((n) => !removedIds.has(n.id)),
          links: remainingLinks,
          actionLog: appendLog(
            state.project.actionLog,
            'equipment_removed',
            `Eliminat ${model?.nameCa ?? target.modelId} ("${target.id}")${
              removedMounted > 0 ? `, amb ${removedMounted} equip(s) muntats,` : ''
            }${removedLinkCount > 0 ? ` i ${removedLinkCount} enllaç(os) connectats.` : '.'}`,
            { nodeId: target.id, removedLinks: removedLinkCount },
          ),
        };
        return commitWithHistory(nextProject);
      }

      case 'COMMIT_VALID_LINK': {
        const nextProject: ProjectDocument = {
          ...state.project,
          ...(action.nodes ? { nodes: action.nodes } : {}),
          links: [...state.project.links, action.link],
          actionLog: appendLog(state.project.actionLog, 'link_created', action.summaryCa, {
            linkId: action.link.id,
            linkType: action.link.linkType,
          }),
        };
        return commitWithHistory(nextProject);
      }

      case 'REMOVE_LINK': {
        const target = state.project.links.find((l) => l.id === action.linkId);
        if (!target) return state;
        const nextProject: ProjectDocument = {
          ...state.project,
          links: state.project.links.filter((l) => l.id !== action.linkId),
          actionLog: appendLog(
            state.project.actionLog,
            'link_removed',
            `Suprimit enllaç ${target.sourceNodeId}:${target.sourcePortId} → ${target.targetNodeId}:${target.targetPortId}.`,
            { linkId: target.id },
          ),
        };
        return commitWithHistory(nextProject);
      }

      case 'UPDATE_LINK_LENGTH': {
        const target = state.project.links.find((l) => l.id === action.linkId);
        if (!target || !Number.isFinite(action.lengthMeters)) return state;
        const cleanLen = Math.max(0.5, Number(action.lengthMeters.toFixed(1)));
        const nextProject: ProjectDocument = {
          ...state.project,
          links: state.project.links.map((l) =>
            l.id === action.linkId ? { ...l, lengthMeters: cleanLen } : l,
          ),
          actionLog: appendLog(
            state.project.actionLog,
            'setting_changed',
            `Ajustada longitud del cable "${target.id}" a ${cleanLen} m.`,
            { linkId: target.id, lengthMeters: cleanLen },
          ),
        };
        return commitWithHistory(nextProject);
      }

      case 'UPDATE_NODE_SETTINGS': {
        const target = state.project.nodes.find((n) => n.id === action.nodeId);
        if (!target) return state;
        const model = deps.catalogMap[target.modelId];
        const nextSettings = sanitizeNodeSettings(model, target.settings, action.patch);
        const snapshot = action.pastSnapshot ?? state.project;
        const snapshotNode = snapshot.nodes.find((n) => n.id === action.nodeId);
        if (
          action.recordHistory !== false &&
          snapshotNode &&
          areNodeSettingsEqual(snapshotNode.settings, nextSettings)
        ) {
          return state;
        }
        const nextProject: ProjectDocument = {
          ...state.project,
          nodes: state.project.nodes.map((n) =>
            n.id === action.nodeId ? { ...n, settings: nextSettings } : n,
          ),
          actionLog:
            action.logChange === false
              ? state.project.actionLog
              : appendLog(
                  state.project.actionLog,
                  'setting_changed',
                  `Ajustat ${model?.nameCa ?? target.modelId} ("${target.id}"): ${[
                    nextSettings.channel !== undefined ? `C${nextSettings.channel}` : null,
                    nextSettings.gainDb !== undefined ? `G=${nextSettings.gainDb} dB` : null,
                    nextSettings.targetOutputDbuv !== undefined
                      ? `Sout=${nextSettings.targetOutputDbuv} dBµV`
                      : null,
                    nextSettings.attenuationDb !== undefined
                      ? `A=${nextSettings.attenuationDb} dB`
                      : null,
                  ]
                    .filter(Boolean)
                    .join(', ') || 'etiqueta'}`,
                  { nodeId: target.id },
                ),
        };
        return action.recordHistory === false
          ? commitWithoutHistory(nextProject)
          : commitWithHistory(nextProject, snapshot);
      }

      case 'RECORD_MEASUREMENT': {
        const summary = action.comparePointId
          ? `Mesura comparativa A/B registrada: "${action.pointLabelCa}" vs "${action.comparePointLabelCa ?? action.comparePointId}".`
          : `Mesura registrada al punt "${action.pointLabelCa}".`;
        const nextProject: ProjectDocument = {
          ...state.project,
          actionLog: appendLog(state.project.actionLog, 'measurement_taken', summary, {
            pointId: action.pointId,
            ...(action.comparePointId ? { comparePointId: action.comparePointId } : {}),
          }),
        };
        return commitWithoutHistory(nextProject);
      }

      case 'RUN_VERIFICATION': {
        const counts = state.verification.counts;
        const summary = `Verificació ICT executada: ${counts.compleix} compleix, ${counts.no_compleix} no compleix, ${counts.no_avaluable} no avaluable.`;
        const nextProject: ProjectDocument = {
          ...state.project,
          actionLog: appendLog(state.project.actionLog, 'verification_run', summary, {
            pass: state.verification.globalApplicablePass,
            compleix: counts.compleix,
            no_compleix: counts.no_compleix,
          }),
        };
        return commitWithoutHistory(nextProject);
      }

      case 'LOAD_REFERENCE_EXAMPLE': {
        const studentName = state.project.student.nameOrId.trim() || 'Alumne Referència';
        const studentGroup = state.project.student.group.trim() || '2n STI';
        const refProject = buildReferenceProjectForScenario(
          state.scenario,
          studentName,
          studentGroup,
        );
        const codeSuffix =
          state.scenario.statementCode && state.scenario.statementCode !== DEFAULT_STATEMENT_CODE
            ? ` (${state.scenario.statementCode})`
            : '';
        const withLog: ProjectDocument = {
          ...refProject,
          actionLog: appendLog(
            refProject.actionLog,
            'equipment_added',
            `Carregat el muntatge de referència complet de la Pràctica 1${codeSuffix}.`,
          ),
        };
        return commitWithHistory(withLog);
      }

      case 'RESET_PROJECT': {
        const seed = deriveEffectiveSeed(state.scenario.baseSeed, state.project.student.nameOrId);
        const empty = createEmptyProject(
          state.scenario,
          seed,
          state.ictProfile.id,
          state.project.student,
          state.project.statementCode,
        );
        return commitWithHistory(empty);
      }

      case 'APPLY_IMPORTED_PROJECT': {
        return commitWithHistory(action.project);
      }

      case 'SET_IMPORT_ERROR': {
        return {
          ...state,
          importError: action.message,
        };
      }

      case 'DISMISS_RECOVERY_BANNER': {
        return {
          ...state,
          recoveredSession: false,
        };
      }

      case 'UNDO': {
        if (state.past.length === 0) return state;
        const previous = state.past[state.past.length - 1];
        const nextPast = state.past.slice(0, -1);
        const bundle = recomputeProjectBundle(previous, deps, true);
        saveActiveProject(bundle.project, deps.storage);
        return {
          ...state,
          ...bundle,
          past: nextPast,
          future: [state.project, ...state.future],
          importError: null,
        };
      }

      case 'REDO': {
        if (state.future.length === 0) return state;
        const [next, ...restFuture] = state.future;
        const bundle = recomputeProjectBundle(next, deps, true);
        saveActiveProject(bundle.project, deps.storage);
        return {
          ...state,
          ...bundle,
          past: pushUndoSnapshot(state.past, state.project),
          future: restFuture,
          importError: null,
        };
      }

      default:
        return state;
    }
  };
}

export interface ProjectStoreContextValue {
  state: ProjectStoreState;
  catalogMap: Record<string, CatalogEquipmentModel>;
  canUndo: boolean;
  canRedo: boolean;
  updateStudent: (student: Partial<StudentInfo>) => void;
  updateObservations: (observations: string) => void;
  updateStatementConfig: (patch: Partial<StatementConfig>) => void;
  applyStatementCode: (rawCode: string) => { ok: boolean; code?: string; errorMessage?: string };
  regenerateRandomStatement: () => string;
  resetDefaultStatement: () => void;
  addEquipment: (
    modelId: string,
    position?: { x: number; y: number },
    preferredMount?: { rackNodeId: string; slot: number },
    autoDirectFTarget?: { targetNodeId: string; targetPortId: string },
  ) => { ok: boolean; errorMessage?: string };
  moveToSlot: (nodeId: string, slot: number) => void;
  flipZBridge: (linkId: string) => void;
  setNodesPositionsLive: (updates: { id: string; position: { x: number; y: number } }[]) => void;
  commitNodeMove: (
    nodeId: string,
    fromPosition: { x: number; y: number },
    toPosition: { x: number; y: number },
  ) => void;
  nudgeNode: (nodeId: string, dx: number, dy: number) => void;
  removeEquipment: (nodeId: string) => void;
  addLink: (input: {
    sourceNodeId: string;
    sourcePortId: string;
    targetNodeId: string;
    targetPortId: string;
    linkType: LinkType;
    catalogModelId?: string;
    lengthMeters?: number;
  }) => { ok: boolean; errorMessage?: string; linkId?: string };
  removeLink: (linkId: string) => void;
  updateLinkLength: (linkId: string, lengthMeters: number) => void;
  updateNodeSettings: (
    nodeId: string,
    patch: Partial<NodeSettings>,
    options?: { recordHistory?: boolean; logChange?: boolean; pastSnapshot?: ProjectDocument },
  ) => void;
  recordMeasurement: (
    pointId: string,
    pointLabelCa: string,
    comparePointId?: string,
    comparePointLabelCa?: string,
  ) => void;
  runVerification: () => void;
  loadReferenceExample: () => void;
  resetProject: () => void;
  importProjectJson: (rawJson: string) => { ok: boolean; errors?: string[] };
  clearImportError: () => void;
  dismissRecoveryBanner: () => void;
  undo: () => void;
  redo: () => void;
}

const ProjectStoreContext = createContext<ProjectStoreContextValue | null>(null);

export const ProjectStoreProvider: React.FC<{
  children: React.ReactNode;
  deps?: StoreDeps;
}> = ({ children, deps = DEFAULT_DEPS }) => {
  const reducer = useMemo(() => createProjectReducer(deps), [deps]);
  const [state, dispatch] = useReducer(reducer, deps, createInitialStoreState);

  const updateStudent = useCallback((student: Partial<StudentInfo>) => {
    dispatch({ type: 'UPDATE_STUDENT', student });
  }, []);

  const updateObservations = useCallback((observations: string) => {
    dispatch({ type: 'UPDATE_OBSERVATIONS', observations });
  }, []);

  const updateStatementConfig = useCallback((patch: Partial<StatementConfig>) => {
    dispatch({ type: 'UPDATE_STATEMENT_CONFIG', patch });
  }, []);

  const applyStatementCode = useCallback(
    (rawCode: string): { ok: boolean; code?: string; errorMessage?: string } => {
      const decoded = decodeStatementCode(rawCode);
      if (!decoded) {
        return {
          ok: false,
          errorMessage:
            'Codi d’enunciat no vàlid. Format esperat: P1-5U92-FS1-4K7M (4–6 UHF, 80–105 dBµV, serveis i variant).',
        };
      }
      const canonical = encodeStatementCode(decoded);
      dispatch({
        type: 'SET_STATEMENT_CODE',
        statementCode: canonical,
        summaryCa: `Enunciat recuperat amb codi ${canonical}.`,
      });
      return { ok: true, code: canonical };
    },
    [],
  );

  const regenerateRandomStatement = useCallback((): string => {
    let nextCode = encodeStatementCode(generateRandomStatementConfig());
    if (nextCode === (state.scenario.statementCode ?? DEFAULT_STATEMENT_CODE)) {
      nextCode = encodeStatementCode(generateRandomStatementConfig());
    }
    dispatch({
      type: 'SET_STATEMENT_CODE',
      statementCode: nextCode,
      summaryCa: `Enunciat aleatori regenerat (${nextCode}).`,
    });
    return nextCode;
  }, [state.scenario.statementCode]);

  const resetDefaultStatement = useCallback(() => {
    dispatch({
      type: 'SET_STATEMENT_CODE',
      statementCode: DEFAULT_STATEMENT_CODE,
      summaryCa: `Restaurat l'enunciat base (${DEFAULT_STATEMENT_CODE}).`,
    });
  }, []);

  const addEquipment = useCallback(
    (
      modelId: string,
      position?: { x: number; y: number },
      preferredMount?: { rackNodeId: string; slot: number },
      autoDirectFTarget?: { targetNodeId: string; targetPortId: string },
    ) => {
      const model = deps.catalogMap[modelId];
      if (!model) return { ok: false, errorMessage: 'Model de catàleg inexistent.' };
      if (model.rackMount) {
        const mount =
          findNearestFreeMount(model, state.project.nodes, deps.catalogMap, preferredMount) ??
          findFirstFreeMount(model, state.project.nodes, deps.catalogMap);
        if (!mount) {
          const hasRack = hasCompatibleRack(model.rackMount.system, state.project.nodes, deps.catalogMap);
          const rackName = model.rackMount.system === 'T12'
            ? 'el suport amb carril Televés 5239'
            : 'el carril didàctic per a mòduls Z';
          return {
            ok: false,
            errorMessage: hasRack
              ? `No queden ${model.rackMount.widthSlots > 1 ? `${model.rackMount.widthSlots} posicions contigües lliures` : 'posicions lliures'} al bastidor per a ${model.nameCa}. Afegeix un altre bastidor o allibera espai.`
              : `Abans de muntar ${model.nameCa} cal instal·lar ${rackName}: els mòduls es fixen al carril l'un al costat de l'altre.`,
          };
        }
        dispatch({ type: 'ADD_EQUIPMENT', modelId, position, mount });
        return { ok: true };
      }
      dispatch({ type: 'ADD_EQUIPMENT', modelId, position, autoDirectFTarget });
      return { ok: true };
    },
    [deps.catalogMap, state.project.nodes],
  );

  const moveToSlot = useCallback((nodeId: string, slot: number) => {
    dispatch({ type: 'MOVE_TO_SLOT', nodeId, slot });
  }, []);

  const flipZBridge = useCallback((linkId: string) => {
    dispatch({ type: 'FLIP_Z_BRIDGE', linkId });
  }, []);

  const setNodesPositionsLive = useCallback(
    (updates: { id: string; position: { x: number; y: number } }[]) => {
      dispatch({ type: 'SET_NODES_POSITIONS_LIVE', updates });
    },
    [],
  );

  const commitNodeMove = useCallback(
    (
      nodeId: string,
      fromPosition: { x: number; y: number },
      toPosition: { x: number; y: number },
    ) => {
      dispatch({ type: 'COMMIT_NODE_MOVE', nodeId, fromPosition, toPosition });
    },
    [],
  );

  const nudgeNode = useCallback((nodeId: string, dx: number, dy: number) => {
    dispatch({ type: 'NUDGE_NODE', nodeId, dx, dy });
  }, []);

  const removeEquipment = useCallback((nodeId: string) => {
    dispatch({ type: 'REMOVE_EQUIPMENT', nodeId });
  }, []);

  const addLink = useCallback(
    (input: {
      sourceNodeId: string;
      sourcePortId: string;
      targetNodeId: string;
      targetPortId: string;
      linkType: LinkType;
      catalogModelId?: string;
      lengthMeters?: number;
    }) => {
      const sourceNode = state.project.nodes.find((n) => n.id === input.sourceNodeId);
      const targetNode = state.project.nodes.find((n) => n.id === input.targetNodeId);
      if (!sourceNode || !targetNode) {
        return { ok: false, errorMessage: 'Cal seleccionar dos equips vàlids.' };
      }
      const sourceModel = deps.catalogMap[sourceNode.modelId];
      const targetModel = deps.catalogMap[targetNode.modelId];
      const sourcePort = sourceModel?.ports.find((p) => p.id === input.sourcePortId);
      const targetPort = targetModel?.ports.find((p) => p.id === input.targetPortId);
      if (!sourcePort || !targetPort) {
        return { ok: false, errorMessage: 'Port seleccionat inexistent.' };
      }

      const id = nextLinkId(state.project.links);
      // Entre equips contigus del bastidor, l'alimentació va amb pont d'alimentació.
      let catalogModelId = input.catalogModelId;
      if (
        input.linkType === 'dc_power' &&
        !catalogModelId &&
        areMountedAdjacent(sourceNode, targetNode, deps.catalogMap)
      ) {
        catalogModelId = Object.values(deps.catalogMap).find((m) => m.subtype === 'bridge_dc')?.id;
      }
      const newLink: PlacedLink = {
        id,
        sourceNodeId: input.sourceNodeId,
        sourcePortId: input.sourcePortId,
        targetNodeId: input.targetNodeId,
        targetPortId: input.targetPortId,
        linkType: input.linkType,
        ...(catalogModelId ? { catalogModelId } : {}),
        ...(input.linkType === 'coax_rg6'
          ? { lengthMeters: Math.max(0.5, input.lengthMeters ?? 1) }
          : {}),
      };

      let validation = validateLink({
        candidate: newLink,
        nodes: state.project.nodes,
        existingLinks: state.project.links,
        catalogMap: deps.catalogMap,
      });
      let alignedNodes: PlacedNode[] | undefined;

      if (!validation.valid && newLink.linkType === 'bridge_z') {
        const candidateNodes = alignFreeNodeForZBridge(
          state.project.nodes,
          state.project.links,
          newLink,
          deps.catalogMap,
        );
        if (candidateNodes) {
          const retry = validateLink({
            candidate: newLink,
            nodes: candidateNodes,
            existingLinks: state.project.links,
            catalogMap: deps.catalogMap,
          });
          if (retry.valid) {
            validation = retry;
            alignedNodes = candidateNodes;
          }
        }
      }

      if (!validation.valid) {
        return {
          ok: false,
          errorMessage: validation.messageCa ?? 'Enllaç incompatible segons les regles RF/CC.',
        };
      }

      const linkNames: Record<LinkType, string> = {
        coax_rg6: `coaxial RG-6 (${newLink.lengthMeters ?? 1} m)`,
        bridge_z: 'pont Z',
        direct_f: 'connexió directa F',
        dc_power: catalogModelId && deps.catalogMap[catalogModelId]?.subtype === 'bridge_dc'
          ? "pont d'alimentació +24 Vcc"
          : 'alimentació +24 Vcc',
      };

      const summaryCa = `Connectat ${linkNames[input.linkType]}: ${sourceNode.id}:${sourcePort.labelCa} → ${targetNode.id}:${targetPort.labelCa}.`;
      dispatch({
        type: 'COMMIT_VALID_LINK',
        link: newLink,
        summaryCa,
        ...(alignedNodes ? { nodes: alignedNodes } : {}),
      });
      return { ok: true, linkId: id };
    },
    [deps.catalogMap, state.project.links, state.project.nodes],
  );

  const removeLink = useCallback((linkId: string) => {
    dispatch({ type: 'REMOVE_LINK', linkId });
  }, []);

  const updateLinkLength = useCallback((linkId: string, lengthMeters: number) => {
    dispatch({ type: 'UPDATE_LINK_LENGTH', linkId, lengthMeters });
  }, []);

  const updateNodeSettings = useCallback(
    (
      nodeId: string,
      patch: Partial<NodeSettings>,
      options?: { recordHistory?: boolean; logChange?: boolean; pastSnapshot?: ProjectDocument },
    ) => {
      dispatch({
        type: 'UPDATE_NODE_SETTINGS',
        nodeId,
        patch,
        recordHistory: options?.recordHistory,
        logChange: options?.logChange,
        pastSnapshot: options?.pastSnapshot,
      });
    },
    [],
  );

  const recordMeasurement = useCallback(
    (
      pointId: string,
      pointLabelCa: string,
      comparePointId?: string,
      comparePointLabelCa?: string,
    ) => {
      dispatch({
        type: 'RECORD_MEASUREMENT',
        pointId,
        pointLabelCa,
        comparePointId,
        comparePointLabelCa,
      });
    },
    [],
  );

  const runVerification = useCallback(() => {
    dispatch({ type: 'RUN_VERIFICATION' });
  }, []);

  const loadReferenceExample = useCallback(() => {
    dispatch({ type: 'LOAD_REFERENCE_EXAMPLE' });
  }, []);

  const resetProject = useCallback(() => {
    dispatch({ type: 'RESET_PROJECT' });
  }, []);

  const importProjectJson = useCallback(
    (rawJson: string): { ok: boolean; errors?: string[] } => {
      const validation = validateImportedProjectJson(rawJson, deps.catalogMap, deps.scenariosById);
      if (!validation.ok) {
        dispatch({ type: 'SET_IMPORT_ERROR', message: validation.errors.join(' ') });
        return { ok: false, errors: validation.errors };
      }
      dispatch({ type: 'APPLY_IMPORTED_PROJECT', project: validation.project });
      return { ok: true };
    },
    [deps.catalogMap, deps.scenariosById],
  );

  const clearImportError = useCallback(() => {
    dispatch({ type: 'SET_IMPORT_ERROR', message: null });
  }, []);

  const dismissRecoveryBanner = useCallback(() => {
    dispatch({ type: 'DISMISS_RECOVERY_BANNER' });
  }, []);

  const undo = useCallback(() => {
    dispatch({ type: 'UNDO' });
  }, []);

  const redo = useCallback(() => {
    dispatch({ type: 'REDO' });
  }, []);

  const value = useMemo<ProjectStoreContextValue>(
    () => ({
      state,
      catalogMap: deps.catalogMap,
      canUndo: state.past.length > 0,
      canRedo: state.future.length > 0,
      updateStudent,
      updateObservations,
      updateStatementConfig,
      applyStatementCode,
      regenerateRandomStatement,
      resetDefaultStatement,
      addEquipment,
      moveToSlot,
      flipZBridge,
      setNodesPositionsLive,
      commitNodeMove,
      nudgeNode,
      removeEquipment,
      addLink,
      removeLink,
      updateLinkLength,
      updateNodeSettings,
      recordMeasurement,
      runVerification,
      loadReferenceExample,
      resetProject,
      importProjectJson,
      clearImportError,
      dismissRecoveryBanner,
      undo,
      redo,
    }),
    [
      state,
      deps.catalogMap,
      updateStudent,
      updateObservations,
      updateStatementConfig,
      applyStatementCode,
      regenerateRandomStatement,
      resetDefaultStatement,
      addEquipment,
      moveToSlot,
      flipZBridge,
      setNodesPositionsLive,
      commitNodeMove,
      nudgeNode,
      removeEquipment,
      addLink,
      removeLink,
      updateLinkLength,
      updateNodeSettings,
      recordMeasurement,
      runVerification,
      loadReferenceExample,
      resetProject,
      importProjectJson,
      clearImportError,
      dismissRecoveryBanner,
      undo,
      redo,
    ],
  );

  return React.createElement(ProjectStoreContext.Provider, { value }, children);
};

export function useProjectStore(): ProjectStoreContextValue {
  const ctx = useContext(ProjectStoreContext);
  if (!ctx) {
    throw new Error('useProjectStore must be used inside ProjectStoreProvider');
  }
  return ctx;
}
