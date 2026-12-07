import type {
  CatalogEquipmentModel,
  EquipmentSubtype,
  ServiceBand,
  ZBridgeFamily,
} from '../contracts';

/**
 * Freqüències de referència comunes de les taules d'atenuació dels coaxials (C17):
 * 200 MHz (banda III), 470 / 694 MHz (marges de la UHF TDT), 862 MHz i 2150 MHz (FI SAT).
 */
export const COAX_REFERENCE_FREQS_MHZ = [200, 470, 694, 862, 2150] as const;

/** Subtipus de repartidor (2, 3 o 4 sortides). */
export function isSplitterSubtype(subtype: EquipmentSubtype | undefined): boolean {
  return subtype === 'splitter_2way' || subtype === 'splitter_3way' || subtype === 'splitter_4way';
}

/** Subtipus d'antena coherent amb la banda de servei (`rfSpecs.serviceBand`). */
export function antennaSubtypeForBand(band: ServiceBand | undefined): EquipmentSubtype {
  switch (band) {
    case 'FM':
      return 'antenna_fm';
    case 'BIII_DAB':
      return 'antenna_dab';
    case 'FM_DAB':
      return 'antenna_fm_dab';
    case 'SAT_FI':
      return 'dish_sat';
    default:
      return 'antenna_tdt';
  }
}

/**
 * Referència llegible d'un model: nom comercial + codi del fabricant, o la llista de
 * components si és un conjunt (p. ex. «QSD85 (7903) + LNB universal (7475)»).
 */
export function formatReference(model: Pick<CatalogEquipmentModel, 'reference' | 'commercialName' | 'components'>): string {
  if (model.components && model.components.length > 0) {
    return model.components
      .map((c) => {
        const qty = c.quantity > 1 ? `${c.quantity}× ` : '';
        return c.commercialName ? `${qty}${c.commercialName} (${c.reference})` : `${qty}${c.reference}`;
      })
      .join(' + ');
  }
  if (model.commercialName && model.commercialName !== model.reference) {
    return `${model.commercialName} (${model.reference})`;
  }
  return model.reference;
}

/** Sistema de muntatge o família de pont Z d'un model, per filtrar el catàleg. */
export type CatalogSystemKey = ZBridgeFamily | 'T12' | 'DID';

export function getCatalogSystems(model: CatalogEquipmentModel): CatalogSystemKey[] {
  const systems = new Set<CatalogSystemKey>();
  if (model.rfSpecs.zBridgeFamily) systems.add(model.rfSpecs.zBridgeFamily);
  if (model.rackMount) systems.add(model.rackMount.system);
  if (model.rackSpec) systems.add(model.rackSpec.system);
  for (const port of model.ports) {
    if (port.zBridgeFamily) systems.add(port.zBridgeFamily);
  }
  return [...systems];
}

/** Camps de l'especificació que afecten directament el balanç de nivells (prioritat alta). */
export const LINK_BUDGET_FIELDS: ReadonlySet<string> = new Set([
  'noiseFigureDb',
  'maxOutputDbuv',
  'maxInputDbuv',
  'inputLoopLossDb',
  'outputThroughLossDb',
  'bridgeInsertionLossDb',
  'insertionLossDb',
  'splitterTapLossDb',
  'portLossDb',
  'nominalGainDb',
  'gainRegulationRangeDb',
  'gainDbi',
  'coaxAttenuationDbPer100m',
  'adjacentRejectionDb',
  'fixedAttenuationDb',
]);

export type UnknownFieldPriority = 'high' | 'medium' | 'low';

export function unknownFieldPriority(field: string): UnknownFieldPriority {
  const base = field.split(/[ .(]/)[0];
  if (LINK_BUDGET_FIELDS.has(base)) return 'high';
  if (base === 'freqRangeMhz' || base === 'serviceBand' || base === 'powerSpecs' || base === 'maxOutputCurrentMa') {
    return 'medium';
  }
  return 'low';
}

/** Antiguitat màxima d'un preu abans de marcar-lo com a desactualitzat. */
export const PRICE_MAX_AGE_MONTHS = 12;

export function priceAgeMonths(dateIso: string, now: Date = new Date()): number | null {
  const date = new Date(dateIso);
  if (Number.isNaN(date.getTime())) return null;
  return (now.getFullYear() - date.getFullYear()) * 12 + (now.getMonth() - date.getMonth());
}

export function isPriceStale(dateIso: string, now: Date = new Date()): boolean {
  const months = priceAgeMonths(dateIso, now);
  return months === null || months > PRICE_MAX_AGE_MONTHS;
}
