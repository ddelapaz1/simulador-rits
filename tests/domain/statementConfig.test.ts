import { describe, expect, it } from 'vitest';
import { CATALOG_BY_ID } from '../../src/catalog';
import type { ProjectDocument, StatementConfig } from '../../src/contracts';
import {
  buildScenarioFromStatementConfig,
  decodeStatementCode,
  DEFAULT_STATEMENT_CODE,
  DEFAULT_STATEMENT_CONFIG,
  encodeStatementCode,
  evaluateProject,
  generateRandomStatementConfig,
  loadIctProfileForDate,
  resolveScenarioForStatementCode,
  simulateHeadend,
} from '../../src/domain';
import { buildReferenceProjectForScenario, PRACTICA_01_SCENARIO } from '../../src/scenarios';

describe('Configuració variable de l’enunciat, codi compartible i serveis FM/DAB/SAT', () => {
  it('codifica i decodifica codis d’enunciat de manera bijectiva i rebutja codis invàlids', () => {
    expect(DEFAULT_STATEMENT_CODE).toBe('P1-4U96-S0-BASE');
    expect(decodeStatementCode(DEFAULT_STATEMENT_CODE)).toEqual(DEFAULT_STATEMENT_CONFIG);

    const samples: StatementConfig[] = [
      { uhfChannelCount: 4, targetHeadendOutputDbuv: 80, requireFm: true, requireDab: false, satDishes: 0, variantKey: 'BASE' },
      { uhfChannelCount: 5, targetHeadendOutputDbuv: 92, requireFm: false, requireDab: true, satDishes: 1, variantKey: '4K7M' },
      { uhfChannelCount: 6, targetHeadendOutputDbuv: 105, requireFm: true, requireDab: true, satDishes: 2, variantKey: '9X2P' },
    ];

    for (const cfg of samples) {
      const code = encodeStatementCode(cfg);
      expect(decodeStatementCode(code)).toEqual(cfg);
      // Case-insensitive and ignores outer spaces
      expect(decodeStatementCode(`  ${code.toLowerCase()}  `)).toEqual(cfg);
    }

    // Invalid codes must return null
    for (const bad of [
      '',
      'P2-4U96-S0-BASE',
      'P1-3U96-S0-BASE',
      'P1-7U96-S0-BASE',
      'P1-4U79-S0-BASE',
      'P1-4U106-S0-BASE',
      'P1-4U96-S3-BASE',
      'P1-4U96-S0-0O1I',
      'P1-4U96-S0-ABC',
      'RANDOM-GARBAGE',
    ]) {
      expect(decodeStatementCode(bad), `El codi "${bad}" hauria de ser invàlid`).toBeNull();
    }
  });

  it('recupera exactament el mateix enunciat (canals, nivells, pèrdues i serveis) a partir del mateix codi', () => {
    const code = 'P1-6U103-FDS2-7M4K';
    const s1 = resolveScenarioForStatementCode(PRACTICA_01_SCENARIO, code);
    const s2 = resolveScenarioForStatementCode(PRACTICA_01_SCENARIO, code.toLowerCase());

    expect(s1).toEqual(s2);
    expect(s1.statementCode).toBe(code);
    expect(s1.muxes).toHaveLength(6);
    expect(s1.requiredServices).toEqual({ fm: true, dab: true, satDishes: 2 });

    // All 6 channels are strictly ascending within C21..C48 with >= 3 channel spacing
    for (let i = 0; i < s1.muxes.length; i += 1) {
      expect(s1.muxes[i].channel).toBeGreaterThanOrEqual(21);
      expect(s1.muxes[i].channel).toBeLessThanOrEqual(48);
      expect(s1.muxes[i].targetHeadendOutputDbuv).toBe(103);
      if (i > 0) {
        expect(s1.muxes[i].channel - s1.muxes[i - 1].channel).toBeGreaterThanOrEqual(3);
      }
    }

    // Default code preserves PRACTICA_01_SCENARIO muxes and outlet profiles untouched
    const defScenario = resolveScenarioForStatementCode(PRACTICA_01_SCENARIO, DEFAULT_STATEMENT_CODE);
    expect(defScenario.muxes).toEqual(PRACTICA_01_SCENARIO.muxes);
    expect(defScenario.outletLossProfiles).toEqual(PRACTICA_01_SCENARIO.outletLossProfiles);
    expect(defScenario.requiredServices).toBeUndefined();
  });

  it('genera enunciats aleatoris dins dels marges i tots són resolubles i compleixen el 100% de les regles ICT', () => {
    // Deterministic LCG PRNG for reproducible test across 18 varied random statements
    let state = 1337;
    const rng = () => {
      state = (state * 1664525 + 1013904223) >>> 0;
      return state / 0x100000000;
    };

    const configs: StatementConfig[] = [
      // Explicit boundary stress cases
      { uhfChannelCount: 4, targetHeadendOutputDbuv: 80, requireFm: true, requireDab: false, satDishes: 0, variantKey: 'BASE' },
      { uhfChannelCount: 5, targetHeadendOutputDbuv: 92, requireFm: false, requireDab: true, satDishes: 1, variantKey: '5C8R' },
      { uhfChannelCount: 6, targetHeadendOutputDbuv: 105, requireFm: true, requireDab: true, satDishes: 2, variantKey: '9W3N' },
      ...Array.from({ length: 15 }, () => generateRandomStatementConfig(rng)),
    ];

    const ictProfile = loadIctProfileForDate(PRACTICA_01_SCENARIO.statementDate);

    for (const cfg of configs) {
      expect(cfg.uhfChannelCount).toBeGreaterThanOrEqual(4);
      expect(cfg.uhfChannelCount).toBeLessThanOrEqual(6);
      expect(cfg.targetHeadendOutputDbuv).toBeGreaterThanOrEqual(80);
      expect(cfg.targetHeadendOutputDbuv).toBeLessThanOrEqual(105);
      expect([0, 1, 2]).toContain(cfg.satDishes);

      const code = encodeStatementCode(cfg);
      const scenario = buildScenarioFromStatementConfig(PRACTICA_01_SCENARIO, cfg);
      expect(scenario.muxes).toHaveLength(cfg.uhfChannelCount);

      const project = buildReferenceProjectForScenario(scenario, `Alumne-${code}`, '2n STI');
      const simulation = simulateHeadend({ project, scenario, catalogMap: CATALOG_BY_ID });

      expect(simulation.wiringErrors, `Errors cablejat per ${code}`).toHaveLength(0);
      expect(simulation.equipmentDiagnostics, `Diagnòstics equip per ${code}`).toHaveLength(0);

      const verification = evaluateProject({
        project,
        scenario,
        catalogMap: CATALOG_BY_ID,
        simulation,
        profile: ictProfile,
      });

      expect(verification.hasIncompleteMontage, `Incomplet per ${code}`).toBe(false);
      expect(verification.counts.no_compleix, `Regles suspeses per ${code}: ${verification.rules.filter((r) => r.status === 'no_compleix').map((r) => `${r.id}: ${r.causeCa}`).join(' | ')}`).toBe(0);
      expect(verification.counts.no_avaluable, `No avaluables per ${code}`).toBe(0);
      expect(verification.globalApplicablePass, `Global pass per ${code}`).toBe(true);

      if (cfg.requireFm) {
        expect(verification.rules.find((r) => r.id === 'objective_service_fm')?.status).toBe('compleix');
      }
      if (cfg.requireDab) {
        expect(verification.rules.find((r) => r.id === 'objective_service_dab')?.status).toBe('compleix');
      }
      if (cfg.satDishes > 0) {
        expect(verification.rules.find((r) => r.id === 'objective_service_sat')?.status).toBe('compleix');
      }
    }
  });

  it('detecta absència, manca d’amplificació, falta d’alimentació i col·lisió en serveis FM, DAB i 2 parabòliques', () => {
    const scenario = resolveScenarioForStatementCode(PRACTICA_01_SCENARIO, 'P1-4U96-FDS2-BASE');
    const ictProfile = loadIctProfileForDate(scenario.statementDate);
    const baseRef = buildReferenceProjectForScenario(scenario, 'Alumne Serveis', '2n STI');

    const evalDoc = (doc: ProjectDocument) => {
      const sim = simulateHeadend({ project: doc, scenario, catalogMap: CATALOG_BY_ID });
      return evaluateProject({
        project: doc,
        scenario,
        catalogMap: CATALOG_BY_ID,
        simulation: sim,
        profile: ictProfile,
      });
    };

    // Baseline passes all 3 extra service rules
    const ok = evalDoc(baseRef);
    expect(ok.rules.find((r) => r.id === 'objective_service_fm')?.status).toBe('compleix');
    expect(ok.rules.find((r) => r.id === 'objective_service_dab')?.status).toBe('compleix');
    expect(ok.rules.find((r) => r.id === 'objective_service_sat')?.status).toBe('compleix');

    // 1. Removing FM+DAB antenna fails both FM and DAB rules
    const noRadioAnt: ProjectDocument = {
      ...baseRef,
      nodes: baseRef.nodes.filter((n) => n.id !== 'ant-radio'),
      links: baseRef.links.filter((l) => l.sourceNodeId !== 'ant-radio' && l.targetNodeId !== 'ant-radio'),
    };
    const resNoRadio = evalDoc(noRadioAnt);
    expect(resNoRadio.rules.find((r) => r.id === 'objective_service_fm')?.status).toBe('no_compleix');
    expect(resNoRadio.rules.find((r) => r.id === 'objective_service_dab')?.status).toBe('no_compleix');

    // 2. Cutting DC power to mono-radio fails FM and DAB rules
    const unpoweredRadio: ProjectDocument = {
      ...baseRef,
      links: baseRef.links.filter((l) => l.id !== 'p1'),
    };
    const resUnpowered = evalDoc(unpoweredRadio);
    expect(resUnpowered.rules.find((r) => r.id === 'objective_service_fm')?.status).toBe('no_compleix');
    expect(resUnpowered.rules.find((r) => r.id === 'objective_service_dab')?.status).toBe('no_compleix');

    // 3. Removing 2nd satellite dish fails the 2-dish SAT rule
    const onlyOneDish: ProjectDocument = {
      ...baseRef,
      nodes: baseRef.nodes.filter((n) => n.id !== 'ant-sat-2'),
      links: baseRef.links.filter((l) => l.sourceNodeId !== 'ant-sat-2'),
    };
    const resOneDish = evalDoc(onlyOneDish);
    const satRuleOne = resOneDish.rules.find((r) => r.id === 'objective_service_sat');
    expect(satRuleOne?.status).toBe('no_compleix');
    expect(satRuleOne?.causeCa).toContain('2');

    // 4. Using Ikusi ONE SAT (2850) where SAT2 is passive without an external FI amp fails the 2-dish rule
    const ikusiProject: ProjectDocument = {
      ...baseRef,
      nodes: [
        { id: 'ant-uhf', modelId: 'televes-149221', position: { x: 40, y: -330 }, settings: {} },
        { id: 'ant-fm', modelId: 'televes-1201', position: { x: 180, y: -330 }, settings: {} },
        { id: 'ant-dab', modelId: 'televes-1050', position: { x: 320, y: -330 }, settings: {} },
        { id: 'ant-sat-1', modelId: 'televes-7903-7475', position: { x: 460, y: -330 }, settings: {} },
        { id: 'ant-sat-2', modelId: 'televes-7903-7475', position: { x: 600, y: -330 }, settings: {} },
        { id: 'prog-1', modelId: 'ikusi-2850', position: { x: 260, y: 80 }, settings: { targetOutputDbuv: 98 } },
        { id: 'rits-out', modelId: 'rits-dist-out', position: { x: 380, y: 600 }, settings: {} },
      ],
      links: [
        { id: 'l1', sourceNodeId: 'ant-uhf', sourcePortId: 'rf_out', targetNodeId: 'prog-1', targetPortId: 'rf_in_uhf1', linkType: 'coax_rg6', lengthMeters: 5 },
        { id: 'l2', sourceNodeId: 'ant-fm', sourcePortId: 'rf_out', targetNodeId: 'prog-1', targetPortId: 'rf_in_fm', linkType: 'coax_rg6', lengthMeters: 5 },
        { id: 'l3', sourceNodeId: 'ant-dab', sourcePortId: 'rf_out', targetNodeId: 'prog-1', targetPortId: 'rf_in_vhf', linkType: 'coax_rg6', lengthMeters: 5 },
        { id: 'l4', sourceNodeId: 'ant-sat-1', sourcePortId: 'rf_out', targetNodeId: 'prog-1', targetPortId: 'rf_in_sat1', linkType: 'coax_rg6', lengthMeters: 5 },
        { id: 'l5', sourceNodeId: 'ant-sat-2', sourcePortId: 'rf_out', targetNodeId: 'prog-1', targetPortId: 'rf_in_sat2', linkType: 'coax_rg6', lengthMeters: 5 },
        { id: 'l6', sourceNodeId: 'prog-1', sourcePortId: 'rf_out_1', targetNodeId: 'rits-out', targetPortId: 'rf_in', linkType: 'coax_rg6', lengthMeters: 1 },
        { id: 'l7', sourceNodeId: 'prog-1', sourcePortId: 'rf_out_2', targetNodeId: 'rits-out', targetPortId: 'rf_in_2', linkType: 'coax_rg6', lengthMeters: 1 },
      ],
    };
    const resIkusi = evalDoc(ikusiProject);
    expect(resIkusi.rules.find((r) => r.id === 'objective_service_fm')?.status).toBe('compleix');
    expect(resIkusi.rules.find((r) => r.id === 'objective_service_dab')?.status).toBe('compleix');
    const ikusiSat = resIkusi.rules.find((r) => r.id === 'objective_service_sat');
    expect(ikusiSat?.status).toBe('no_compleix');
    expect(ikusiSat?.causeCa).toContain('SAT2');
  });
});
