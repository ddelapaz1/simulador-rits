import { describe, expect, it } from 'vitest';
import { CATALOG_BY_ID } from '../../src/catalog';
import type { ProjectDocument } from '../../src/contracts';
import {
  computeEvaluatedProjectFingerprint,
  deriveEffectiveSeed,
  evaluateProject,
  loadIctProfileForDate,
  simulateHeadend,
} from '../../src/domain';
import referenciaFixture from '../../src/scenarios/fixtures/practica-01-referencia-contrato.json';
import {
  buildPractica01FailingProject,
  buildPractica01IncompleteProject,
  buildPractica01ReferenceProject,
  PRACTICA_01_SCENARIO,
} from '../../src/scenarios';

const STUDENT_GROUPS = ['2n STI A', '2n STI B', '2n STI Tarda'];

const SIXTY_STUDENT_IDS = Array.from({ length: 60 }, (_, index) => {
  const num = String(index + 1).padStart(2, '0');
  return `alumne-2026-${num}`;
});

describe('Pràctica 1 — Validació de 60 variants d’alumne i muntatges de prova', () => {
  it('genera 60 llavors efectives diferents i totes les solucions de referència compleixen el 100% de les regles aplicables', () => {
    const seenSeeds = new Set<string>();
    const ictProfile = loadIctProfileForDate(PRACTICA_01_SCENARIO.statementDate);

    SIXTY_STUDENT_IDS.forEach((studentId, index) => {
      const group = STUDENT_GROUPS[index % STUDENT_GROUPS.length];
      const expectedSeed = deriveEffectiveSeed(PRACTICA_01_SCENARIO.baseSeed, studentId);
      expect(seenSeeds.has(expectedSeed)).toBe(false);
      seenSeeds.add(expectedSeed);

      const project = buildPractica01ReferenceProject(studentId, group);
      expect(project.effectiveSeed).toBe(expectedSeed);

      const simulation = simulateHeadend({
        project,
        scenario: PRACTICA_01_SCENARIO,
        catalogMap: CATALOG_BY_ID,
      });

      expect(simulation.wiringErrors, `Errors de cablejat per a ${studentId}`).toHaveLength(0);
      expect(
        simulation.equipmentDiagnostics,
        `Diagnòstics d'equip per a ${studentId}`,
      ).toHaveLength(0);
      expect(simulation.headendOutputPointId).not.toBeNull();

      const headendPoint = simulation.measurementPoints[simulation.headendOutputPointId!];
      expect(headendPoint.channels).toHaveLength(4);
      const levels = headendPoint.channels.map((c) => {
        expect(c.reliable).toBe(true);
        expect(c.levelDbuv).not.toBeNull();
        expect(Math.abs(c.levelDbuv! - 96.0)).toBeLessThanOrEqual(1.5);
        return c.levelDbuv!;
      });
      const tilt = Math.max(...levels) - Math.min(...levels);
      expect(tilt).toBeLessThanOrEqual(3.0);

      const verification = evaluateProject({
        project,
        scenario: PRACTICA_01_SCENARIO,
        catalogMap: CATALOG_BY_ID,
        simulation,
        profile: ictProfile,
      });

      expect(
        verification.hasIncompleteMontage,
        `Muntatge incomplet inesperat per a ${studentId}`,
      ).toBe(false);
      expect(
        verification.counts.no_compleix,
        `Regles suspeses per a ${studentId}`,
      ).toBe(0);
      expect(
        verification.counts.no_avaluable,
        `Regles no avaluables per a ${studentId}`,
      ).toBe(0);
      expect(verification.counts.compleix).toBeGreaterThan(0);
      expect(
        verification.globalApplicablePass,
        `Verificació global fallida per a ${studentId}`,
      ).toBe(true);

      const applicableRules = verification.rules.filter((r) => r.status !== 'no_aplica');
      expect(applicableRules.length).toBeGreaterThan(0);
      for (const rule of applicableRules) {
        expect(rule.status, `Regla ${rule.id} (${rule.channel ?? 'global'}) per a ${studentId}`).toBe(
          'compleix',
        );
      }

      const recomputedFingerprint = computeEvaluatedProjectFingerprint({
        project,
        scenario: PRACTICA_01_SCENARIO,
        simulation,
        verification,
      });
      expect(project.fingerprintSha256).toBe(recomputedFingerprint);
    });

    expect(seenSeeds.size).toBe(60);
  });

  it('el projecte de fallada realista detecta no compliment normatiu i port Z sense terminació 75 Ω', () => {
    const ictProfile = loadIctProfileForDate(PRACTICA_01_SCENARIO.statementDate);
    const failing = buildPractica01FailingProject('Alumne Fallada', '2n STI A');

    const simulation = simulateHeadend({
      project: failing,
      scenario: PRACTICA_01_SCENARIO,
      catalogMap: CATALOG_BY_ID,
    });
    expect(simulation.wiringErrors.some((w) => w.code === 'unterminated_75ohm')).toBe(true);

    const verification = evaluateProject({
      project: failing,
      scenario: PRACTICA_01_SCENARIO,
      catalogMap: CATALOG_BY_ID,
      simulation,
      profile: ictProfile,
    });
    expect(verification.globalApplicablePass).toBe(false);
    expect(verification.counts.no_compleix).toBeGreaterThan(0);
  });

  it('el projecte incomplet marca muntatge incomplet i regles no avaluables', () => {
    const ictProfile = loadIctProfileForDate(PRACTICA_01_SCENARIO.statementDate);
    const incomplete = buildPractica01IncompleteProject('Alumne Incomplet', '2n STI B');

    const simulation = simulateHeadend({
      project: incomplete,
      scenario: PRACTICA_01_SCENARIO,
      catalogMap: CATALOG_BY_ID,
    });

    const verification = evaluateProject({
      project: incomplete,
      scenario: PRACTICA_01_SCENARIO,
      catalogMap: CATALOG_BY_ID,
      simulation,
      profile: ictProfile,
    });
    expect(verification.hasIncompleteMontage).toBe(true);
    expect(verification.counts.no_avaluable).toBeGreaterThan(0);
    expect(verification.globalApplicablePass).toBe(false);
  });

  it('el fixture JSON de referència és vàlid, verificable i compleix totes les regles', () => {
    const fixture = referenciaFixture as ProjectDocument;
    const ictProfile = loadIctProfileForDate(fixture.statementDate);
    const simulation = simulateHeadend({
      project: fixture,
      scenario: PRACTICA_01_SCENARIO,
      catalogMap: CATALOG_BY_ID,
    });
    expect(simulation.wiringErrors).toHaveLength(0);
    expect(simulation.equipmentDiagnostics).toHaveLength(0);

    const verification = evaluateProject({
      project: fixture,
      scenario: PRACTICA_01_SCENARIO,
      catalogMap: CATALOG_BY_ID,
      simulation,
      profile: ictProfile,
    });
    expect(verification.globalApplicablePass).toBe(true);
    expect(verification.counts.no_compleix).toBe(0);
    const expectedFp = computeEvaluatedProjectFingerprint({
      project: fixture,
      scenario: PRACTICA_01_SCENARIO,
      simulation,
      verification,
    });
    expect(fixture.fingerprintSha256).toBe(expectedFp);
  });
});
