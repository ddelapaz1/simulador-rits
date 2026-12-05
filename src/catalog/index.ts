import type { CatalogEquipmentModel, EquipmentFamily, EquipmentSubtype } from '../contracts';
import { ACCESSORY_AND_POWER_ITEMS } from './accessories';
import { ANTENNA_OTHER_BANDS_ITEMS, ANTENNA_UHF_ITEMS } from './antennas';
import { MONOCANAL_UHF_ITEMS, T12_BAND_MODULES } from './monocanals';
import { PASSIVE_AND_EXIT_ITEMS } from './passives';

export { ANTENNA_OTHER_BANDS_ITEMS, ANTENNA_UHF_ITEMS } from './antennas';
export { MONOCANAL_UHF_ITEMS, T12_BAND_MODULES } from './monocanals';
export { PASSIVE_AND_EXIT_ITEMS } from './passives';
export { ACCESSORY_AND_POWER_ITEMS } from './accessories';

export const CATALOG_ITEMS: CatalogEquipmentModel[] = [
  ...ANTENNA_UHF_ITEMS,
  ...ANTENNA_OTHER_BANDS_ITEMS,
  ...MONOCANAL_UHF_ITEMS,
  ...T12_BAND_MODULES,
  ...PASSIVE_AND_EXIT_ITEMS,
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
