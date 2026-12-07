import { describe, expect, it } from 'vitest';
import {
  antennaSubtypeForBand,
  CATALOG_ITEMS,
  COAX_REFERENCE_FREQS_MHZ,
  formatReference,
  getCatalogSystems,
  isPriceStale,
  isSplitterSubtype,
  priceAgeMonths,
  unknownFieldPriority,
} from '../../src/catalog';
import { getCompatibility } from '../../src/catalog/compatibility';
import type {
  CatalogEquipmentModel,
  CatalogPowerSpecs,
  CatalogRfSpecs,
  ZBridgeFamily,
} from '../../src/contracts';

/**
 * Llistes exhaustives de les claus de les especificacions. `satisfies` obliga a
 * actualitzar-les quan canvia el contracte, de manera que el test no queda desfasat.
 */
const RF_KEYS = {
  freqRangeMhz: true,
  gainDbi: true,
  gainByChannelMhz: true,
  frontToBackRatioDb: true,
  lteRejectionMhz: true,
  channelsSupported: true,
  serviceBand: true,
  channelBandwidthMhz: true,
  nominalGainDb: true,
  gainRegulationRangeDb: true,
  gainStepDb: true,
  inputLoopLossDb: true,
  outputThroughLossDb: true,
  maxInputDbuv: true,
  maxOutputDbuv: true,
  maxOutputMethod: true,
  multichannelBackoffFormula: true,
  noiseFigureDb: true,
  adjacentRejectionDb: true,
  returnLossZDb: true,
  slopeDbRange: true,
  filterCount: true,
  targetOutputRangeDbuv: true,
  guaranteesUnder3DbOver30Outlets: true,
  fixedAttenuationDb: true,
  variableAttenuationRangeDb: true,
  insertionLossDb: true,
  splitterTapLossDb: true,
  portLossDb: true,
  coaxAttenuationDbPer100m: true,
  bridgeInsertionLossDb: true,
  zBridgeFamily: true,
} satisfies Record<keyof CatalogRfSpecs, true>;

const POWER_KEYS = {
  supplyVoltageVdc: true,
  currentConsumptionMa: true,
  maxOutputCurrentMa: true,
  remotePreampPassVdc: true,
  remotePreampMaxMa: true,
  requiresExternalPsu: true,
  dcPass: true,
} satisfies Record<keyof CatalogPowerSpecs, true>;

/** Camps de nivell superior del model que també poden tenir procedència. */
const TOP_LEVEL_FIELDS = new Set([
  'price',
  'dimensionsMm',
  'ports',
  'rackSpec',
  'rackMount',
  'reference',
  'commercialName',
  'powerSpecs',
]);

function baseField(field: string): string {
  return field.split(/[ .(]/)[0];
}

function rangeContains(range: [number, number], band: [number, number]): boolean {
  return range[0] <= band[0] && range[1] >= band[1];
}

/** Banda mínima que ha de cobrir el model per a cada port d'entrada amb banda específica. */
function expectedPortBand(portId: string): [number, number] | null {
  if (portId.startsWith('rf_in_sat')) return [950, 2150];
  if (portId === 'rf_in_fm') return [88, 108];
  if (portId === 'rf_in_vhf') return [174, 230];
  if (portId.startsWith('rf_in_uhf') || portId === 'rf_in_terr') return [470, 694];
  return null;
}

const COMMERCIAL = CATALOG_ITEMS.filter((m) => !m.isDidactic);

describe('Catàleg — coherència de dades (C16)', () => {
  it('cada camp de procedència o desconegut correspon a una clau real del model', () => {
    for (const model of CATALOG_ITEMS) {
      for (const entry of [...model.provenance, ...model.unknownFields]) {
        const base = baseField(entry.field);
        const known = base in RF_KEYS || base in POWER_KEYS || TOP_LEVEL_FIELDS.has(base);
        expect(known, `${model.id}: camp «${entry.field}» desconegut`).toBe(true);
      }
      for (const entry of model.provenance) {
        const base = baseField(entry.field);
        if (base in RF_KEYS) {
          expect(
            model.rfSpecs[base as keyof CatalogRfSpecs],
            `${model.id}: la procedència de «${entry.field}» no té valor a rfSpecs`,
          ).toBeDefined();
        } else if (base in POWER_KEYS) {
          expect(
            model.powerSpecs?.[base as keyof CatalogPowerSpecs],
            `${model.id}: la procedència de «${entry.field}» no té valor a powerSpecs`,
          ).toBeDefined();
        } else if (base === 'powerSpecs') {
          expect(model.powerSpecs, `${model.id}: procedència de powerSpecs sense powerSpecs`).toBeDefined();
        }
      }
    }
  });

  it('cada família de pont Z té almenys un pont i un mòdul compatibles', () => {
    const bridgeFamilies = new Set<ZBridgeFamily>();
    const moduleFamilies = new Set<ZBridgeFamily>();
    for (const model of CATALOG_ITEMS) {
      const fam = model.rfSpecs.zBridgeFamily;
      if (!fam) continue;
      if (model.subtype === 'bridge_z') bridgeFamilies.add(fam);
      else moduleFamilies.add(fam);
    }
    for (const fam of moduleFamilies) {
      expect(bridgeFamilies.has(fam), `Família Z ${fam} sense cap pont al catàleg`).toBe(true);
    }
    for (const fam of bridgeFamilies) {
      expect(moduleFamilies.has(fam), `Pont Z ${fam} sense cap mòdul compatible`).toBe(true);
    }
  });

  it('els ports amb banda específica queden dins del marge de freqüència del model', () => {
    const problems: string[] = [];
    for (const model of CATALOG_ITEMS) {
      for (const port of model.ports) {
        if (port.role !== 'rf' || port.direction !== 'in') continue;
        const band = expectedPortBand(port.id);
        if (!band || rangeContains(model.rfSpecs.freqRangeMhz, band)) continue;
        problems.push(
          `${model.id}: el port ${port.id} (${band.join('–')} MHz) surt del marge ${model.rfSpecs.freqRangeMhz.join('–')} MHz`,
        );
      }
    }
    expect(problems).toEqual([]);
  });

  it('els ports Z dels mòduls i dels ponts declaren la mateixa família que rfSpecs', () => {
    for (const model of CATALOG_ITEMS) {
      for (const port of model.ports) {
        if (!port.zBridgeFamily) continue;
        expect(port.zBridgeFamily, `${model.id}:${port.id}`).toBe(model.rfSpecs.zBridgeFamily);
      }
    }
  });
});

describe('Catàleg — famílies i subtipus (B9, B10)', () => {
  it('les antenes tenen un subtipus coherent amb la banda de servei', () => {
    for (const model of CATALOG_ITEMS.filter((m) => m.family === 'antenna')) {
      expect(model.subtype, model.id).toBe(antennaSubtypeForBand(model.rfSpecs.serviceBand));
    }
  });

  it('els mòduls de banda no TDT es distingeixen dels monocanals per subtipus', () => {
    for (const model of CATALOG_ITEMS.filter((m) => m.family === 'monocanal')) {
      if (model.rfSpecs.serviceBand) expect(model.subtype, model.id).toBe('band_amplifier');
      else expect(model.subtype, model.id).toBeUndefined();
    }
    const fi = CATALOG_ITEMS.filter((m) => m.family === 'broadband' && m.rfSpecs.serviceBand === 'SAT_FI');
    expect(fi.length).toBeGreaterThan(0);
    for (const model of fi) expect(model.subtype).toBe('sat_if_amplifier');
  });

  it('cables i ponts són a la família interconnect i no a accessory_power', () => {
    for (const model of CATALOG_ITEMS) {
      const isLink = model.subtype === 'coax_rg6' || model.subtype === 'bridge_z' || model.subtype === 'bridge_dc';
      expect(model.family === 'interconnect', model.id).toBe(isLink);
      if (model.family === 'accessory_power') {
        expect(['power_supply', 'rack_rail']).toContain(model.subtype);
      }
    }
  });
});

describe('Catàleg — referències normalitzades (B12)', () => {
  it('la referència és només el codi del fabricant, sense text entre parèntesis', () => {
    for (const model of CATALOG_ITEMS) {
      expect(model.reference, model.id).toMatch(/^[A-Za-z0-9][A-Za-z0-9.+\-/ ]*$/);
      expect(model.reference, model.id).not.toContain('(');
      if (model.commercialName) {
        expect(model.commercialName.trim().length, model.id).toBeGreaterThan(0);
        expect(model.reference.includes(model.commercialName), model.id).toBe(false);
      }
    }
  });

  it('els conjunts declaren els components i la referència principal és un d’ells', () => {
    const kits = CATALOG_ITEMS.filter((m) => m.components && m.components.length > 0);
    expect(kits.map((m) => m.id)).toContain('televes-7903-7475');
    for (const kit of kits) {
      expect(kit.components!.length).toBeGreaterThanOrEqual(2);
      expect(kit.components!.map((c) => c.reference)).toContain(kit.reference);
      for (const c of kit.components!) expect(c.quantity).toBeGreaterThan(0);
    }
    expect(formatReference(CATALOG_ITEMS.find((m) => m.id === 'televes-7903-7475')!)).toBe(
      'QSD85 (7903) + LNB universal (7475)',
    );
    expect(formatReference(CATALOG_ITEMS.find((m) => m.id === 'alcad-as-125')!)).toBe('AS-125 (9050083)');
  });
});

describe('Catàleg — fitxes i dimensions dels models comercials (B13)', () => {
  it('cada model comercial té enllaç https a la fitxa', () => {
    for (const model of COMMERCIAL) {
      expect(model.datasheetUrl, `${model.id} sense datasheetUrl`).toBeDefined();
      expect(new URL(model.datasheetUrl!).protocol, model.id).toBe('https:');
    }
  });

  it('cada model comercial té dimensions o declara per què falten', () => {
    const missing: string[] = [];
    for (const model of COMMERCIAL) {
      // El cable es ven per metres: no té dimensions d'equip.
      if (model.subtype === 'coax_rg6') continue;
      const declared = model.unknownFields.some((u) => baseField(u.field) === 'dimensionsMm');
      if (!model.dimensionsMm && !declared) missing.push(model.id);
      if (model.dimensionsMm) {
        const { width, height, depth } = model.dimensionsMm;
        expect(Math.min(width, height, depth), model.id).toBeGreaterThan(0);
      }
    }
    expect(missing).toEqual([]);
  });
});

describe('Catàleg — nous equips (A1–A5)', () => {
  const byId = (id: string) => CATALOG_ITEMS.find((m) => m.id === id);

  it('inclou filtres LTE comercials i didàctic (A1)', () => {
    const filters = CATALOG_ITEMS.filter((m) => m.subtype === 'filter_lte');
    expect(filters.filter((m) => !m.isDidactic).length).toBeGreaterThanOrEqual(2);
    expect(filters.some((m) => m.isDidactic)).toBe(true);
    for (const f of filters) {
      expect(f.rfSpecs.lteRejectionMhz).toBe(694);
      expect(f.rfSpecs.adjacentRejectionDb).toBeGreaterThan(0);
    }
  });

  it('inclou atenuadors fixos de 3, 6, 10, 12 i 20 dB, almenys un comercial (A2)', () => {
    const fixed = CATALOG_ITEMS.filter((m) => m.subtype === 'attenuator_fixed');
    const values = new Set(fixed.map((m) => m.rfSpecs.fixedAttenuationDb));
    for (const v of [3, 6, 10, 12, 20]) expect(values.has(v), `${v} dB`).toBe(true);
    expect(fixed.some((m) => !m.isDidactic)).toBe(true);
  });

  it('inclou monocanals Alcad 905-ZG i Fagor NEX amb els seus ponts (A3)', () => {
    expect(byId('alcad-zg-421')?.rfSpecs.zBridgeFamily).toBe('ALCAD_ZG');
    expect(byId('fagor-nex-645')?.rfSpecs.zBridgeFamily).toBe('FAGOR_NEX');
    expect(byId('fagor-pmd-ffn')?.subtype).toBe('bridge_z');
  });

  it('cada fabricant de monocanals comercials té una font pròpia (A4)', () => {
    const monoMakers = new Set(
      COMMERCIAL.filter((m) => m.family === 'monocanal').map((m) => m.manufacturer),
    );
    const psuMakers = new Set(
      CATALOG_ITEMS.filter((m) => m.subtype === 'power_supply').map((m) => m.manufacturer),
    );
    for (const maker of monoMakers) expect(psuMakers.has(maker), maker).toBe(true);
  });

  it('inclou repartidors de 3 i 4 sortides i un mesclador d’una sortida (A5)', () => {
    const s3 = byId('televes-543603')!;
    const s4 = byId('televes-543702')!;
    expect(isSplitterSubtype(s3.subtype)).toBe(true);
    expect(s3.ports.filter((p) => p.direction === 'out')).toHaveLength(3);
    expect(s4.ports.filter((p) => p.direction === 'out')).toHaveLength(4);
    expect(s3.rfSpecs.portLossDb?.rf_out_3).toBe(5);
    const mixer = byId('televes-745210')!;
    expect(mixer.subtype).toBe('mixer_matv_sat');
    expect(mixer.ports.filter((p) => p.direction === 'out')).toHaveLength(1);
  });
});

describe('Catàleg — prioritats, preus i coaxials (C14, C15, C17)', () => {
  it('classifica la prioritat dels camps desconeguts segons el balanç de nivells', () => {
    expect(unknownFieldPriority('noiseFigureDb')).toBe('high');
    expect(unknownFieldPriority('inputLoopLossDb')).toBe('high');
    expect(unknownFieldPriority('coaxAttenuationDbPer100m.2150')).toBe('high');
    expect(unknownFieldPriority('serviceBand')).toBe('medium');
    expect(unknownFieldPriority('dimensionsMm')).toBe('low');
  });

  it('marca els preus amb més de 12 mesos com a desactualitzats', () => {
    const now = new Date('2026-12-07T00:00:00Z');
    expect(priceAgeMonths('2026-12-04', now)).toBe(0);
    expect(isPriceStale('2026-01-01', now)).toBe(false);
    expect(isPriceStale('2025-11-01', now)).toBe(true);
    expect(isPriceStale('2003-05-01', now)).toBe(true);
    expect(isPriceStale('no-date', now)).toBe(true);
    for (const model of CATALOG_ITEMS) {
      if (model.price) expect(priceAgeMonths(model.price.date, now), model.id).not.toBeNull();
    }
  });

  it('tots els coaxials usen les mateixes freqüències de referència', () => {
    const cables = CATALOG_ITEMS.filter((m) => m.subtype === 'coax_rg6');
    expect(cables.length).toBeGreaterThanOrEqual(2);
    for (const cable of cables) {
      const freqs = cable.rfSpecs.coaxAttenuationDbPer100m!.map((p) => p.freqMhz);
      expect(freqs, cable.id).toEqual([...COAX_REFERENCE_FREQS_MHZ]);
      const values = cable.rfSpecs.coaxAttenuationDbPer100m!.map((p) => p.dbPer100m);
      for (let i = 1; i < values.length; i++) expect(values[i], cable.id).toBeGreaterThan(values[i - 1]);
    }
  });
});

describe('Catàleg — filtres i compatibilitat (D18, D20)', () => {
  const model = (id: string): CatalogEquipmentModel => CATALOG_ITEMS.find((m) => m.id === id)!;

  it('assigna sistemes de muntatge i de pont Z', () => {
    expect(getCatalogSystems(model('televes-509812'))).toEqual(expect.arrayContaining(['T12']));
    expect(getCatalogSystems(model('ikusi-szb-148'))).toEqual(expect.arrayContaining(['SZB', 'DID']));
    expect(getCatalogSystems(model('fagor-pmd-ffn'))).toEqual(['FAGOR_NEX']);
  });

  it('marca ponts, carrils i fonts compatibles amb el mòdul seleccionat', () => {
    const mono = model('televes-509812');
    expect(getCompatibility(mono, model('televes-5074'))).toBe('compatible');
    expect(getCompatibility(mono, model('ikusi-pzb-453'))).toBe('incompatible');
    expect(getCompatibility(mono, model('televes-5239'))).toBe('compatible');
    expect(getCompatibility(mono, model('did-carril-modular'))).toBe('incompatible');
    expect(getCompatibility(mono, model('televes-549812'))).toBe('compatible');
    expect(getCompatibility(mono, model('televes-149221'))).toBe('neutral');
    const nex = model('fagor-nex-645');
    expect(getCompatibility(nex, model('fagor-pmd-ffn'))).toBe('compatible');
    expect(getCompatibility(nex, model('alcad-pz-010'))).toBe('incompatible');
  });
});
