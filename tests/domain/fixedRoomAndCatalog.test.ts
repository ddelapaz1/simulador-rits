import { describe, expect, it } from 'vitest';
import { CATALOG_BY_ID } from '../../src/catalog';
import { getPhysicalLayout } from '../../src/components/physical/physicalLayout';
import {
  RITS_FIXED_OUTPUT_Y,
  RITS_OUTPUT_WALL_Y,
  RITS_ROOM_FIXED_BOUNDS,
  RITS_ROOM_WALL_PX,
  computeRitsRoomGeometry,
  getFixedRitsRoomGeometry,
} from '../../src/components/physical/ritsRoom';
import {
  CATALOG_VERSION,
  PROJECT_SCHEMA_VERSION,
  type PlacedLink,
  type PlacedNode,
  type PracticeScenario,
  type ProjectDocument,
} from '../../src/contracts';
import {
  evaluateProject,
  loadIctProfileForDate,
  simulateHeadend,
} from '../../src/domain';
import { rackWidthPx, RACK_HEIGHT_PX, syncMountedPositions } from '../../src/domain/rack/rackLayout';
import { getInternalRfPortEdges } from '../../src/domain/rf/linkValidator';
import { PRACTICA_01_SCENARIO, buildPractica01ReferenceProject } from '../../src/scenarios';

function buildScenarioWithOutlets(outlets: number): PracticeScenario {
  return {
    ...PRACTICA_01_SCENARIO,
    totalOutletsServed: outlets,
    allowedFamilies: ['antenna', 'broadband', 'programmable', 'passive', 'distribution_exit'],
  };
}

function makeProject(
  nodes: PlacedNode[],
  links: PlacedLink[],
  scenario: PracticeScenario = PRACTICA_01_SCENARIO,
): ProjectDocument {
  return {
    schemaVersion: PROJECT_SCHEMA_VERSION,
    scenarioId: scenario.id,
    scenarioVersion: scenario.version,
    catalogVersion: CATALOG_VERSION,
    ictProfileId: 'ict-rd346-2025-vigente',
    statementDate: scenario.statementDate,
    student: { nameOrId: 'Test RITS Fix', group: '2n STI' },
    effectiveSeed: 'p01-fixed-room-test',
    nodes: syncMountedPositions(nodes, CATALOG_BY_ID),
    links,
    activeFaults: [],
    observations: '',
    actionLog: [],
    fingerprintSha256: '0'.repeat(64),
    updatedAt: '2026-12-06T12:00:00.000Z',
  };
}

describe('Recinte RITS de mida fixa i nous equips comercials ICT2', () => {
  it('Ikusi 2850: separa les dues FI i distribueix la TDT a totes dues sortides', () => {
    const model = CATALOG_BY_ID['ikusi-2850'];
    const layout = getPhysicalLayout(model);
    expect(Object.keys(layout.ports).sort()).toEqual(model.ports.map((port) => port.id).sort());
    expect(layout.ports.rf_in_sat1.side).toBe('top');
    expect(layout.ports.rf_in_sat2.side).toBe('bottom');
    expect(getInternalRfPortEdges(model).filter(([input]) => input.startsWith('rf_in_sat'))).toEqual([
      ['rf_in_sat1', 'rf_out_1'],
      ['rf_in_sat2', 'rf_out_2'],
    ]);

    const scenario = buildScenarioWithOutlets(24);
    const coax = (sourceNodeId: string, sourcePortId: string, targetNodeId: string, targetPortId: string): PlacedLink => ({
      id: `${targetNodeId}-${targetPortId}`, sourceNodeId, sourcePortId, targetNodeId, targetPortId,
      linkType: 'coax_rg6', catalogModelId: 'televes-214102', lengthMeters: 5,
    });
    const project = makeProject(
      [
        { id: 'uhf', modelId: 'televes-149221', position: { x: 40, y: -330 }, settings: {} },
        { id: 'sat1', modelId: 'televes-7903-7475', position: { x: 240, y: -390 }, settings: {} },
        { id: 'sat2', modelId: 'televes-7903-7475', position: { x: 430, y: -390 }, settings: {} },
        { id: 'one', modelId: model.id, position: { x: 300, y: 120 }, settings: { targetOutputDbuv: 100 } },
        { id: 'out', modelId: 'rits-dist-out', position: { x: 380, y: RITS_FIXED_OUTPUT_Y }, settings: {} },
      ],
      [
        coax('uhf', 'rf_out', 'one', 'rf_in_uhf1'),
        coax('sat1', 'rf_out', 'one', 'rf_in_sat1'),
        coax('sat2', 'rf_out', 'one', 'rf_in_sat2'),
        coax('one', 'rf_out_1', 'out', 'rf_in'),
        coax('one', 'rf_out_2', 'out', 'rf_in_2'),
      ],
      scenario,
    );
    const simulation = simulateHeadend({ project, scenario, catalogMap: CATALOG_BY_ID });
    expect(simulation.wiringErrors).toEqual([]);
    for (const output of ['rf_out_1', 'rf_out_2']) {
      const channels = simulation.measurementPoints[`one:${output}`].channels;
      expect(channels).toHaveLength(scenario.muxes.length);
      for (const channel of channels) expect(channel.levelDbuv).toBeCloseTo(100);
    }

    for (const input of ['rf_in_sat1', 'rf_in_sat2']) {
      const miswired = { ...project, links: [coax('uhf', 'rf_out', 'one', input), ...project.links.slice(3)] };
      const result = simulateHeadend({ project: miswired, scenario, catalogMap: CATALOG_BY_ID });
      expect(result.wiringErrors.some((error) => error.code === 'band_mismatch')).toBe(true);
      expect(result.programmableFilters?.one ?? []).toHaveLength(0);
    }
  });

  it('manté una mida fixa idèntica en llenç buit o poblat i encabeix bastidor de 16 mòduls, 2× Televés 5363 i Televés 740710', () => {
    const fixed = getFixedRitsRoomGeometry();
    const emptyComputed = computeRitsRoomGeometry([], CATALOG_BY_ID, {}, new Set());
    const refProject = buildPractica01ReferenceProject('Alumne Mida Fixa', '2n STI A');
    const popComputed = computeRitsRoomGeometry(
      refProject.nodes,
      CATALOG_BY_ID,
      {},
      new Set(),
    );

    expect(emptyComputed).toEqual(fixed);
    expect(popComputed).toEqual(fixed);

    const interiorLeft = fixed.left + fixed.wall;
    const interiorRight = fixed.right - fixed.wall;
    const interiorTop = fixed.top + fixed.wall;
    const interiorBottom = fixed.bottom - fixed.wall;

    // Bastidor de 16 posicions + 2 amplificadors FI Televés 5363 + mesclador Televés 740710
    const rackWidth = rackWidthPx(CATALOG_BY_ID['televes-5239']);
    const fiLayout = getPhysicalLayout(CATALOG_BY_ID['televes-5363']);
    const mixLayout = getPhysicalLayout(CATALOG_BY_ID['televes-740710']);

    const rackX = 230;
    const rackY = 60;
    expect(rackX).toBeGreaterThanOrEqual(interiorLeft);
    expect(rackX + rackWidth).toBeLessThanOrEqual(interiorRight);
    expect(rackY).toBeGreaterThanOrEqual(interiorTop);
    expect(rackY + RACK_HEIGHT_PX).toBeLessThanOrEqual(interiorBottom);

    // Dos Televés 5363 a la dreta del bastidor (x=1150, y=60 i y=230)
    expect(1150).toBeGreaterThan(rackX + rackWidth);
    expect(1150 + fiLayout.width).toBeLessThanOrEqual(interiorRight);
    expect(230 + fiLayout.height).toBeLessThanOrEqual(interiorBottom);

    // Mesclador Televés 740710 sota el bastidor i sortida RITS travessant la paret inferior
    expect(545 + mixLayout.height).toBeLessThan(RITS_FIXED_OUTPUT_Y);
    const wallCenterY = RITS_FIXED_OUTPUT_Y + RITS_OUTPUT_WALL_Y;
    expect(wallCenterY).toBeGreaterThanOrEqual(RITS_ROOM_FIXED_BOUNDS.bottom - RITS_ROOM_WALL_PX);
    expect(wallCenterY).toBeLessThanOrEqual(RITS_ROOM_FIXED_BOUNDS.bottom);
  });

  it('integra capçalera monocanal + 2× Televés 5363 + 2 parabòliques + mesclador Televés 740710 amb pèrdua MATV exacta de −5,5 dB als dos cables', () => {
    const base = buildPractica01ReferenceProject('Alumne ICT2 Sat', '2n STI A');
    const nodes: PlacedNode[] = [
      ...base.nodes.filter((n) => n.id !== 'split-1'),
      { id: 'sat-1', modelId: 'televes-7903-7475', position: { x: 240, y: -390 }, settings: {} },
      { id: 'sat-2', modelId: 'televes-7903-7475', position: { x: 430, y: -390 }, settings: {} },
      { id: 'fi-1', modelId: 'televes-5363', position: { x: 1150, y: 60 }, settings: { gainDb: 45 } },
      { id: 'fi-2', modelId: 'televes-5363', position: { x: 1150, y: 230 }, settings: { gainDb: 45 } },
      { id: 'mix-1', modelId: 'televes-740710', position: { x: 485, y: 545 }, settings: {} },
    ];

    const links: PlacedLink[] = [
      ...base.links.filter((l) => l.id !== 'l10' && l.id !== 'l11' && l.id !== 'l12'),
      // MATV de capçalera monocanal -> entrada terrestre del mesclador 740710
      {
        id: 'l-terr',
        sourceNodeId: 'mono-4',
        sourcePortId: 'rf_out_b',
        targetNodeId: 'mix-1',
        targetPortId: 'rf_in_terr',
        linkType: 'coax_rg6',
        catalogModelId: 'televes-214102',
        lengthMeters: 1,
      },
      // Parabòlica 1 -> Televés 5363 #1 -> SAT 1 del mesclador
      {
        id: 'l-sat1-in',
        sourceNodeId: 'sat-1',
        sourcePortId: 'rf_out',
        targetNodeId: 'fi-1',
        targetPortId: 'rf_in_sat',
        linkType: 'coax_rg6',
        catalogModelId: 'televes-214102',
        lengthMeters: 5,
      },
      {
        id: 'l-sat1-out',
        sourceNodeId: 'fi-1',
        sourcePortId: 'rf_out',
        targetNodeId: 'mix-1',
        targetPortId: 'rf_in_sat1',
        linkType: 'coax_rg6',
        catalogModelId: 'televes-214102',
        lengthMeters: 1,
      },
      // Parabòlica 2 -> Televés 5363 #2 -> SAT 2 del mesclador
      {
        id: 'l-sat2-in',
        sourceNodeId: 'sat-2',
        sourcePortId: 'rf_out',
        targetNodeId: 'fi-2',
        targetPortId: 'rf_in_sat',
        linkType: 'coax_rg6',
        catalogModelId: 'televes-214102',
        lengthMeters: 5,
      },
      {
        id: 'l-sat2-out',
        sourceNodeId: 'fi-2',
        sourcePortId: 'rf_out',
        targetNodeId: 'mix-1',
        targetPortId: 'rf_in_sat2',
        linkType: 'coax_rg6',
        catalogModelId: 'televes-214102',
        lengthMeters: 1,
      },
      // Dues baixants MATV+SAT1 i MATV+SAT2 cap a la sortida RITS
      {
        id: 'l-out1',
        sourceNodeId: 'mix-1',
        sourcePortId: 'rf_out_1',
        targetNodeId: 'rits-out',
        targetPortId: 'rf_in',
        linkType: 'coax_rg6',
        catalogModelId: 'televes-214102',
        lengthMeters: 1,
      },
      {
        id: 'l-out2',
        sourceNodeId: 'mix-1',
        sourcePortId: 'rf_out_2',
        targetNodeId: 'rits-out',
        targetPortId: 'rf_in_2',
        linkType: 'coax_rg6',
        catalogModelId: 'televes-214102',
        lengthMeters: 1,
      },
    ];

    const project = makeProject(nodes, links);
    const sim = simulateHeadend({ project, scenario: PRACTICA_01_SCENARIO, catalogMap: CATALOG_BY_ID });

    expect(sim.wiringErrors).toHaveLength(0);
    expect(sim.equipmentDiagnostics).toHaveLength(0);

    const out1 = sim.measurementPoints['rits-out:rf_in']!;
    const out2 = sim.measurementPoints['rits-out:rf_in_2']!;
    expect(out1.channels.filter((c) => c.levelDbuv !== null)).toHaveLength(4);
    expect(out2.channels.filter((c) => c.levelDbuv !== null)).toHaveLength(4);
    for (let i = 0; i < 4; i += 1) {
      expect(out1.channels[i].levelDbuv).toBeCloseTo(out2.channels[i].levelDbuv!, 3);
      expect(
        out1.channels[i].trace.some((step) => step.stageNodeId === 'mix-1' && step.deltaDb === -5.5),
      ).toBe(true);
    }

    const evaluation = evaluateProject({
      project,
      scenario: PRACTICA_01_SCENARIO,
      catalogMap: CATALOG_BY_ID,
      simulation: sim,
      profile: loadIctProfileForDate(PRACTICA_01_SCENARIO.statementDate),
    });
    // Televés 5363 NO activa la regla de banda ampla TDT < 30 preses
    expect(evaluation.rules.find((r) => r.id === 'broadband_outlet_limit_general')?.status).toBe(
      'no_aplica',
    );
    expect(evaluation.rules.find((r) => r.id === 'distribution_two_cables_matv_sat')?.status).toBe(
      'compleix',
    );
  });

  it('passa MATV passivament (−1,5 dB) per Televés 5363:rf_in_terr sense amplificar UHF ni emetre falsos càlculs actius', () => {
    const project = makeProject(
      [
        { id: 'ant-1', modelId: 'televes-149221', position: { x: 40, y: -330 }, settings: {} },
        { id: 'fi-1', modelId: 'televes-5363', position: { x: 300, y: 80 }, settings: { gainDb: 48 } },
        { id: 'rep-1', modelId: 'televes-543503', position: { x: 350, y: 540 }, settings: {} },
        { id: 'rits-out', modelId: 'rits-dist-out', position: { x: 380, y: RITS_FIXED_OUTPUT_Y }, settings: {} },
      ],
      [
        {
          id: 'l1',
          sourceNodeId: 'ant-1',
          sourcePortId: 'rf_out',
          targetNodeId: 'fi-1',
          targetPortId: 'rf_in_terr',
          linkType: 'coax_rg6',
          catalogModelId: 'televes-214102',
          lengthMeters: 5,
        },
        {
          id: 'l2',
          sourceNodeId: 'fi-1',
          sourcePortId: 'rf_out',
          targetNodeId: 'rep-1',
          targetPortId: 'rf_in',
          linkType: 'coax_rg6',
          catalogModelId: 'televes-214102',
          lengthMeters: 1,
        },
        {
          id: 'l3',
          sourceNodeId: 'rep-1',
          sourcePortId: 'rf_out_1',
          targetNodeId: 'rits-out',
          targetPortId: 'rf_in',
          linkType: 'coax_rg6',
          catalogModelId: 'televes-214102',
          lengthMeters: 1,
        },
        {
          id: 'l4',
          sourceNodeId: 'rep-1',
          sourcePortId: 'rf_out_2',
          targetNodeId: 'rits-out',
          targetPortId: 'rf_in_2',
          linkType: 'coax_rg6',
          catalogModelId: 'televes-214102',
          lengthMeters: 1,
        },
      ],
    );

    const sim = simulateHeadend({ project, scenario: PRACTICA_01_SCENARIO, catalogMap: CATALOG_BY_ID });
    const out = sim.measurementPoints['fi-1:rf_out']!;
    expect(
      out.channels[0].trace.some((s) => s.stageNodeId === 'fi-1' && s.deltaDb === -1.5),
    ).toBe(true);
    expect(out.channels[0].trace.some((s) => s.deltaDb > 10 && s.stageNodeId === 'fi-1')).toBe(false);
    // Sense amplificador TDT actiu al muntatge, marca hasIncompleteMontage = true
    const verification = evaluateProject({
      project,
      scenario: PRACTICA_01_SCENARIO,
      catalogMap: CATALOG_BY_ID,
      simulation: sim,
      profile: loadIctProfileForDate(PRACTICA_01_SCENARIO.statementDate),
    });
    expect(verification.hasIncompleteMontage).toBe(true);
  });

  it('avaluació ICT2 de banda ampla (< 30 preses vs >= 30 preses) i equalització CAG en centrals programables', () => {
    // 1) Banda ampla 2 sortides Alcad CA-360 amb 24 preses (< 30) -> broadband_outlet_limit_general compleix
    const scenario24 = buildScenarioWithOutlets(24);
    const ca360Project = makeProject(
      [
        { id: 'ant-1', modelId: 'televes-149221', position: { x: 40, y: -330 }, settings: {} },
        { id: 'ba-1', modelId: 'alcad-ca-360', position: { x: 300, y: 120 }, settings: { gainDb: 36 } },
        { id: 'rits-out', modelId: 'rits-dist-out', position: { x: 380, y: RITS_FIXED_OUTPUT_Y }, settings: {} },
      ],
      [
        {
          id: 'l1',
          sourceNodeId: 'ant-1',
          sourcePortId: 'rf_out',
          targetNodeId: 'ba-1',
          targetPortId: 'rf_in_uhf1',
          linkType: 'coax_rg6',
          catalogModelId: 'televes-214102',
          lengthMeters: 5,
        },
        {
          id: 'l2',
          sourceNodeId: 'ba-1',
          sourcePortId: 'rf_out_1',
          targetNodeId: 'rits-out',
          targetPortId: 'rf_in',
          linkType: 'coax_rg6',
          catalogModelId: 'televes-214102',
          lengthMeters: 1,
        },
        {
          id: 'l3',
          sourceNodeId: 'ba-1',
          sourcePortId: 'rf_out_2',
          targetNodeId: 'rits-out',
          targetPortId: 'rf_in_2',
          linkType: 'coax_rg6',
          catalogModelId: 'televes-214102',
          lengthMeters: 1,
        },
      ],
      scenario24,
    );

    const simCa360 = simulateHeadend({ project: ca360Project, scenario: scenario24, catalogMap: CATALOG_BY_ID });
    expect(simCa360.wiringErrors).toHaveLength(0);
    const eval24 = evaluateProject({
      project: ca360Project,
      scenario: scenario24,
      catalogMap: CATALOG_BY_ID,
      simulation: simCa360,
      profile: loadIctProfileForDate(scenario24.statementDate),
    });
    expect(eval24.rules.find((r) => r.id === 'broadband_outlet_limit_general')?.status).toBe(
      'compleix',
    );

    // 2) Amb 40 preses (>= 30), banda ampla sense garantia documental marca broadband_doc_guarantee_30_plus = no_avaluable
    const scenario40 = buildScenarioWithOutlets(40);
    const sim40 = simulateHeadend({ project: ca360Project, scenario: scenario40, catalogMap: CATALOG_BY_ID });
    const eval40 = evaluateProject({
      project: ca360Project,
      scenario: scenario40,
      catalogMap: CATALOG_BY_ID,
      simulation: sim40,
      profile: loadIctProfileForDate(scenario40.statementDate),
    });
    expect(eval40.rules.find((r) => r.id === 'broadband_doc_guarantee_30_plus')?.status).toBe(
      'no_avaluable',
    );

    // 3) Central programable Televés 532101 amb CAG a 96 dBµV i 40 preses -> iguala canals i compleix garantia <3 dB
    const avantProject = makeProject(
      [
        { id: 'ant-1', modelId: 'televes-149221', position: { x: 40, y: -330 }, settings: {} },
        { id: 'prog-1', modelId: 'televes-532201', position: { x: 300, y: 120 }, settings: { targetOutputDbuv: 96.5 } },
        { id: 'rep-1', modelId: 'televes-543503', position: { x: 380, y: 540 }, settings: {} },
        { id: 'rits-out', modelId: 'rits-dist-out', position: { x: 380, y: RITS_FIXED_OUTPUT_Y }, settings: {} },
      ],
      [
        {
          id: 'l1',
          sourceNodeId: 'ant-1',
          sourcePortId: 'rf_out',
          targetNodeId: 'prog-1',
          targetPortId: 'rf_in_uhf1',
          linkType: 'coax_rg6',
          catalogModelId: 'televes-214102',
          lengthMeters: 5,
        },
        {
          id: 'l2',
          sourceNodeId: 'prog-1',
          sourcePortId: 'rf_out',
          targetNodeId: 'rep-1',
          targetPortId: 'rf_in',
          linkType: 'coax_rg6',
          catalogModelId: 'televes-214102',
          lengthMeters: 1,
        },
        {
          id: 'l3',
          sourceNodeId: 'rep-1',
          sourcePortId: 'rf_out_1',
          targetNodeId: 'rits-out',
          targetPortId: 'rf_in',
          linkType: 'coax_rg6',
          catalogModelId: 'televes-214102',
          lengthMeters: 1,
        },
        {
          id: 'l4',
          sourceNodeId: 'rep-1',
          sourcePortId: 'rf_out_2',
          targetNodeId: 'rits-out',
          targetPortId: 'rf_in_2',
          linkType: 'coax_rg6',
          catalogModelId: 'televes-214102',
          lengthMeters: 1,
        },
      ],
      scenario40,
    );

    const simAvant = simulateHeadend({ project: avantProject, scenario: scenario40, catalogMap: CATALOG_BY_ID });
    const progOut = simAvant.measurementPoints['prog-1:rf_out']!;
    expect(progOut.channels).toHaveLength(4);
    for (const ch of progOut.channels) {
      expect(ch.levelDbuv).toBeCloseTo(96.5, 2);
    }

    // Filtres digitals creats automàticament per CAG i guany per filtre
    const progFilters = simAvant.programmableFilters?.['prog-1'] ?? [];
    expect(progFilters).toHaveLength(4);
    expect(progFilters.map((f) => f.filterIndex)).toEqual([1, 2, 3, 4]);
    expect(progFilters.map((f) => f.channel)).toEqual([22, 28, 35, 44]);
    for (const f of progFilters) {
      expect(f.inputPortId).toBe('rf_in_uhf1');
      expect(f.targetOutputDbuv).toBe(96.5);
      expect(f.outputLevelDbuv).toBeCloseTo(96.5, 2);
      expect(f.inputLevelDbuv + f.gainDb).toBeCloseTo(f.outputLevelDbuv, 4);
      expect(f.clamped).toBe('none');
    }

    // En mode manual (sense targetOutputDbuv), no hi ha filtres CAG automàtics
    const manualAvantProject = makeProject(
      avantProject.nodes.map((n) =>
        n.id === 'prog-1' ? { ...n, settings: { gainDb: 50 } } : n,
      ),
      avantProject.links,
      scenario40,
    );
    const simManual = simulateHeadend({
      project: manualAvantProject,
      scenario: scenario40,
      catalogMap: CATALOG_BY_ID,
    });
    expect(simManual.programmableFilters?.['prog-1'] ?? []).toHaveLength(0);

    // Si la senyal d'entrada és massa baixa per assolir la consigna, el filtre queda limitat a max_gain
    const longCableProject = makeProject(
      avantProject.nodes.map((n) =>
        n.id === 'prog-1' ? { ...n, settings: { targetOutputDbuv: 115 } } : n,
      ),
      avantProject.links.map((l) =>
        l.id === 'l1' ? { ...l, lengthMeters: 250 } : l,
      ),
      scenario40,
    );
    const simClamped = simulateHeadend({
      project: longCableProject,
      scenario: scenario40,
      catalogMap: CATALOG_BY_ID,
    });
    const clampedFilters = simClamped.programmableFilters?.['prog-1'] ?? [];
    expect(clampedFilters).toHaveLength(4);
    expect(clampedFilters.some((f) => f.clamped === 'max_gain' && f.gainDb === 75)).toBe(true);

    const evalAvant40 = evaluateProject({
      project: avantProject,
      scenario: scenario40,
      catalogMap: CATALOG_BY_ID,
      simulation: simAvant,
      profile: loadIctProfileForDate(scenario40.statementDate),
    });
    expect(evalAvant40.rules.find((r) => r.id === 'broadband_tilt_exception_30_plus')?.status).toBe(
      'compleix',
    );
    expect(evalAvant40.rules.find((r) => r.id === 'broadband_doc_guarantee_30_plus')?.status).toBe(
      'compleix',
    );
  });
});
