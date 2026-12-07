import { describe, expect, it } from 'vitest';
import {
  CATALOG_BY_ID,
  CATALOG_ITEMS,
  getActiveCatalogItems,
  getCatalogItemsByFamily,
  getCatalogItemsBySubtype,
} from '../../src/catalog';
import type { EquipmentFamily, EquipmentSubtype } from '../../src/contracts';
import { M0237_CRITERIA_MAP } from '../../src/curriculum/m0237';
import { PRACTICA_01_SCENARIO } from '../../src/scenarios/practica01';

function isValidHttpsUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

describe('Catàleg Fase 1 — Integritat estructural i documental', () => {
  it('conté models únics amb ports definits i coherència amb CATALOG_BY_ID', () => {
    expect(CATALOG_ITEMS.length).toBeGreaterThanOrEqual(20);
    const ids = new Set<string>();
    for (const model of CATALOG_ITEMS) {
      expect(model.id.trim().length).toBeGreaterThan(0);
      expect(ids.has(model.id)).toBe(false);
      ids.add(model.id);
      expect(CATALOG_BY_ID[model.id]).toBe(model);

      // Bastidors i ponts d'alimentació són elements mecànics o d'enllaç sense ports propis.
      if (model.subtype !== 'rack_rail' && model.subtype !== 'bridge_dc') {
        expect(model.ports.length).toBeGreaterThan(0);
      }
      const portIds = new Set<string>();
      for (const port of model.ports) {
        expect(portIds.has(port.id)).toBe(false);
        portIds.add(port.id);
        expect(port.acceptedLinkTypes.length).toBeGreaterThan(0);
        expect(port.maxConnections).toBeGreaterThanOrEqual(1);
        if (port.role === 'rf') {
          expect(port.impedanceOhm).toBe(75);
        } else {
          expect(port.impedanceOhm).toBeNull();
        }
      }
    }
  });

  it('tots els models comercials tenen traçabilitat documental (provenance) i URLs vàlides', () => {
    for (const model of CATALOG_ITEMS) {
      if (!model.isDidactic) {
        expect(
          model.provenance.length,
          `${model.id} és comercial i requereix provenance`,
        ).toBeGreaterThan(0);
      }

      if (model.datasheetUrl) {
        expect(
          isValidHttpsUrl(model.datasheetUrl),
          `datasheetUrl invàlida a ${model.id}: ${model.datasheetUrl}`,
        ).toBe(true);
      }

      for (const prov of model.provenance) {
        expect(prov.field.trim().length).toBeGreaterThan(0);
        expect(prov.documentCode.trim().length).toBeGreaterThan(0);
        expect(prov.consultedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        expect(
          isValidHttpsUrl(prov.url),
          `URL invàlida a ${model.id} (${prov.field}): ${prov.url}`,
        ).toBe(true);
      }

      for (const unknown of model.unknownFields) {
        expect(unknown.field.trim().length).toBeGreaterThan(0);
        expect(unknown.unit.trim().length).toBeGreaterThan(0);
        expect(unknown.reasonCa.trim().length).toBeGreaterThan(10);
      }
    }
  });

  it('garanteix >= 2 equips actius per família i subtipus actius en Fase 1', () => {
    const activeFamiliesWithSelection: EquipmentFamily[] = [
      'antenna',
      'broadband',
      'programmable',
      'monocanal',
      'passive',
      'accessory_power',
      'interconnect',
    ];
    for (const family of activeFamiliesWithSelection) {
      const items = getCatalogItemsByFamily(family, true);
      expect(
        items.length,
        `La família ${family} ha de tenir >= 2 elements actius en Fase 1`,
      ).toBeGreaterThanOrEqual(2);
    }

    // Comprova models comercials específics d'ampliació ICT2 i programables multimanufacturer
    expect(CATALOG_BY_ID['televes-5363']).toBeDefined();
    expect(CATALOG_BY_ID['televes-740710']?.subtype).toBe('mixer_matv_sat');
    const uhfBroadband = getCatalogItemsByFamily('broadband', true).filter(
      (m) => !m.rfSpecs.serviceBand,
    );
    expect(uhfBroadband.length).toBeGreaterThanOrEqual(3);
    const programmableBrands = new Set(
      getCatalogItemsByFamily('programmable', true).map((m) => m.manufacturer),
    );
    for (const brand of ['Televés', 'Alcad', 'Satélite Rover', 'Fagor', 'Ikusi']) {
      expect(programmableBrands.has(brand), `Falta central programable de ${brand}`).toBe(true);
    }

    const activeSubtypesWithSelection: EquipmentSubtype[] = [
      'attenuator_variable',
      'attenuator_fixed',
      'load_75ohm',
      'splitter_2way',
      'power_supply',
      'bridge_z',
      'coax_rg6',
    ];
    for (const subtype of activeSubtypesWithSelection) {
      const items = getCatalogItemsBySubtype(subtype, true);
      expect(
        items.length,
        `El subtipus ${subtype} ha de tenir >= 2 elements actius en Fase 1`,
      ).toBeGreaterThanOrEqual(2);
    }

    const exits = getCatalogItemsByFamily('distribution_exit', true);
    expect(exits.map((e) => e.id)).toContain('rits-dist-out');
    expect(getActiveCatalogItems().length).toBe(CATALOG_ITEMS.length);
  });

  it('distingeix preus oficials d’Alcad dels preus didàctics sense inventar PVP comercials', () => {
    const officialAlcadIds = ['alcad-neo-042', 'alcad-av-315', 'alcad-rc-110', 'alcad-as-125', 'alcad-pz-010'];
    for (const id of officialAlcadIds) {
      const item = CATALOG_BY_ID[id];
      expect(item?.price?.isDidactic).toBe(false);
      expect(item?.price?.amountEur).toBeGreaterThan(0);
    }

    for (const item of CATALOG_ITEMS) {
      if (item.isDidactic) {
        expect(item.price?.isDidactic).toBe(true);
      }
    }
  });

  it('valida els paràmetres bàsics i criteris curriculars de la Pràctica 1', () => {
    expect(PRACTICA_01_SCENARIO.id).toBe('practica-01');
    expect(PRACTICA_01_SCENARIO.phase).toBe(1);
    expect(PRACTICA_01_SCENARIO.muxes).toHaveLength(4);
    expect(PRACTICA_01_SCENARIO.outletLossProfiles).toHaveLength(2);
    for (const criterionId of PRACTICA_01_SCENARIO.curriculumCriteriaIds) {
      expect(M0237_CRITERIA_MAP[criterionId]).toBeDefined();
    }
  });
});
