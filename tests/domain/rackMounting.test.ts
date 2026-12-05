import { describe, expect, it } from 'vitest';
import { CATALOG_BY_ID } from '../../src/catalog';
import type { PlacedLink, PlacedNode, ProjectDocument } from '../../src/contracts';
import { simulateHeadend, validateLink } from '../../src/domain';
import {
  areMountedAdjacent,
  findFirstFreeMount,
  syncMountedPositions,
} from '../../src/domain/rack/rackLayout';
import { PRACTICA_01_SCENARIO } from '../../src/scenarios/practica01';
import { buildPractica01ReferenceProject } from '../../src/scenarios/practica01Builders';

const catalogMap = CATALOG_BY_ID;

function simulate(project: ProjectDocument) {
  return simulateHeadend({ project, scenario: PRACTICA_01_SCENARIO, catalogMap });
}

function withNodesAndLinks(nodes: PlacedNode[], links: PlacedLink[]): ProjectDocument {
  const base = buildPractica01ReferenceProject('Prova bastidor', '2n STI');
  return { ...base, nodes: syncMountedPositions(nodes, catalogMap), links };
}

const rack: PlacedNode = { id: 'rack-1', modelId: 'televes-5239', position: { x: 0, y: 0 }, settings: {} };
const mono = (id: string, slot: number, channel: number): PlacedNode => ({
  id,
  modelId: 'televes-509812',
  position: { x: 0, y: 0 },
  settings: { channel, gainDb: 40 },
  mount: { rackNodeId: 'rack-1', slot },
});

describe('Muntatge en bastidor, ponts Z de mida fixa i alimentació en cadena', () => {
  it('el muntatge de referència té els mòduls contigus i la cadena d’alimentació sense errors', () => {
    const project = buildPractica01ReferenceProject();
    const sim = simulate(project);
    expect(sim.wiringErrors).toHaveLength(0);
    expect(sim.equipmentDiagnostics).toHaveLength(0);
    const psu = sim.powerSummary.find((p) => p.psuNodeId === 'psu-1');
    expect(psu?.fedNodeIds.sort()).toEqual(['mono-1', 'mono-2', 'mono-3', 'mono-4']);
    expect(psu?.totalLoadMa).toBe(4 * 195);
  });

  it('un mòdul T12 sense bastidor genera error de muntatge', () => {
    const project = withNodesAndLinks(
      [{ id: 'mono-1', modelId: 'televes-509812', position: { x: 0, y: 0 }, settings: { channel: 22 } }],
      [],
    );
    const sim = simulate(project);
    expect(sim.wiringErrors.some((w) => w.code === 'not_mounted' && w.nodeId === 'mono-1')).toBe(true);
  });

  it('el pont Z només encaixa entre mòduls contigus i en el mateix bus', () => {
    const nodes = [rack, mono('m1', 0, 22), mono('m2', 1, 28), mono('m3', 3, 35)];
    const synced = syncMountedPositions(nodes, catalogMap);
    expect(areMountedAdjacent(synced[1], synced[2], catalogMap)).toBe(true);
    expect(areMountedAdjacent(synced[2], synced[3], catalogMap)).toBe(false);

    const ok = validateLink({
      candidate: { id: 'z1', sourceNodeId: 'm1', sourcePortId: 'rf_in_b', targetNodeId: 'm2', targetPortId: 'rf_in_a', linkType: 'bridge_z', catalogModelId: 'televes-5074' },
      nodes: synced,
      existingLinks: [],
      catalogMap,
    });
    expect(ok.valid).toBe(true);

    const gap = validateLink({
      candidate: { id: 'z2', sourceNodeId: 'm2', sourcePortId: 'rf_in_b', targetNodeId: 'm3', targetPortId: 'rf_in_a', linkType: 'bridge_z', catalogModelId: 'televes-5074' },
      nodes: synced,
      existingLinks: [],
      catalogMap,
    });
    expect(gap.valid).toBe(false);
    expect(gap.errorCode).toBe('not_adjacent');

    const crossBus = validateLink({
      candidate: { id: 'z3', sourceNodeId: 'm1', sourcePortId: 'rf_in_b', targetNodeId: 'm2', targetPortId: 'rf_out_a', linkType: 'bridge_z', catalogModelId: 'televes-5074' },
      nodes: synced,
      existingLinks: [],
      catalogMap,
    });
    expect(crossBus.valid).toBe(false);
  });

  it('el pont Z girat (connector superior de l’esquerra amb l’inferior de la dreta) també és vàlid i inverteix el sentit', () => {
    // Entrada pel mòdul de la dreta (m2) i sortida pel de l'esquerra (m1)
    const nodes: PlacedNode[] = [
      { id: 'ant-1', modelId: 'televes-149221', position: { x: 0, y: 0 }, settings: {} },
      rack,
      mono('m1', 0, 22),
      mono('m2', 1, 28),
      { id: 'psu-1', modelId: 'televes-549812', position: { x: 0, y: 0 }, settings: {}, mount: { rackNodeId: 'rack-1', slot: 2 } },
      { id: 'load-in', modelId: 'televes-4061', position: { x: 0, y: 0 }, settings: {} },
      { id: 'load-out', modelId: 'televes-4061', position: { x: 0, y: 0 }, settings: {} },
      { id: 'rits-out', modelId: 'rits-dist-out', position: { x: 0, y: 0 }, settings: {} },
    ];
    const links: PlacedLink[] = [
      { id: 'a', sourceNodeId: 'ant-1', sourcePortId: 'rf_out', targetNodeId: 'm2', targetPortId: 'rf_in_a', linkType: 'coax_rg6', catalogModelId: 'televes-214102', lengthMeters: 5 },
      { id: 'zi', sourceNodeId: 'm2', sourcePortId: 'rf_in_b', targetNodeId: 'm1', targetPortId: 'rf_in_a', linkType: 'bridge_z', catalogModelId: 'televes-5074' },
      { id: 'li', sourceNodeId: 'm1', sourcePortId: 'rf_in_b', targetNodeId: 'load-in', targetPortId: 'rf_term', linkType: 'direct_f' },
      { id: 'lo', sourceNodeId: 'load-out', sourcePortId: 'rf_term', targetNodeId: 'm2', targetPortId: 'rf_out_a', linkType: 'direct_f' },
      { id: 'zo', sourceNodeId: 'm2', sourcePortId: 'rf_out_b', targetNodeId: 'm1', targetPortId: 'rf_out_a', linkType: 'bridge_z', catalogModelId: 'televes-5074' },
      { id: 'out', sourceNodeId: 'm1', sourcePortId: 'rf_out_b', targetNodeId: 'rits-out', targetPortId: 'rf_in', linkType: 'coax_rg6', catalogModelId: 'televes-214102', lengthMeters: 1 },
      { id: 'p1', sourceNodeId: 'psu-1', sourcePortId: 'dc_out', targetNodeId: 'm2', targetPortId: 'dc_in', linkType: 'dc_power', catalogModelId: 'did-pont-pwr' },
      { id: 'p2', sourceNodeId: 'm2', sourcePortId: 'dc_in', targetNodeId: 'm1', targetPortId: 'dc_in', linkType: 'dc_power', catalogModelId: 'did-pont-pwr' },
    ];
    const sim = simulate(withNodesAndLinks(nodes, links));
    expect(sim.wiringErrors.filter((w) => w.severity === 'error')).toHaveLength(0);
    const out = sim.measurementPoints['rits-out:rf_in'];
    expect(out.channels.find((c) => c.channel === 22)?.levelDbuv).not.toBeNull();
    expect(out.channels.find((c) => c.channel === 28)?.levelDbuv).not.toBeNull();
  });

  it('el pont d’alimentació només encaixa entre equips contigus', () => {
    const nodes = syncMountedPositions([rack, mono('m1', 0, 22), mono('m2', 2, 28)], catalogMap);
    const res = validateLink({
      candidate: { id: 'p', sourceNodeId: 'm1', sourcePortId: 'dc_in', targetNodeId: 'm2', targetPortId: 'dc_in', linkType: 'dc_power' },
      nodes,
      existingLinks: [],
      catalogMap,
    });
    expect(res.valid).toBe(false);
    expect(res.errorCode).toBe('not_adjacent');
  });

  it('si la suma de consums de la cadena supera la font, la font queda en sobrecàrrega (cal una segona font)', () => {
    // Font didàctica de 300 mA (externa, per cable) alimentant dos T12 (2 × 195 mA = 390 mA)
    const nodes: PlacedNode[] = [
      rack,
      mono('m1', 0, 22),
      mono('m2', 1, 28),
      { id: 'psu-1', modelId: 'did-psu-24v-300', position: { x: 0, y: 400 }, settings: {} },
    ];
    const links: PlacedLink[] = [
      { id: 'p1', sourceNodeId: 'psu-1', sourcePortId: 'dc_out', targetNodeId: 'm1', targetPortId: 'dc_in', linkType: 'dc_power' },
      { id: 'p2', sourceNodeId: 'm1', sourcePortId: 'dc_in', targetNodeId: 'm2', targetPortId: 'dc_in', linkType: 'dc_power', catalogModelId: 'did-pont-pwr' },
    ];
    const sim = simulate(withNodesAndLinks(nodes, links));
    const psu = sim.powerSummary.find((p) => p.psuNodeId === 'psu-1');
    expect(psu?.totalLoadMa).toBe(390);
    expect(psu?.overloaded).toBe(true);
    const diag = sim.equipmentDiagnostics.find((d) => d.code === 'psu_overcurrent');
    expect(diag?.severity).toBe('error');
    expect(diag?.messageCa).toContain('segona font');
  });

  it('dues fonts connectades a la mateixa cadena es detecten com a fonts en paral·lel', () => {
    const nodes: PlacedNode[] = [
      rack,
      { id: 'psu-1', modelId: 'televes-549812', position: { x: 0, y: 0 }, settings: {}, mount: { rackNodeId: 'rack-1', slot: 0 } },
      mono('m1', 2, 22),
      { id: 'psu-2', modelId: 'televes-549812', position: { x: 0, y: 0 }, settings: {}, mount: { rackNodeId: 'rack-1', slot: 3 } },
    ];
    const links: PlacedLink[] = [
      { id: 'p1', sourceNodeId: 'psu-1', sourcePortId: 'dc_out', targetNodeId: 'm1', targetPortId: 'dc_in', linkType: 'dc_power', catalogModelId: 'did-pont-pwr' },
      { id: 'p2', sourceNodeId: 'psu-2', sourcePortId: 'dc_out', targetNodeId: 'm1', targetPortId: 'dc_in', linkType: 'dc_power', catalogModelId: 'did-pont-pwr' },
    ];
    const sim = simulate(withNodesAndLinks(nodes, links));
    expect(sim.wiringErrors.some((w) => w.code === 'psu_parallel')).toBe(true);
  });

  it('la font T12 ocupa dues posicions i els mòduls s’encaixen a la primera posició lliure', () => {
    const psuModel = catalogMap['televes-549812'];
    const monoModel = catalogMap['televes-509812'];
    const nodes: PlacedNode[] = [rack, mono('m1', 0, 22), mono('m2', 2, 28)];
    // La font (2 posicions) no cap a la posició 1 (forat d'una sola posició): va a la 3
    expect(findFirstFreeMount(psuModel, nodes, catalogMap)).toEqual({ rackNodeId: 'rack-1', slot: 3 });
    // Un monocanal sí que omple el forat de la posició 1
    expect(findFirstFreeMount(monoModel, nodes, catalogMap)).toEqual({ rackNodeId: 'rack-1', slot: 1 });
    // Sense bastidor no es pot muntar
    expect(findFirstFreeMount(monoModel, [], catalogMap)).toBeNull();
  });
});
