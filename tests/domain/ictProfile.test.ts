import { describe, expect, it } from 'vitest';
import type {
  CatalogEquipmentModel,
  PracticeScenario,
  ProjectDocument,
} from '../../src/contracts';
import {
  evaluateProject,
  loadIctProfileForDate,
  simulateHeadend,
} from '../../src/domain';

function makeIctCatalog(): Record<string, CatalogEquipmentModel> {
  const coax: CatalogEquipmentModel = {
    id: 'coax-0',
    family: 'passive',
    subtype: 'coax_rg6',
    manufacturer: 'Test',
    reference: 'COAX-0',
    nameCa: 'Cable coaxial curt',
    nameEs: 'Cable coaxial corto',
    descriptionCa: 'Tram sense pèrdues apreciables per proves de frontera.',
    isDidactic: true,
    activeInPhase1: true,
    ports: [],
    rfSpecs: {
      freqRangeMhz: [470, 694],
      coaxAttenuationDbPer100m: [
        { freqMhz: 470, dbPer100m: 0 },
        { freqMhz: 694, dbPer100m: 0 },
      ],
    },
    provenance: [],
    unknownFields: [],
  };

  const ant: CatalogEquipmentModel = {
    id: 'ant-17',
    family: 'antenna_uhf',
    manufacturer: 'Test',
    reference: 'ANT-17',
    nameCa: 'Antena UHF',
    nameEs: 'Antena UHF',
    descriptionCa: 'Antena UHF.',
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
    rfSpecs: { freqRangeMhz: [470, 694], gainDbi: 17 },
    provenance: [],
    unknownFields: [],
  };

  const bbNoDoc: CatalogEquipmentModel = {
    id: 'bb-nodoc',
    family: 'broadband_uhf',
    manufacturer: 'Test',
    reference: 'BB-NODOC',
    nameCa: 'Banda ampla sense garantia >=30 preses',
    nameEs: 'Banda ancha sin garantía >=30 tomas',
    descriptionCa: 'Sense declaració documental per a >= 30 preses.',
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
        acceptedLinkTypes: ['coax_rg6'],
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
        acceptedLinkTypes: ['coax_rg6'],
        impedanceOhm: 75,
        maxConnections: 1,
      },
    ],
    rfSpecs: {
      freqRangeMhz: [470, 694],
      nominalGainDb: 35,
      maxInputDbuv: 95,
      maxOutputDbuv: 120,
      multichannelBackoffFormula: 'datasheet_table',
    },
    powerSpecs: { requiresExternalPsu: false },
    provenance: [],
    unknownFields: [],
  };

  const bbWithDoc: CatalogEquipmentModel = {
    ...bbNoDoc,
    id: 'bb-doc',
    reference: 'BB-DOC-30PLUS',
    nameCa: 'Banda ampla amb garantia <3 dB >=30 preses',
    rfSpecs: {
      ...bbNoDoc.rfSpecs,
      guaranteesUnder3DbOver30Outlets: true,
    },
  };

  const bbLowMaxOut: CatalogEquipmentModel = {
    ...bbNoDoc,
    id: 'bb-max112',
    reference: 'BB-112',
    nameCa: 'Amplificador amb sortida màxima 112.0 dBµV',
    rfSpecs: {
      ...bbNoDoc.rfSpecs,
      maxOutputDbuv: 112.0,
    },
  };

  const ritsOut: CatalogEquipmentModel = {
    id: 'rits-out',
    family: 'distribution_exit',
    subtype: 'rits_output',
    manufacturer: 'Test',
    reference: 'RITS-OUT',
    nameCa: 'Sortida RITS',
    nameEs: 'Salida RITS',
    descriptionCa: 'Sortida troncal.',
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
        acceptedLinkTypes: ['coax_rg6'],
        impedanceOhm: 75,
        maxConnections: 1,
      },
    ],
    rfSpecs: { freqRangeMhz: [47, 2150] },
    provenance: [],
    unknownFields: [],
  };

  return {
    'coax-0': coax,
    'ant-17': ant,
    'bb-nodoc': bbNoDoc,
    'bb-doc': bbWithDoc,
    'bb-max112': bbLowMaxOut,
    'rits-out': ritsOut,
  };
}

function runScenarioEval(opts: {
  outlets: number;
  ampModelId: string;
  muxLevels: number[];
  gainDb: number;
  targetHeadend?: number;
  toleranceDb?: number;
  outletLosses?: PracticeScenario['outletLossProfiles'];
  statementDate?: string;
}) {
  const catalogMap = makeIctCatalog();
  const scenario: PracticeScenario = {
    id: 'ict-test',
    version: '1.0.0',
    phase: 1,
    titleCa: 'Test ICT',
    titleEs: 'Test ICT',
    statementCa: 'Test normatiu.',
    statementEs: 'Test normativo.',
    statementDate: opts.statementDate ?? '2026-12-04',
    baseSeed: 'ict-fixed',
    referenceAntennaGainDbi: 17,
    totalOutletsServed: opts.outlets,
    muxes: opts.muxLevels.map((lvl, idx) => ({
      muxId: `m-${idx}`,
      label: `MUX ${idx + 1}`,
      channel: 22 + idx * 6,
      nature: 'COFDM-TV',
      baseLevelDbuv: lvl,
      targetHeadendOutputDbuv: opts.targetHeadend ?? lvl + opts.gainDb,
      toleranceDb: opts.toleranceDb ?? 5,
      mandatory: true,
    })),
    outletLossProfiles: opts.outletLosses,
    allowedFamilies: ['antenna_uhf', 'broadband_uhf', 'distribution_exit'],
    curriculumCriteriaIds: ['2.2'],
    objectivesCa: [],
  };

  const project: ProjectDocument = {
    schemaVersion: '1.0.0',
    scenarioId: scenario.id,
    scenarioVersion: scenario.version,
    catalogVersion: '1.0.0',
    ictProfileId: 'ict-rd346-2025-vigente',
    statementDate: opts.statementDate ?? '2026-12-04',
    student: { nameOrId: '', group: '2n STI' },
    effectiveSeed: 'ict-fixed',
    nodes: [
      { id: 'ant-1', modelId: 'ant-17', position: { x: 0, y: 0 }, settings: {} },
      { id: 'amp-1', modelId: opts.ampModelId, position: { x: 100, y: 0 }, settings: { gainDb: opts.gainDb } },
      { id: 'rits-1', modelId: 'rits-out', position: { x: 200, y: 0 }, settings: {} },
    ],
    links: [
      { id: 'l1', sourceNodeId: 'ant-1', sourcePortId: 'rf_out', targetNodeId: 'amp-1', targetPortId: 'rf_in', linkType: 'coax_rg6', catalogModelId: 'coax-0', lengthMeters: 0 },
      { id: 'l2', sourceNodeId: 'amp-1', sourcePortId: 'rf_out', targetNodeId: 'rits-1', targetPortId: 'rf_in', linkType: 'coax_rg6', catalogModelId: 'coax-0', lengthMeters: 0 },
    ],
    observations: '',
    actionLog: [],
    fingerprintSha256: '0'.repeat(64),
    updatedAt: '2026-12-04T19:00:00.000Z',
  };

  const simulation = simulateHeadend({ project, scenario, catalogMap });
  return evaluateProject({ project, scenario, simulation, catalogMap });
}

describe('ICT Regulatory Profile Loader and Evaluator', () => {
  it('selects ict-rd346-2025-vigente on 2026-12-04 and ict-rd346-2027-rd958 from 2027-02-06', () => {
    const p2026 = loadIctProfileForDate('2026-12-04');
    expect(p2026.id).toBe('ict-rd346-2025-vigente');
    expect(p2026.validFrom).toBe('2025-03-27');
    expect(p2026.validTo).toBe('2027-02-05');
    expect(p2026.rules.find((r) => r.id === 'outlet_level_cofdm_tv')?.source).toContain('RD 250/2025');

    const p2027Edge = loadIctProfileForDate('2027-02-05');
    expect(p2027Edge.id).toBe('ict-rd346-2025-vigente');

    const p2027 = loadIctProfileForDate('2027-02-06');
    expect(p2027.id).toBe('ict-rd346-2027-rd958');
    expect(p2027.validFrom).toBe('2027-02-06');
    expect(p2027.validTo).toBeNull();
    expect(p2027.rules.find((r) => r.id === 'outlet_level_cofdm_tv')?.source).toContain('RD 958/2026');
    expect(p2027.unevaluatedInPhase1.some((u) => u.parameterCa.includes('DAB+'))).toBe(true);
  });

  it('evaluates 29 vs 30 outlets for broadband amplifiers (general < 30 vs >= 30 exception + doc guarantee)', () => {
    // 29 preses: compleix regla general, excepció no aplica
    const res29 = runScenarioEval({
      outlets: 29,
      ampModelId: 'bb-nodoc',
      muxLevels: [60, 62.9],
      gainDb: 30,
    });
    expect(res29.rules.find((r) => r.id === 'broadband_outlet_limit_general')?.status).toBe('compleix');
    expect(res29.rules.find((r) => r.id === 'broadband_tilt_exception_30_plus')?.status).toBe('no_aplica');
    expect(res29.rules.find((r) => r.id === 'broadband_doc_guarantee_30_plus')?.status).toBe('no_aplica');

    // 30 preses sense garantia documental: tilt < 3 compleix, garantia documental no_avaluable
    const res30NoDoc = runScenarioEval({
      outlets: 30,
      ampModelId: 'bb-nodoc',
      muxLevels: [60, 62.9],
      gainDb: 30,
    });
    expect(res30NoDoc.rules.find((r) => r.id === 'broadband_outlet_limit_general')?.status).toBe('no_aplica');
    expect(res30NoDoc.rules.find((r) => r.id === 'broadband_tilt_exception_30_plus')?.status).toBe('compleix');
    expect(res30NoDoc.rules.find((r) => r.id === 'broadband_doc_guarantee_30_plus')?.status).toBe('no_avaluable');

    // 30 preses amb garantia documental i desnivell 2.9 dB: ambdues compleixen
    const res30Doc = runScenarioEval({
      outlets: 30,
      ampModelId: 'bb-doc',
      muxLevels: [60, 62.9],
      gainDb: 30,
    });
    expect(res30Doc.rules.find((r) => r.id === 'broadband_tilt_exception_30_plus')?.status).toBe('compleix');
    expect(res30Doc.rules.find((r) => r.id === 'broadband_doc_guarantee_30_plus')?.status).toBe('compleix');
  });

  it('distinguishes general tilt <= 3.0 dB vs broadband >= 30 outlets strict < 3.0 dB for 2.9, 3.0, and 3.1 dB', () => {
    const r29 = runScenarioEval({ outlets: 30, ampModelId: 'bb-doc', muxLevels: [60, 62.9], gainDb: 30 });
    expect(r29.rules.find((r) => r.id === 'headend_tilt_general')?.status).toBe('compleix');
    expect(r29.rules.find((r) => r.id === 'broadband_tilt_exception_30_plus')?.status).toBe('compleix');

    // 3.0 dB: compleix regla general (<= 3.0), però NO compleix excepció >= 30 preses (< 3.0 estricte)
    const r30 = runScenarioEval({ outlets: 30, ampModelId: 'bb-doc', muxLevels: [60, 63.0], gainDb: 30 });
    expect(r30.rules.find((r) => r.id === 'headend_tilt_general')?.status).toBe('compleix');
    expect(r30.rules.find((r) => r.id === 'broadband_tilt_exception_30_plus')?.status).toBe('no_compleix');
    expect(r30.globalApplicablePass).toBe(false);

    // 3.1 dB: no compleix cap de les dues
    const r31 = runScenarioEval({ outlets: 30, ampModelId: 'bb-doc', muxLevels: [60, 63.1], gainDb: 30 });
    expect(r31.rules.find((r) => r.id === 'headend_tilt_general')?.status).toBe('no_compleix');
    expect(r31.rules.find((r) => r.id === 'broadband_tilt_exception_30_plus')?.status).toBe('no_compleix');
  });

  it('checks headend max digital output: 113.0 dBµV passes and 113.1 dBµV fails', () => {
    const pass113 = runScenarioEval({ outlets: 24, ampModelId: 'bb-doc', muxLevels: [83.0], gainDb: 30.0 });
    expect(pass113.rules.find((r) => r.id === 'headend_max_level_digital')?.status).toBe('compleix');

    const fail1131 = runScenarioEval({ outlets: 24, ampModelId: 'bb-doc', muxLevels: [83.1], gainDb: 30.0 });
    expect(fail1131.rules.find((r) => r.id === 'headend_max_level_digital')?.status).toBe('no_compleix');
    expect(fail1131.globalApplicablePass).toBe(false);
  });

  it('marks outlet_level_cofdm_tv as no_avaluable when scenario lacks outletLossProfiles and checks [47.0, 70.0] when present', () => {
    const noOutlets = runScenarioEval({ outlets: 24, ampModelId: 'bb-doc', muxLevels: [60], gainDb: 35 });
    expect(noOutlets.rules.find((r) => r.id === 'outlet_level_cofdm_tv')?.status).toBe('no_avaluable');
    expect(noOutlets.globalApplicablePass).toBe(true);

    // 95.0 - 48.0 = 47.0 dBµV (compleix)
    const okOutlet = runScenarioEval({
      outlets: 24,
      ampModelId: 'bb-doc',
      muxLevels: [60],
      gainDb: 35,
      outletLosses: [{ outletId: 'o1', labelCa: 'Presa 1', lossAt470MhzDb: 48, lossAt694MhzDb: 48 }],
    });
    expect(okOutlet.rules.find((r) => r.id === 'outlet_level_cofdm_tv')?.status).toBe('compleix');

    // 95.0 - 48.1 = 46.9 dBµV (no_compleix)
    const lowOutlet = runScenarioEval({
      outlets: 24,
      ampModelId: 'bb-doc',
      muxLevels: [60],
      gainDb: 35,
      outletLosses: [{ outletId: 'o1', labelCa: 'Presa 1', lossAt470MhzDb: 48.1, lossAt694MhzDb: 48.1 }],
    });
    expect(lowOutlet.rules.find((r) => r.id === 'outlet_level_cofdm_tv')?.status).toBe('no_compleix');
  });

  it('fails equipment_operation when datasheet max output (112.0 dBµV) is lower than ICT limit (113.0 dBµV) at 112.5 dBµV', () => {
    // 82.5 + 30.0 = 112.5 dBµV:
    //   - Normativa ICT (<= 113.0 dBµV): compleix
    //   - Operació d'equip (<= 112.0 dBµV): no_compleix
    //   - Resultat global: false
    const res = runScenarioEval({
      outlets: 24,
      ampModelId: 'bb-max112',
      muxLevels: [82.5],
      gainDb: 30.0,
    });

    expect(res.rules.find((r) => r.id === 'headend_max_level_digital')?.status).toBe('compleix');
    const equipOutRule = res.rules.find((r) => r.id === 'equip_max_output_amp-1');
    expect(equipOutRule?.layer).toBe('equipment_operation');
    expect(equipOutRule?.status).toBe('no_compleix');
    expect(equipOutRule?.roundedValue).toBe(112.5);
    expect(res.globalApplicablePass).toBe(false);
  });

  it('evaluates headend_tilt_ecualization (<= 3.0 dB tolerance over planned equalization curve)', () => {
    const catalogMap = makeIctCatalog();
    const scenario: PracticeScenario = {
      id: 'eq-test',
      version: '1.0.0',
      phase: 1,
      titleCa: 'Equalització',
      titleEs: 'Ecualización',
      statementCa: 'Prova equalització.',
      statementEs: 'Prueba ecualización.',
      statementDate: '2026-12-04',
      baseSeed: 'eq-fixed',
      referenceAntennaGainDbi: 17,
      totalOutletsServed: 24,
      plannedEqualizationTiltDb: 6.0,
      muxes: [
        { muxId: 'low', label: 'C21', channel: 21, nature: 'COFDM-TV', baseLevelDbuv: 55.0, targetHeadendOutputDbuv: 85.1, toleranceDb: 2, mandatory: true },
        { muxId: 'high', label: 'C48', channel: 48, nature: 'COFDM-TV', baseLevelDbuv: 60.9, targetHeadendOutputDbuv: 91.0, toleranceDb: 2, mandatory: true },
      ],
      allowedFamilies: ['antenna_uhf', 'broadband_uhf', 'distribution_exit'],
      curriculumCriteriaIds: ['2.2'],
      objectivesCa: [],
    };
    const project: ProjectDocument = {
      schemaVersion: '1.0.0',
      scenarioId: scenario.id,
      scenarioVersion: '1.0.0',
      catalogVersion: '1.0.0',
      ictProfileId: 'ict-rd346-2025-vigente',
      statementDate: '2026-12-04',
      student: { nameOrId: '', group: '2n STI' },
      effectiveSeed: 'eq-fixed',
      nodes: [
        { id: 'ant-1', modelId: 'ant-17', position: { x: 0, y: 0 }, settings: {} },
        { id: 'amp-1', modelId: 'bb-doc', position: { x: 100, y: 0 }, settings: { gainDb: 30 } },
        { id: 'rits-1', modelId: 'rits-out', position: { x: 200, y: 0 }, settings: {} },
      ],
      links: [
        { id: 'l1', sourceNodeId: 'ant-1', sourcePortId: 'rf_out', targetNodeId: 'amp-1', targetPortId: 'rf_in', linkType: 'coax_rg6', catalogModelId: 'coax-0', lengthMeters: 0 },
        { id: 'l2', sourceNodeId: 'amp-1', sourcePortId: 'rf_out', targetNodeId: 'rits-1', targetPortId: 'rf_in', linkType: 'coax_rg6', catalogModelId: 'coax-0', lengthMeters: 0 },
      ],
      observations: '',
      actionLog: [],
      fingerprintSha256: '0'.repeat(64),
      updatedAt: '2026-12-04T19:00:00.000Z',
    };

    const simulation = simulateHeadend({ project, scenario, catalogMap });
    const verification = evaluateProject({ project, scenario, simulation, catalogMap });
    expect(verification.rules.find((r) => r.id === 'headend_tilt_general')?.status).toBe('no_aplica');
    expect(verification.rules.find((r) => r.id === 'headend_tilt_ecualization')?.status).toBe('compleix');
  });
});
