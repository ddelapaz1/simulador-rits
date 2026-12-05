import { describe, expect, it } from 'vitest';
import { CATALOG_BY_ID } from '../../src/catalog';
import { evaluateProject, loadIctProfileForDate, simulateHeadend } from '../../src/domain';
import type { ProjectDocument } from '../../src/contracts';
import { buildPractica01ReferenceProject, PRACTICA_01_SCENARIO } from '../../src/scenarios';

describe('Sortida a la xarxa de distribució amb dos cables (MATV+SAT1 i MATV+SAT2)', () => {
  it('el muntatge de referència arriba al RITS amb els dos cables i cap error', () => {
    const project = buildPractica01ReferenceProject('Alumne Dos Cables', '2n STI A');
    const sim = simulateHeadend({ project, scenario: PRACTICA_01_SCENARIO, catalogMap: CATALOG_BY_ID });
    expect(sim.wiringErrors.filter((w) => w.code === 'missing_second_cable')).toHaveLength(0);
    expect(sim.headendOutputPointId).toBe('rits-out:rf_in');
    const second = sim.measurementPoints['rits-out:rf_in_2'];
    expect(second.channels.filter((c) => c.levelDbuv !== null)).toHaveLength(4);
  });

  it('amb un sol cable a la sortida es marca error de normativa (xarxa duplicada)', () => {
    const project = buildPractica01ReferenceProject('Alumne Un Cable', '2n STI A');
    const oneCable = {
      ...project,
      links: project.links.filter((l) => !(l.targetNodeId === 'rits-out' && l.targetPortId === 'rf_in_2')),
    };
    const sim = simulateHeadend({ project: oneCable, scenario: PRACTICA_01_SCENARIO, catalogMap: CATALOG_BY_ID });
    const diag = sim.wiringErrors.find((w) => w.code === 'missing_second_cable');
    expect(diag?.severity).toBe('error');
  });

  const evaluate = (project: ProjectDocument) => {
    const simulation = simulateHeadend({ project, scenario: PRACTICA_01_SCENARIO, catalogMap: CATALOG_BY_ID });
    const verification = evaluateProject({
      project,
      scenario: PRACTICA_01_SCENARIO,
      catalogMap: CATALOG_BY_ID,
      simulation,
      profile: loadIctProfileForDate(PRACTICA_01_SCENARIO.statementDate),
    });
    return verification.rules.find((r) => r.id === 'distribution_two_cables_matv_sat');
  };

  it('la verificació comprova els dos coaxials MATV+SAT1 i MATV+SAT2 sense exigir parabòliques', () => {
    const rule = evaluate(buildPractica01ReferenceProject('Alumne Verif', '2n STI A'));
    expect(rule?.status).toBe('compleix');
    expect(rule?.measuredValue).toBe(2);
    expect(rule?.layer).toBe('ict_regulation');
  });

  it('la verificació falla si només baixa un cable', () => {
    const project = buildPractica01ReferenceProject('Alumne Verif 1', '2n STI A');
    const rule = evaluate({
      ...project,
      links: project.links.filter((l) => !(l.targetNodeId === 'rits-out' && l.targetPortId === 'rf_in_2')),
    });
    expect(rule?.status).toBe('no_compleix');
    expect(rule?.causeCa).toContain('cable 2');
  });

  it('la verificació falla si el cable 2 no porta el mateix senyal de capçalera', () => {
    const project = buildPractica01ReferenceProject('Alumne Verif 2', '2n STI A');
    const rule = evaluate({
      ...project,
      links: project.links.map((l) =>
        l.targetNodeId === 'rits-out' && l.targetPortId === 'rf_in_2' ? { ...l, lengthMeters: 60 } : l,
      ),
    });
    expect(rule?.status).toBe('no_compleix');
  });
});
