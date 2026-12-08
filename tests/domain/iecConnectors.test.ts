import { describe, expect, it } from 'vitest';
import { CATALOG_BY_ID } from '../../src/catalog';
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
