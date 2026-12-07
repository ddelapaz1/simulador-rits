import { describe, expect, it } from 'vitest';
import { CATALOG_BY_ID } from '../../src/catalog';
import type { PracticeScenario, ProjectDocument } from '../../src/contracts';
import {
  canonicalJsonStringify,
  computeEvaluatedProjectFingerprint,
  computeProjectFingerprint,
  deriveEffectiveSeed,
  evaluateProject,
  loadIctProfileForDate,
  resolveScenarioMuxes,
  simulateHeadend,
  verifyEvaluatedProjectFingerprint,
  verifyProjectFingerprint,
} from '../../src/domain';
import { PRACTICA_01_SCENARIO } from '../../src/scenarios/practica01';
import { buildPractica01ReferenceProject } from '../../src/scenarios/practica01Builders';

function sampleProject(): ProjectDocument {
  return {
    schemaVersion: '1.0.0',
    scenarioId: 'practica-01',
    scenarioVersion: '1.0.0',
    catalogVersion: '1.0.0',
    ictProfileId: 'ict-rd346-2025-vigente',
    statementDate: '2026-12-04',
    student: { nameOrId: 'Marta Puig', group: '2n STI' },
    effectiveSeed: 'p01-ref-a1b2c3d4',
    nodes: [
      { id: 'ant-1', modelId: 'televes-149221', position: { x: 60, y: 140 }, settings: {} },
      { id: 'mono-1', modelId: 'televes-509812', position: { x: 260, y: 80 }, settings: { channel: 22, gainDb: 41.5 } },
    ],
    links: [
      { id: 'l1', sourceNodeId: 'ant-1', sourcePortId: 'rf_out', targetNodeId: 'mono-1', targetPortId: 'rf_in_a', linkType: 'coax_rg6', lengthMeters: 10 },
    ],
    observations: 'Muntatge inicial verificat.',
    actionLog: [
      { id: 'a1', timestamp: '2026-12-04T19:00:00.000Z', type: 'equipment_added', summaryCa: 'Afegit monocanal' },
    ],
    fingerprintSha256: '',
    updatedAt: '2026-12-04T19:10:00.000Z',
  };
}

describe('Canonical JSON, SHA-256 Fingerprint & Student Seed', () => {
  it('canonicalJsonStringify sorts object keys recursively while keeping array order', () => {
    const objA = {
      z: 1,
      a: { d: 4, b: [3, 2, 1], c: 'hola' },
    };
    const objB = {
      a: { c: 'hola', b: [3, 2, 1], d: 4 },
      z: 1,
    };
    expect(canonicalJsonStringify(objA)).toBe(canonicalJsonStringify(objB));
    expect(canonicalJsonStringify(objA)).toBe('{"a":{"b":[3,2,1],"c":"hola","d":4},"z":1}');
  });

  it('computeProjectFingerprint is stable across property order and detects tampering', () => {
    const doc1 = sampleProject();
    const doc2: ProjectDocument = {
      updatedAt: doc1.updatedAt,
      fingerprintSha256: 'ignored-old-hash',
      actionLog: [...doc1.actionLog],
      observations: doc1.observations,
      links: [...doc1.links],
      nodes: [
        { settings: { gainDb: 41.5, channel: 22 }, position: { y: 140, x: 60 }, modelId: 'televes-149221', id: 'ant-1' },
      ].length
        ? [
            { settings: {}, position: { y: 140, x: 60 }, modelId: 'televes-149221', id: 'ant-1' },
            { settings: { gainDb: 41.5, channel: 22 }, position: { y: 80, x: 260 }, modelId: 'televes-509812', id: 'mono-1' },
          ]
        : [],
      effectiveSeed: doc1.effectiveSeed,
      student: { group: '2n STI', nameOrId: 'Marta Puig' },
      statementDate: doc1.statementDate,
      ictProfileId: doc1.ictProfileId,
      catalogVersion: doc1.catalogVersion,
      scenarioVersion: doc1.scenarioVersion,
      scenarioId: doc1.scenarioId,
      schemaVersion: doc1.schemaVersion,
    };

    const hash1 = computeProjectFingerprint(doc1);
    const hash2 = computeProjectFingerprint(doc2);
    expect(hash1).toMatch(/^[0-9a-f]{64}$/);
    expect(hash1).toBe(hash2);

    doc1.fingerprintSha256 = hash1;
    expect(verifyProjectFingerprint(doc1)).toBe(true);

    const tamperedGain: ProjectDocument = {
      ...doc1,
      nodes: [
        doc1.nodes[0],
        { ...doc1.nodes[1], settings: { ...doc1.nodes[1].settings, gainDb: 41.6 } },
      ],
    };
    expect(verifyProjectFingerprint(tamperedGain)).toBe(false);

    const tamperedStudent: ProjectDocument = {
      ...doc1,
      student: { ...doc1.student, nameOrId: 'Alumne Alterat' },
    };
    expect(verifyProjectFingerprint(tamperedStudent)).toBe(false);

    const bundleHash = computeProjectFingerprint({ project: doc1, extraScore: 100 });
    expect(bundleHash).toMatch(/^[0-9a-f]{64}$/);
    expect(bundleHash).not.toBe(hash1);
  });

  it('deriveEffectiveSeed and resolveScenarioMuxes are deterministic and preserve baseSeed unmodified', () => {
    const scenario: PracticeScenario = {
      id: 'p01',
      version: '1.0.0',
      phase: 1,
      titleCa: 'Pràctica 1',
      titleEs: 'Práctica 1',
      statementCa: 'Enunciat',
      statementEs: 'Enunciado',
      statementDate: '2026-12-04',
      baseSeed: 'p01-base',
      referenceAntennaGainDbi: 17,
      totalOutletsServed: 24,
      muxes: [
        { muxId: 'c22', label: 'MUX1', channel: 22, nature: 'COFDM-TV', baseLevelDbuv: 58.0, targetHeadendOutputDbuv: 95, toleranceDb: 2, mandatory: true },
        { muxId: 'c28', label: 'MUX2', channel: 28, nature: 'COFDM-TV', baseLevelDbuv: 68.0, targetHeadendOutputDbuv: 95, toleranceDb: 2, mandatory: true },
      ],
      allowedFamilies: ['monocanal'],
      curriculumCriteriaIds: ['2.4'],
      objectivesCa: [],
    };

    expect(deriveEffectiveSeed('p01-base', '   ')).toBe('p01-base');
    const unmodified = resolveScenarioMuxes(scenario, 'p01-base');
    expect(unmodified[0].baseLevelDbuv).toBe(58.0);
    expect(unmodified[1].baseLevelDbuv).toBe(68.0);

    const seedA1 = deriveEffectiveSeed('p01-base', '  Anna Soler  ');
    const seedA2 = deriveEffectiveSeed('p01-base', 'anna soler');
    const seedB = deriveEffectiveSeed('p01-base', 'Joan Vidal');
    expect(seedA1).toBe(seedA2);
    expect(seedA1).not.toBe(seedB);

    const resolvedA1 = resolveScenarioMuxes(scenario, seedA1);
    const resolvedA2 = resolveScenarioMuxes(scenario, seedA2);
    expect(resolvedA1).toEqual(resolvedA2);
    expect(Math.abs((resolvedA1[0].baseLevelDbuv ?? 0) - 58.0)).toBeLessThanOrEqual(1.5);
  });

  it('verifyEvaluatedProjectFingerprint validates evaluated projects and computeProjectFingerprint avoids double nesting', () => {
    const project = buildPractica01ReferenceProject('Anna Soler', '2n STI A');
    const simulation = simulateHeadend({
      project,
      scenario: PRACTICA_01_SCENARIO,
      catalogMap: CATALOG_BY_ID,
    });
    const verification = evaluateProject({
      project,
      scenario: PRACTICA_01_SCENARIO,
      simulation,
      catalogMap: CATALOG_BY_ID,
      profile: loadIctProfileForDate(PRACTICA_01_SCENARIO.statementDate),
    });

    const evaluatedFp = computeEvaluatedProjectFingerprint({
      project,
      scenario: PRACTICA_01_SCENARIO,
      simulation,
      verification,
    });
    const signedProject: ProjectDocument = { ...project, fingerprintSha256: evaluatedFp };

    expect(
      verifyEvaluatedProjectFingerprint({
        project: signedProject,
        scenario: PRACTICA_01_SCENARIO,
        simulation,
        verification,
      }),
    ).toBe(true);

    const tamperedProject: ProjectDocument = {
      ...signedProject,
      observations: 'Observació alterada',
    };
    expect(
      verifyEvaluatedProjectFingerprint({
        project: tamperedProject,
        scenario: PRACTICA_01_SCENARIO,
        simulation,
        verification,
      }),
    ).toBe(false);

    const { fingerprintSha256: _ignored, ...restProject } = project;
    const hBundleExtra = computeProjectFingerprint(
      { project, scenarioVersion: '1.0.0' },
      { note: 'ctx' },
    );
    const hDirect = computeProjectFingerprint({
      project: restProject as ProjectDocument,
      scenarioVersion: '1.0.0',
      extra: { note: 'ctx' },
    });
    expect(hBundleExtra).toBe(hDirect);
  });
});
