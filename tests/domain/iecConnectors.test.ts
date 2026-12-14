import { describe, expect, it } from 'vitest';
import { CATALOG_BY_ID, CATALOG_ITEMS, getCompatibility } from '../../src/catalog';
import type { PlacedLink, PlacedNode } from '../../src/contracts';
import { validateLink } from '../../src/domain';

const node = (id: string, modelId: string): PlacedNode => ({ id, modelId, position: { x: 0, y: 0 }, settings: {} });
const nodes = [node('zg', 'alcad-zg-421'), node('loadF', 'televes-4061'), node('loadIec', 'did-load-iec'), node('ant', 'televes-149221')];
const link = (partial: Partial<PlacedLink>): PlacedLink => ({
  id: 'L1',
  sourceNodeId: 'zg',
  sourcePortId: 'rf_in_b',
  targetNodeId: 'loadF',
  targetPortId: 'rf_term',
  linkType: 'direct_f',
  ...partial,
});
const check = (l: PlacedLink) => validateLink({ candidate: l, nodes, existingLinks: [], catalogMap: CATALOG_BY_ID });

describe('Càrregues F de 75 Ω', () => {
  const loads = CATALOG_ITEMS.filter((model) =>
    model.subtype === 'load_75ohm' && model.ports[0].connector === 'F_male',
  );

  it.each(loads)('$id encaixa a tots els ports F femella en ambdós sentits', (load) => {
    for (const host of CATALOG_ITEMS) {
      const ports = host.ports.filter((port) => port.connector === 'F_female');
      if (!ports.length) continue;
      expect(getCompatibility(host, load), host.id).toBe('compatible');
      expect(getCompatibility(load, host), host.id).toBe('compatible');
      const pair = [node('host', host.id), node('load', load.id)];
      for (const port of ports) {
        const forward = link({ sourceNodeId: 'host', sourcePortId: port.id, targetNodeId: 'load' });
        const reverse = link({ sourceNodeId: 'load', sourcePortId: 'rf_term', targetNodeId: 'host', targetPortId: port.id });
        for (const candidate of [forward, reverse]) {
          const result = validateLink({ candidate, nodes: pair, existingLinks: [], catalogMap: CATALOG_BY_ID });
          expect(result.valid, `${host.id}:${port.id}`).toBe(true);
        }
      }
    }
  });

  it('no permet unir dues càrregues, dos mascles F ni connectar la càrrega a CC', () => {
    const equipment = [...nodes, node('load2', 'alcad-rc-110'), node('att', 'televes-4005')];
    for (const [sourceNodeId, sourcePortId] of [['load2', 'rf_term'], ['att', 'rf_out'], ['zg', 'dc_in']]) {
      const candidate = link({ sourceNodeId, sourcePortId });
      expect(validateLink({ candidate, nodes: equipment, existingLinks: [], catalogMap: CATALOG_BY_ID }).valid).toBe(false);
    }
  });
});

describe('Connectors IEC dels mòduls Alcad 905-ZG', () => {
  it('els ports RF del ZG-421 són IEC femella i el pont PZ-010 és IEC mascle', () => {
    const rf = CATALOG_BY_ID['alcad-zg-421'].ports.filter((p) => p.role === 'rf');
    expect(rf.every((p) => p.connector === 'IEC_female')).toBe(true);
    expect(CATALOG_BY_ID['alcad-pz-010'].ports.every((p) => p.connector === 'IEC_male')).toBe(true);
  });

  it('una càrrega F no es pot posar en una presa IEC', () => {
    const r = check(link({}));
    expect(r.valid).toBe(false);
    expect(r.messageCa).toMatch(/IEC/);
  });

  it('la càrrega IEC sí que tanca una presa IEC, però no un connector F', () => {
    expect(check(link({ targetNodeId: 'loadIec' })).valid).toBe(true);
    const onF = check(link({ sourceNodeId: 'ant', sourcePortId: 'rf_out', targetNodeId: 'loadIec' }));
    expect(onF.valid).toBe(false);
  });
});
