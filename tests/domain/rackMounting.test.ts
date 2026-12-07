import { describe, expect, it } from 'vitest';
import { CATALOG_BY_ID } from '../../src/catalog';
import type { PlacedLink, PlacedNode, ProjectDocument } from '../../src/contracts';
import { simulateHeadend, validateLink } from '../../src/domain';
import {
  areMountedAdjacent,
  computeSchematicPositions,
  findFirstFreeMount,
  schematicToPhysicalPosition,
  syncMountedPositions,
  zBusRow,
} from '../../src/domain/rack/rackLayout';
import { alignFreeNodeForZBridge, flipZBridgeChain } from '../../src/domain/rack/zBridges';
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
    expect(sim.wiringErrors.filter((w) => w.severity === 'error' && w.code !== 'missing_second_cable')).toHaveLength(0);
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

describe('Ponts Z en diagonal, gir del pont i mòduls T12 de FM/DAB/FI', () => {
  it('un pont Z horitzontal (mateixa fila) no encaixa: la mida és fixa i va en diagonal', () => {
    // m2 té el bus d'entrada girat: el seu connector A queda a la fila inferior, igual que el B d'm1
    const m2 = { ...mono('m2', 1, 28), settings: { channel: 28, gainDb: 40, zInSwapped: true } };
    const nodes = syncMountedPositions([rack, mono('m1', 0, 22), m2], catalogMap);
    const res = validateLink({
      candidate: { id: 'z', sourceNodeId: 'm1', sourcePortId: 'rf_in_b', targetNodeId: 'm2', targetPortId: 'rf_in_a', linkType: 'bridge_z', catalogModelId: 'televes-5074' },
      nodes,
      existingLinks: [],
      catalogMap,
    });
    expect(res.valid).toBe(false);
    expect(res.errorCode).toBe('not_adjacent');
  });

  it('girar un pont gira tota la cadena del mateix bus i el muntatge segueix sent correcte', () => {
    const project = buildPractica01ReferenceProject();
    const bridge = project.links.find((l) => l.linkType === 'bridge_z' && l.sourcePortId === 'rf_in_b');
    expect(bridge).toBeDefined();
    const flip = flipZBridgeChain(project.nodes, project.links, bridge!.id, catalogMap);
    expect(flip.ok).toBe(true);
    expect(flip.bus).toBe('in');
    expect([...(flip.affectedNodeIds ?? [])].sort()).toEqual(['mono-1', 'mono-2', 'mono-3', 'mono-4']);
    const flipped = flip.nodes!;
    expect(flipped.filter((n) => n.settings.zInSwapped).length).toBe(4);
    expect(flipped.some((n) => n.settings.zOutSwapped)).toBe(false);
    // Les files físiques s'han invertit: el pont continua anant en diagonal
    const m1 = flipped.find((n) => n.id === 'mono-1');
    expect(zBusRow('rf_in_b', m1?.settings)).toBe(0);
    const sim = simulate({ ...project, nodes: flipped });
    expect(sim.wiringErrors.filter((w) => w.severity === 'error')).toHaveLength(0);
    // Girar-lo de nou torna a l'estat inicial
    const back = flipZBridgeChain(flipped, project.links, bridge!.id, catalogMap);
    expect(back.nodes!.some((n) => n.settings.zInSwapped)).toBe(false);
  });

  it('els mòduls T12 FM/DAB, banda III i FI es munten al bastidor, consumeixen i no amplifiquen canals TDT', () => {
    for (const id of ['televes-509012', 'televes-508312', 'televes-508012']) {
      const model = catalogMap[id];
      expect(model.rackMount).toEqual({ system: 'T12', widthSlots: 1 });
      expect(model.rfSpecs.serviceBand).toBeDefined();
      expect(model.powerSpecs?.currentConsumptionMa).toBeGreaterThan(0);
    }
    const nodes: PlacedNode[] = [
      { id: 'ant-1', modelId: 'televes-149221', position: { x: 0, y: 0 }, settings: {} },
      rack,
      { id: 'fi-1', modelId: 'televes-508012', position: { x: 0, y: 0 }, settings: { gainDb: 42 }, mount: { rackNodeId: 'rack-1', slot: 0 } },
      { id: 'psu-1', modelId: 'televes-549812', position: { x: 0, y: 0 }, settings: {}, mount: { rackNodeId: 'rack-1', slot: 1 } },
    ];
    const links: PlacedLink[] = [
      { id: 'a', sourceNodeId: 'ant-1', sourcePortId: 'rf_out', targetNodeId: 'fi-1', targetPortId: 'rf_in_a', linkType: 'coax_rg6', catalogModelId: 'televes-214102', lengthMeters: 5 },
      { id: 'p', sourceNodeId: 'psu-1', sourcePortId: 'dc_out', targetNodeId: 'fi-1', targetPortId: 'dc_in', linkType: 'dc_power', catalogModelId: 'did-pont-pwr' },
    ];
    const sim = simulate(withNodesAndLinks(nodes, links));
    expect(sim.equipmentDiagnostics.some((d) => d.nodeId === 'fi-1' && d.code === 'invalid_setting')).toBe(false);
    expect(sim.powerSummary.find((p) => p.psuNodeId === 'psu-1')?.totalLoadMa).toBe(350);
    const out = sim.measurementPoints['fi-1:rf_out_b'];
    expect(out?.channels.every((c) => c.levelDbuv === null) ?? true).toBe(true);
  });
});

describe('Antenes de FM, DAB, FM + DAB i parabòlica', () => {
  const antIds = ['televes-1201', 'televes-1050', 'iskra-dab-fm-f', 'televes-7903-7475'];

  it('tenen banda de servei, una sortida F i no capten els múltiplexos TDT', () => {
    for (const id of antIds) {
      const model = catalogMap[id];
      expect(model.rfSpecs.serviceBand).toBeDefined();
      expect(model.ports.map((p) => p.id)).toEqual(['rf_out']);
    }
    const nodes: PlacedNode[] = [
      { id: 'ant-1', modelId: 'televes-1201', position: { x: 0, y: 0 }, settings: {} },
      { id: 'rits-out', modelId: 'rits-dist-out', position: { x: 0, y: 0 }, settings: {} },
    ];
    const links: PlacedLink[] = [
      { id: 'c', sourceNodeId: 'ant-1', sourcePortId: 'rf_out', targetNodeId: 'rits-out', targetPortId: 'rf_in', linkType: 'coax_rg6', catalogModelId: 'televes-214102', lengthMeters: 3 },
    ];
    const sim = simulate(withNodesAndLinks(nodes, links));
    // Una antena de FM sola no compta com a antena receptora de TDT
    expect(sim.wiringErrors.some((w) => w.code === 'missing_antenna')).toBe(true);
    const out = sim.measurementPoints['rits-out:rf_in'];
    expect(out?.channels.every((c) => c.levelDbuv === null) ?? true).toBe(true);
  });

  it('avisa si una antena es connecta a un mòdul d’una altra banda i no si les bandes coincideixen', () => {
    const base: PlacedNode[] = [
      rack,
      mono('m1', 0, 22),
      { id: 'fm-1', modelId: 'televes-509012', position: { x: 0, y: 0 }, settings: { gainDb: 30 }, mount: { rackNodeId: 'rack-1', slot: 1 } },
      { id: 'ant-fm', modelId: 'televes-1201', position: { x: 0, y: 0 }, settings: {} },
      { id: 'ant-dab', modelId: 'televes-1050', position: { x: 0, y: 0 }, settings: {} },
    ];
    const coax = (id: string, from: string, to: string): PlacedLink => ({
      id, sourceNodeId: from, sourcePortId: 'rf_out', targetNodeId: to, targetPortId: 'rf_in_a', linkType: 'coax_rg6', catalogModelId: 'televes-214102', lengthMeters: 5,
    });
    const wrong = simulate(withNodesAndLinks(base, [coax('x', 'ant-fm', 'm1')]));
    expect(wrong.wiringErrors.some((w) => w.code === 'band_mismatch' && w.linkId === 'x')).toBe(true);
    const ok = simulate(withNodesAndLinks(base, [coax('y', 'ant-dab', 'fm-1')]));
    expect(ok.wiringErrors.some((w) => w.code === 'band_mismatch')).toBe(false);
  });

  it('permet terminar tots 4 ports F (inclòs rf_in_a) d’un mòdul sense antena amb càrregues de 75 Ω', () => {
    const nodes: PlacedNode[] = [
      rack,
      { id: 'fi-1', modelId: 'televes-508012', position: { x: 0, y: 0 }, settings: { gainDb: 42 }, mount: { rackNodeId: 'rack-1', slot: 0 } },
      { id: 'psu-1', modelId: 'televes-549812', position: { x: 0, y: 0 }, settings: {}, mount: { rackNodeId: 'rack-1', slot: 1 } },
      { id: 'l1', modelId: 'televes-4061', position: { x: 0, y: 0 }, settings: {} },
      { id: 'l2', modelId: 'televes-4061', position: { x: 0, y: 0 }, settings: {} },
      { id: 'l3', modelId: 'televes-4061', position: { x: 0, y: 0 }, settings: {} },
      { id: 'l4', modelId: 'televes-4061', position: { x: 0, y: 0 }, settings: {} },
    ];
    const links: PlacedLink[] = [
      { id: 'c1', sourceNodeId: 'fi-1', sourcePortId: 'rf_in_a', targetNodeId: 'l1', targetPortId: 'rf_term', linkType: 'direct_f' },
      { id: 'c2', sourceNodeId: 'fi-1', sourcePortId: 'rf_in_b', targetNodeId: 'l2', targetPortId: 'rf_term', linkType: 'direct_f' },
      { id: 'c3', sourceNodeId: 'fi-1', sourcePortId: 'rf_out_a', targetNodeId: 'l3', targetPortId: 'rf_term', linkType: 'direct_f' },
      { id: 'c4', sourceNodeId: 'fi-1', sourcePortId: 'rf_out_b', targetNodeId: 'l4', targetPortId: 'rf_term', linkType: 'direct_f' },
      { id: 'p1', sourceNodeId: 'psu-1', sourcePortId: 'dc_out', targetNodeId: 'fi-1', targetPortId: 'dc_in', linkType: 'dc_power', catalogModelId: 'did-pont-pwr' },
    ];
    for (const link of links) {
      expect(validateLink({ candidate: link, nodes, existingLinks: [], catalogMap }).valid).toBe(true);
    }
    const sim = simulate(withNodesAndLinks(nodes, links));
    expect(sim.wiringErrors.some((w) => w.code === 'unterminated_75ohm')).toBe(false);
  });

  it('permet ampliar una cadena de ponts Z girada cap a un tercer mòdul lliure amb alignFreeNodeForZBridge', () => {
    const m1 = { ...mono('m1', 0, 22), settings: { channel: 22, gainDb: 40, zInSwapped: true } };
    const m2 = { ...mono('m2', 1, 28), settings: { channel: 28, gainDb: 40, zInSwapped: true } };
    const m3 = mono('m3', 2, 35);
    const nodes = syncMountedPositions([rack, m1, m2, m3], catalogMap);
    const existingLinks: PlacedLink[] = [
      { id: 'z1', sourceNodeId: 'm1', sourcePortId: 'rf_in_b', targetNodeId: 'm2', targetPortId: 'rf_in_a', linkType: 'bridge_z', catalogModelId: 'televes-5074' },
    ];
    const candidate: PlacedLink = {
      id: 'z2',
      sourceNodeId: 'm2',
      sourcePortId: 'rf_in_b',
      targetNodeId: 'm3',
      targetPortId: 'rf_in_a',
      linkType: 'bridge_z',
      catalogModelId: 'televes-5074',
    };
    const aligned = alignFreeNodeForZBridge(nodes, existingLinks, candidate, catalogMap);
    expect(aligned).not.toBeNull();
    expect(aligned!.find((n) => n.id === 'm3')?.settings.zInSwapped).toBe(true);
    expect(validateLink({ candidate, nodes: aligned!, existingLinks, catalogMap }).valid).toBe(true);
  });

  it('schematicToPhysicalPosition inverteix computeSchematicPositions a esquerra i dreta del bastidor', () => {
    const nodes = syncMountedPositions(
      [
        { id: 'ant-1', modelId: 'televes-149221', position: { x: 40, y: -330 }, settings: {} },
        { ...rack, position: { x: 230, y: 60 } },
        mono('m1', 0, 22),
        mono('m2', 1, 28),
        { id: 'rits-out', modelId: 'rits-dist-out', position: { x: 520, y: 570 }, settings: {} },
      ],
      catalogMap,
    );
    const schematicMap = computeSchematicPositions(nodes, catalogMap);
    const antSch = schematicMap.get('ant-1')!;
    const ritsSch = schematicMap.get('rits-out')!;
    expect(ritsSch.x).toBeGreaterThan(520);
    expect(schematicToPhysicalPosition(antSch, nodes, catalogMap)).toEqual({ x: 40, y: -330 });
    expect(schematicToPhysicalPosition(ritsSch, nodes, catalogMap)).toEqual({ x: 520, y: 570 });
  });
});
