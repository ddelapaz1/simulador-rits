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

  it('connectar únicament rf_in_2 emet missing_second_cable però no un fals disconnected_path', () => {
    const project = buildPractica01ReferenceProject('Alumne Només Cable 2', '2n STI A');
    const onlyCable2: ProjectDocument = {
      ...project,
      links: project.links.filter((l) => !(l.targetNodeId === 'rits-out' && l.targetPortId === 'rf_in')),
    };
    const sim = simulateHeadend({ project: onlyCable2, scenario: PRACTICA_01_SCENARIO, catalogMap: CATALOG_BY_ID });
    expect(sim.wiringErrors.some((w) => w.code === 'missing_second_cable')).toBe(true);
    expect(sim.wiringErrors.some((w) => w.code === 'disconnected_path')).toBe(false);
    expect(sim.headendOutputPointId).toBe('rits-out:rf_in_2');
  });

  it('avalua maxInput/maxOutput sobre forcedChannel amb avaria altered_config i un enllaç invàlid no oculta unterminated_75ohm', () => {
    const base = buildPractica01ReferenceProject('Alumne Avaria', '2n STI A');
    // mono-1 té canal 22, però forcedChannel el força a C28 (mateix canal que mono-2 -> sobrecàrrega o avaluació en C28)
    const withAltered: ProjectDocument = {
      ...base,
      activeFaults: [
        {
          id: 'fault-ch',
          type: 'altered_config',
          targetNodeId: 'mono-1',
          forcedChannel: 28,
          forcedGainDb: 50,
        },
      ],
    };
    const simAltered = simulateHeadend({
      project: withAltered,
      scenario: PRACTICA_01_SCENARIO,
      catalogMap: CATALOG_BY_ID,
    });
    const evalAltered = evaluateProject({
      project: withAltered,
      scenario: PRACTICA_01_SCENARIO,
      catalogMap: CATALOG_BY_ID,
      simulation: simAltered,
      profile: loadIctProfileForDate(PRACTICA_01_SCENARIO.statementDate),
    });
    const outRule = evalAltered.rules.find((r) => r.id === 'equip_max_output_mono-1');
    expect(outRule?.channel).toBe(28);
    expect(outRule?.measuredValue).not.toBeNull();

    // Treiem load-in i hi posem un enllaç invàlid RF->CC: no ha d'amagar l'avís unterminated_75ohm
    const withoutLoadIn: ProjectDocument = {
      ...base,
      nodes: base.nodes.filter((n) => n.id !== 'load-in'),
      links: base.links.map((l) =>
        l.targetNodeId === 'load-in'
          ? {
              id: l.id,
              sourceNodeId: 'mono-4',
              sourcePortId: 'rf_in_b',
              targetNodeId: 'psu-1',
              targetPortId: 'dc_out',
              linkType: 'coax_rg6',
            }
          : l,
      ),
    };
    const simBadLink = simulateHeadend({
      project: withoutLoadIn,
      scenario: PRACTICA_01_SCENARIO,
      catalogMap: CATALOG_BY_ID,
    });
    expect(simBadLink.wiringErrors.some((w) => w.code === 'rf_dc_cross')).toBe(true);
    expect(
      simBadLink.wiringErrors.some(
        (w) => w.code === 'unterminated_75ohm' && w.nodeId === 'mono-4' && w.portId === 'rf_in_b',
      ),
    ).toBe(true);
  });
});
