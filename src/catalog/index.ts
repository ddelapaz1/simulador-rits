import type { CatalogEquipmentModel, EquipmentFamily, EquipmentSubtype } from '../contracts';
import { ACCESSORY_AND_POWER_ITEMS } from './accessories';
import { ANTENNA_OTHER_BANDS_ITEMS, ANTENNA_UHF_ITEMS } from './antennas';
import { BROADBAND_AND_FI_ITEMS } from './broadband';
import { FILTER_AND_SPLITTER_ITEMS } from './filtersAndSplitters';
import { HEADEND_SYSTEM_ITEMS } from './headendSystems';
import { MONOCANAL_UHF_ITEMS, T12_BAND_MODULES } from './monocanals';
import { PASSIVE_AND_EXIT_ITEMS } from './passives';
import { PROGRAMMABLE_HEADEND_ITEMS } from './programmables';

export { ANTENNA_OTHER_BANDS_ITEMS, ANTENNA_UHF_ITEMS } from './antennas';
export { BROADBAND_AND_FI_ITEMS } from './broadband';
export { FILTER_AND_SPLITTER_ITEMS } from './filtersAndSplitters';
export { HEADEND_SYSTEM_ITEMS } from './headendSystems';
export { MONOCANAL_UHF_ITEMS, T12_BAND_MODULES } from './monocanals';
export { PASSIVE_AND_EXIT_ITEMS } from './passives';
export { PROGRAMMABLE_HEADEND_ITEMS } from './programmables';
export { ACCESSORY_AND_POWER_ITEMS } from './accessories';
export * from './classify';
export * from './compatibility';

export const CATALOG_ITEMS: CatalogEquipmentModel[] = [
  ...ANTENNA_UHF_ITEMS,
  ...ANTENNA_OTHER_BANDS_ITEMS,
  ...BROADBAND_AND_FI_ITEMS,
  ...PROGRAMMABLE_HEADEND_ITEMS,
  ...MONOCANAL_UHF_ITEMS,
  ...HEADEND_SYSTEM_ITEMS,
  ...T12_BAND_MODULES,
  ...PASSIVE_AND_EXIT_ITEMS,
  ...FILTER_AND_SPLITTER_ITEMS,
  ...ACCESSORY_AND_POWER_ITEMS,
];

export const CATALOG_BY_ID: Record<string, CatalogEquipmentModel> = Object.fromEntries(
  CATALOG_ITEMS.map((item) => [item.id, item]),
);

export const CATALOG_MAP: Record<string, CatalogEquipmentModel> = CATALOG_BY_ID;

export function getCatalogModel(modelId: string): CatalogEquipmentModel | undefined {
  return CATALOG_BY_ID[modelId];
}

export function getActiveCatalogItems(): CatalogEquipmentModel[] {
  return CATALOG_ITEMS.filter((item) => item.activeInPhase1);
}

export function getActivePhase1Catalog(): CatalogEquipmentModel[] {
  return getActiveCatalogItems();
}

export function getCatalogItemsByFamily(
  family: EquipmentFamily,
  onlyActive = true,
): CatalogEquipmentModel[] {
  return CATALOG_ITEMS.filter(
    (item) => item.family === family && (!onlyActive || item.activeInPhase1),
  );
}

export function getCatalogItemsBySubtype(
  subtype: EquipmentSubtype,
  onlyActive = true,
): CatalogEquipmentModel[] {
  return CATALOG_ITEMS.filter(
    (item) => item.subtype === subtype && (!onlyActive || item.activeInPhase1),
  );
}
