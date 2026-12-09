import { describe, expect, it } from 'vitest';
import { CATALOG_BY_ID } from '../../src/catalog';
import { getPhysicalLayout } from '../../src/components/physical/physicalLayout';

describe('Ikusi SZB: connectors F de cantell, entrades a dalt i sortides a baix', () => {
  it.each(['ikusi-szb-148', 'ikusi-szb-550'])('%s té les F al cantell, una darrere de l’altra', (id) => {
    const layout = getPhysicalLayout(CATALOG_BY_ID[id]);
    expect(layout.kind).toBe('ikusi_szb_mono');
    const { rf_in_a, rf_in_b, rf_out_a, rf_out_b } = layout.ports;
    for (const p of [rf_in_a, rf_in_b]) expect(p).toMatchObject({ side: 'top', mount: 'edge' });
    for (const p of [rf_out_a, rf_out_b]) expect(p).toMatchObject({ side: 'bottom', mount: 'edge' });
    expect(rf_in_a.rear).toBeFalsy();
    expect(rf_in_b.rear).toBe(true);
    expect(rf_out_b.rear).toBe(true);
    // Mateixa alçada: el del darrere només es desplaça en horitzontal
    expect(rf_in_a.y).toBe(rf_in_b.y);
    expect(rf_out_a.y).toBe(rf_out_b.y);
  });

  it('en girar el pont d’entrada, el connector lògic A passa al del darrere', () => {
    const layout = getPhysicalLayout(CATALOG_BY_ID['ikusi-szb-148'], { zInSwapped: true });
    expect(layout.ports.rf_in_a.rear).toBe(true);
    expect(layout.ports.rf_in_b.rear).toBeFalsy();
  });

  it('el SZB+550 és de la família de ponts SZB i té fonts documentades', () => {
    const m = CATALOG_BY_ID['ikusi-szb-550'];
    expect(m.rfSpecs.zBridgeFamily).toBe('SZB');
    expect(m.rfSpecs.maxOutputDbuv).toBe(121);
    expect(m.powerSpecs?.currentConsumptionMa).toBe(250);
    expect(m.provenance?.length).toBeGreaterThan(0);
  });
});

describe('Fonts d’alimentació amb frontal propi', () => {
  it.each([
    ['alcad-as-125', 'alcad_as125_psu'],
    ['fagor-sps-523', 'fagor_sps_psu'],
    ['ikusi-2250', 'ikusi_szb_psu'],
  ])('%s fa servir el frontal %s amb la sortida dins del cos', (id, kind) => {
    const layout = getPhysicalLayout(CATALOG_BY_ID[id]);
    expect(layout.kind).toBe(kind);
    const out = layout.ports.dc_out;
    expect(out.x).toBeGreaterThan(0);
    expect(out.x).toBeLessThan(layout.width);
    expect(out.y).toBeGreaterThan(0);
    expect(out.y).toBeLessThan(layout.height);
  });
});
