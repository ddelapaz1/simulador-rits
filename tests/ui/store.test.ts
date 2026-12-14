import { describe, expect, it, beforeEach, vi } from 'vitest';
import { CATALOG_MAP } from '../../src/catalog';
import { PROJECT_SCHEMA_VERSION } from '../../src/contracts';
import { PRACTICA_01, SCENARIOS_BY_ID, buildPractica01ReferenceProject } from '../../src/scenarios';
import {
  AUTOSAVE_STORAGE_KEY,
  loadActiveProject,
  saveActiveProject,
  validateImportedProjectJson,
} from '../../src/state/projectStorage';
import {
  createInitialStoreState,
  createProjectReducer,
  type StoreDeps,
} from '../../src/state/useProjectStore';

function createMemoryStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear() {
      map.clear();
    },
    getItem(key: string) {
      return map.has(key) ? (map.get(key) ?? null) : null;
    },
    key(index: number) {
      return Array.from(map.keys())[index] ?? null;
    },
    removeItem(key: string) {
      map.delete(key);
    },
    setItem(key: string, value: string) {
      map.set(key, value);
    },
  };
}

describe('projectStorage & validateImportedProjectJson', () => {
  it('saves and loads an active project using localStorage', () => {
    const storage = createMemoryStorage();
    const refProject = buildPractica01ReferenceProject('Alumne Test', '2n STI');
    saveActiveProject(refProject, storage);

    expect(storage.getItem(AUTOSAVE_STORAGE_KEY)).toBeTruthy();

    const loaded = loadActiveProject(CATALOG_MAP, SCENARIOS_BY_ID, storage);
    expect(loaded.error).toBeNull();
    expect(loaded.project).not.toBeNull();
    expect(loaded.project?.student.nameOrId).toBe('Alumne Test');
    expect(loaded.project?.nodes.length).toBe(refProject.nodes.length);
  });

  it('rejects invalid JSON syntax and unknown schema/scenario/catalog references in Catalan', () => {
    const badSyntax = validateImportedProjectJson('{invalid', CATALOG_MAP, SCENARIOS_BY_ID);
    expect(badSyntax.ok).toBe(false);
    if (!badSyntax.ok) {
      expect(badSyntax.errors[0]).toContain('JSON vàlid');
    }

    const badSchema = validateImportedProjectJson(
      JSON.stringify({
        schemaVersion: '9.9.9',
        scenarioId: 'practica-unknown',
        nodes: [],
        links: [],
      }),
      CATALOG_MAP,
      SCENARIOS_BY_ID,
    );
    expect(badSchema.ok).toBe(false);
    if (!badSchema.ok) {
      expect(badSchema.errors.some((e) => e.includes('incompatible'))).toBe(true);
      expect(badSchema.errors.some((e) => e.includes('Escenari desconegut'))).toBe(true);
    }

    const missingModel = validateImportedProjectJson(
      JSON.stringify({
        schemaVersion: PROJECT_SCHEMA_VERSION,
        scenarioId: 'practica-01',
        nodes: [
          { id: 'n1', modelId: 'model-fantasma-999', position: { x: 10, y: 20 }, settings: {} },
        ],
        links: [],
      }),
      CATALOG_MAP,
      SCENARIOS_BY_ID,
    );
    expect(missingModel.ok).toBe(false);
    if (!missingModel.ok) {
      expect(missingModel.errors.some((e) => e.includes('model-fantasma-999'))).toBe(true);
    }

    const ref = buildPractica01ReferenceProject('Test', '2n');
    const badLinkModel = {
      ...ref,
      links: ref.links.map((l, idx) =>
        idx === 0 ? { ...l, catalogModelId: 'cable-inexistent' } : l,
      ),
    };
    const missingLinkCatalog = validateImportedProjectJson(
      JSON.stringify(badLinkModel),
      CATALOG_MAP,
      SCENARIOS_BY_ID,
    );
    expect(missingLinkCatalog.ok).toBe(false);
    if (!missingLinkCatalog.ok) {
      expect(missingLinkCatalog.errors.some((e) => e.includes('cable-inexistent'))).toBe(true);
    }

    // Rejects Object.prototype keys like "toString" / "constructor" / "valueOf"
    const protoScenario = validateImportedProjectJson(
      JSON.stringify({
        schemaVersion: PROJECT_SCHEMA_VERSION,
        scenarioId: 'toString',
        nodes: [],
        links: [],
      }),
      CATALOG_MAP,
      SCENARIOS_BY_ID,
    );
    expect(protoScenario.ok).toBe(false);
    if (!protoScenario.ok) {
      expect(protoScenario.errors.some((e) => e.includes('Escenari desconegut'))).toBe(true);
    }

    const protoModels = validateImportedProjectJson(
      JSON.stringify({
        schemaVersion: PROJECT_SCHEMA_VERSION,
        scenarioId: 'practica-01',
        nodes: [
          { id: 'n1', modelId: 'constructor', position: { x: 0, y: 0 }, settings: {} },
        ],
        links: [
          {
            id: 'l1',
            sourceNodeId: 'n1',
            sourcePortId: 'rf_out',
            targetNodeId: 'n1',
            targetPortId: 'rf_in',
            linkType: 'coax_rg6',
            catalogModelId: 'valueOf',
          },
        ],
      }),
      CATALOG_MAP,
      SCENARIOS_BY_ID,
    );
    expect(protoModels.ok).toBe(false);
    if (!protoModels.ok) {
      expect(protoModels.errors.some((e) => e.includes('constructor'))).toBe(true);
      expect(protoModels.errors.some((e) => e.includes('valueOf'))).toBe(true);
    }

    // Rejects invalid activeFaults entries
    const badFaults = validateImportedProjectJson(
      JSON.stringify({
        schemaVersion: PROJECT_SCHEMA_VERSION,
        scenarioId: 'practica-01',
        nodes: [],
        links: [],
        activeFaults: [{ id: 'f1', type: 'altered_config', extraLossDb: 'not-a-number' }],
      }),
      CATALOG_MAP,
      SCENARIOS_BY_ID,
    );
    expect(badFaults.ok).toBe(false);
    if (!badFaults.ok) {
      expect(badFaults.errors.some((e) => e.includes('extraLossDb'))).toBe(true);
    }
  });
});

describe('useProjectStore reducer: undo/redo, recovery, actionLog, and seed/fingerprint', () => {
  let storage: Storage;
  let deps: StoreDeps;
  let reducer: ReturnType<typeof createProjectReducer>;

  beforeEach(() => {
    storage = createMemoryStorage();
    deps = {
      catalogMap: CATALOG_MAP,
      scenariosById: SCENARIOS_BY_ID,
      defaultScenario: PRACTICA_01,
      storage,
    };
    reducer = createProjectReducer(deps);
  });

  it('starts clean when storage is empty and sets recoveredSession=true when restoring', () => {
    const clean = createInitialStoreState(deps);
    expect(clean.recoveredSession).toBe(false);
    expect(clean.project.nodes).toHaveLength(0);

    // Add equipment -> autosaves
    const afterAdd = reducer(clean, { type: 'ADD_EQUIPMENT', modelId: 'televes-149221' });
    expect(afterAdd.project.nodes).toHaveLength(1);
    expect(storage.getItem(AUTOSAVE_STORAGE_KEY)).toBeTruthy();

    // Reload -> recovers saved project
    const recovered = createInitialStoreState(deps);
    expect(recovered.recoveredSession).toBe(true);
    expect(recovered.project.nodes).toHaveLength(1);
    expect(recovered.project.nodes[0].modelId).toBe('televes-149221');

    const dismissed = reducer(recovered, { type: 'DISMISS_RECOVERY_BANNER' });
    expect(dismissed.recoveredSession).toBe(false);
  });

  it.each([
    ['ikusi-2850', 'rf_in_sat2', 'fagor-cx-75f'],
    ['televes-4005', 'rf_in', 'alcad-rc-110'],
    ['ikusi-v-2t', 'rf_out_1', 'televes-4061'],
  ])('rosca una càrrega d’una altra marca a %s:%s només si està lliure', (modelId, targetPortId, loadId) => {
    let state = reducer(createInitialStoreState(deps), { type: 'ADD_EQUIPMENT', modelId });
    const autoDirectFTarget = { targetNodeId: state.project.nodes[0].id, targetPortId };
    state = reducer(state, { type: 'ADD_EQUIPMENT', modelId: loadId, autoDirectFTarget });
    expect(state.project.links).toMatchObject([{
      sourceNodeId: autoDirectFTarget.targetNodeId,
      sourcePortId: targetPortId,
      targetNodeId: state.project.nodes[1].id,
      targetPortId: 'rf_term',
      linkType: 'direct_f',
    }]);
    const occupied = reducer(state, { type: 'ADD_EQUIPMENT', modelId: 'televes-4061', autoDirectFTarget });
    expect(occupied.project.links).toEqual(state.project.links);
  });

  it('supports undo/redo for add, move, settings, link, and coherent node removal', () => {
    let state = createInitialStoreState(deps);
    state = reducer(state, {
      type: 'ADD_EQUIPMENT',
      modelId: 'televes-149221',
      position: { x: 60, y: 140 },
    });
    state = reducer(state, {
      type: 'ADD_EQUIPMENT',
      modelId: 'televes-509812',
      position: { x: 260, y: 80 },
    });
    expect(state.project.nodes).toHaveLength(2);
    const antId = state.project.nodes[0].id;
    const monoId = state.project.nodes[1].id;

    // Move node
    state = reducer(state, { type: 'NUDGE_NODE', nodeId: monoId, dx: 40, dy: -20 });
    expect(state.project.nodes[1].position).toEqual({ x: 300, y: 60 });

    // Update settings (clamps gain within datasheet range)
    state = reducer(state, {
      type: 'UPDATE_NODE_SETTINGS',
      nodeId: monoId,
      patch: { channel: 28, gainDb: 999 },
    });
    const monoModel = CATALOG_MAP['televes-509812'];
    const maxGain = monoModel.rfSpecs.gainRegulationRangeDb?.[1] ?? 48;
    expect(state.project.nodes[1].settings.channel).toBe(28);
    expect(state.project.nodes[1].settings.gainDb).toBe(maxGain);

    // Commit valid link
    state = reducer(state, {
      type: 'COMMIT_VALID_LINK',
      link: {
        id: 'link-1',
        sourceNodeId: antId,
        sourcePortId: 'rf_out',
        targetNodeId: monoId,
        targetPortId: 'rf_in_a',
        linkType: 'coax_rg6',
        catalogModelId: 'televes-214102',
        lengthMeters: 10,
      },
      summaryCa: 'Connectat coaxial RG-6',
    });
    expect(state.project.links).toHaveLength(1);

    // Remove equipment coherently removes connected links
    state = reducer(state, { type: 'REMOVE_EQUIPMENT', nodeId: monoId });
    expect(state.project.nodes).toHaveLength(1);
    expect(state.project.links).toHaveLength(0);

    // Undo restores both node AND its connected link
    state = reducer(state, { type: 'UNDO' });
    expect(state.project.nodes).toHaveLength(2);
    expect(state.project.links).toHaveLength(1);

    // Undo link creation
    state = reducer(state, { type: 'UNDO' });
    expect(state.project.links).toHaveLength(0);

    // Redo link creation
    state = reducer(state, { type: 'REDO' });
    expect(state.project.links).toHaveLength(1);
  });

  it('records all chronological actionLog events and updates seed & fingerprint live', () => {
    let state = createInitialStoreState(deps);
    const initialFp = state.project.fingerprintSha256;
    const initialSeed = state.project.effectiveSeed;

    state = reducer(state, {
      type: 'UPDATE_STUDENT',
      student: { nameOrId: 'Marc Vila', group: '2n STI' },
    });
    expect(state.project.effectiveSeed).not.toBe(initialSeed);
    expect(state.project.fingerprintSha256).not.toBe(initialFp);

    state = reducer(state, { type: 'ADD_EQUIPMENT', modelId: 'televes-149221' });
    state = reducer(state, { type: 'ADD_EQUIPMENT', modelId: 'televes-509812' });
    state = reducer(state, {
      type: 'UPDATE_NODE_SETTINGS',
      nodeId: state.project.nodes[1].id,
      patch: { channel: 22, gainDb: 40 },
    });
    state = reducer(state, {
      type: 'COMMIT_VALID_LINK',
      link: {
        id: 'l1',
        sourceNodeId: state.project.nodes[0].id,
        sourcePortId: 'rf_out',
        targetNodeId: state.project.nodes[1].id,
        targetPortId: 'rf_in_a',
        linkType: 'coax_rg6',
        catalogModelId: 'televes-214102',
        lengthMeters: 5,
      },
      summaryCa: 'Enllaç creat',
    });
    state = reducer(state, {
      type: 'RECORD_MEASUREMENT',
      pointId: 'p-1',
      pointLabelCa: 'Sortida antena',
    });
    state = reducer(state, { type: 'RUN_VERIFICATION' });
    state = reducer(state, { type: 'REMOVE_LINK', linkId: 'l1' });
    state = reducer(state, { type: 'REMOVE_EQUIPMENT', nodeId: state.project.nodes[1].id });

    const types = state.project.actionLog.map((e) => e.type);
    expect(types).toEqual([
      'equipment_added',
      'equipment_added',
      'setting_changed',
      'link_created',
      'measurement_taken',
      'verification_run',
      'link_removed',
      'equipment_removed',
    ]);
  });

  it('avoids storage writes during SET_NODES_POSITIONS_LIVE and supports slider undo via pastSnapshot', () => {
    let state = createInitialStoreState(deps);
    state = reducer(state, {
      type: 'ADD_EQUIPMENT',
      modelId: 'televes-149221',
      position: { x: 40, y: -330 },
    });
    state = reducer(state, {
      type: 'ADD_EQUIPMENT',
      modelId: 'televes-5239',
      position: { x: 230, y: 60 },
    });
    state = reducer(state, {
      type: 'ADD_EQUIPMENT',
      modelId: 'televes-509812',
      mount: { rackNodeId: 'rack-1', slot: 0 },
    });

    const setItemSpy = vi.spyOn(storage, 'setItem');
    const simBefore = state.simulation;
    state = reducer(state, {
      type: 'SET_NODES_POSITIONS_LIVE',
      updates: [{ id: 'ant-1', position: { x: 100, y: -300 } }],
    });
    expect(setItemSpy).not.toHaveBeenCalled();
    expect(state.simulation).toBe(simBefore);
    expect(state.project.nodes.find((n) => n.id === 'ant-1')?.position).toEqual({ x: 100, y: -300 });

    state = reducer(state, {
      type: 'COMMIT_NODE_MOVE',
      nodeId: 'ant-1',
      fromPosition: { x: 40, y: -330 },
      toPosition: { x: 100, y: -300 },
    });
    expect(setItemSpy).toHaveBeenCalledTimes(1);

    // Undo restores original antenna position
    state = reducer(state, { type: 'UNDO' });
    expect(state.project.nodes.find((n) => n.id === 'ant-1')?.position).toEqual({ x: 40, y: -330 });

    // Slider drag simulation: capture pastSnapshot before live updates, commit once on release
    const sliderSnapshot = state.project;
    const initialGain = sliderSnapshot.nodes.find((n) => n.id === 'mono-1')?.settings.gainDb;
    state = reducer(state, {
      type: 'UPDATE_NODE_SETTINGS',
      nodeId: 'mono-1',
      patch: { gainDb: 38 },
      recordHistory: false,
      logChange: false,
    });
    state = reducer(state, {
      type: 'UPDATE_NODE_SETTINGS',
      nodeId: 'mono-1',
      patch: { gainDb: 35 },
      recordHistory: true,
      logChange: true,
      pastSnapshot: sliderSnapshot,
    });
    expect(state.project.nodes.find((n) => n.id === 'mono-1')?.settings.gainDb).toBe(35);

    state = reducer(state, { type: 'UNDO' });
    expect(state.project.nodes.find((n) => n.id === 'mono-1')?.settings.gainDb).toBe(initialGain);
  });

  it('persists and validates statementCode on JSON export/import and supports undo on statement changes', () => {
    let state = createInitialStoreState(deps);
    expect(state.scenario.statementCode).toBe('P1-4U96-S0-BASE');

    state = reducer(state, {
      type: 'SET_STATEMENT_CODE',
      statementCode: 'P1-5U88-DS1-4K7M',
    });
    expect(state.project.statementCode).toBe('P1-5U88-DS1-4K7M');
    expect(state.scenario.muxes).toHaveLength(5);
    expect(state.scenario.muxes[0].targetHeadendOutputDbuv).toBe(88);
    expect(state.scenario.requiredServices).toEqual({ fm: false, dab: true, satDishes: 1 });

    // JSON round-trip preserves statementCode
    const imported = validateImportedProjectJson(
      JSON.stringify(state.project),
      CATALOG_MAP,
      SCENARIOS_BY_ID,
    );
    expect(imported.ok).toBe(true);
    if (imported.ok) {
      expect(imported.project.statementCode).toBe('P1-5U88-DS1-4K7M');
    }

    // Invalid statementCode in JSON is rejected cleanly
    const badCodeImport = validateImportedProjectJson(
      JSON.stringify({ ...state.project, statementCode: 'INVALID-999' }),
      CATALOG_MAP,
      SCENARIOS_BY_ID,
    );
    expect(badCodeImport.ok).toBe(false);

    // Undo restores previous statement
    state = reducer(state, { type: 'UNDO' });
    expect(state.project.statementCode).toBeUndefined();
    expect(state.scenario.statementCode).toBe('P1-4U96-S0-BASE');
    expect(state.scenario.muxes).toHaveLength(4);
  });
});
