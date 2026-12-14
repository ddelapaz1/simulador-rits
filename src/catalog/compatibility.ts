import type { CatalogEquipmentModel, PortSpec } from '../contracts';

export type CatalogCompatibility = 'compatible' | 'incompatible' | 'neutral';

export function canAttachLoad(load: PortSpec, host: PortSpec): boolean {
  return (
    load.role === 'rf' &&
    host.role === 'rf' &&
    load.acceptedLinkTypes.includes('direct_f') &&
    host.acceptedLinkTypes.includes('direct_f') &&
    ((load.connector === 'F_male' && host.connector === 'F_female') ||
      (load.connector === 'IEC_male' && host.connector === 'IEC_female'))
  );
}

function needsDcSupply(model: CatalogEquipmentModel): boolean {
  if (model.family === 'antenna') return false;
  return (
    model.powerSpecs?.requiresExternalPsu === true || (model.powerSpecs?.currentConsumptionMa ?? 0) > 0
  );
}

/** Relació dirigida: com encaixa `candidate` amb l'equip `selected`. */
function relation(selected: CatalogEquipmentModel, candidate: CatalogEquipmentModel): CatalogCompatibility {
  // Ponts Z: han de ser de la mateixa família que el mòdul.
  if (candidate.subtype === 'bridge_z') {
    const fam = selected.rfSpecs.zBridgeFamily;
    if (!fam) return 'neutral';
    return candidate.rfSpecs.zBridgeFamily === fam ? 'compatible' : 'incompatible';
  }
  // Carrils/bastidors: el mòdul només es pot muntar al seu sistema.
  if (candidate.rackSpec) {
    if (!selected.rackMount) return 'neutral';
    return candidate.rackSpec.system === selected.rackMount.system ? 'compatible' : 'incompatible';
  }
  // Fonts: tensió igual i corrent suficient per al consum del mòdul.
  if (candidate.subtype === 'power_supply') {
    if (!needsDcSupply(selected) || selected.subtype === 'power_supply') return 'neutral';
    const voltage = selected.powerSpecs?.supplyVoltageVdc ?? 24;
    const consumption = selected.powerSpecs?.currentConsumptionMa ?? 0;
    const sameVoltage = candidate.powerSpecs?.supplyVoltageVdc === voltage;
    const enoughCurrent = (candidate.powerSpecs?.maxOutputCurrentMa ?? 0) >= consumption;
    return sameVoltage && enoughCurrent ? 'compatible' : 'incompatible';
  }
  if (candidate.subtype === 'bridge_dc') {
    return needsDcSupply(selected) && selected.rackMount ? 'compatible' : 'neutral';
  }
  if (candidate.subtype === 'load_75ohm') {
    if (selected.ports.some((host) => candidate.ports.some((load) => canAttachLoad(load, host)))) {
      return 'compatible';
    }
    return selected.ports.some((port) => port.connector === 'F_female' || port.connector === 'IEC_female')
      ? 'incompatible'
      : 'neutral';
  }
  return 'neutral';
}

/**
 * Compatibilitat d'un element del catàleg amb l'equip seleccionat al llenç: ponts Z
 * de la mateixa família, carril del mateix sistema, fonts de 24 Vcc amb corrent suficient
 * i càrregues de 75 Ω. La relació és simètrica (un pont seleccionat ressalta els mòduls).
 */
export function getCompatibility(
  selected: CatalogEquipmentModel,
  candidate: CatalogEquipmentModel,
): CatalogCompatibility {
  if (selected.id === candidate.id) return 'neutral';
  const direct = relation(selected, candidate);
  if (direct !== 'neutral') return direct;
  return relation(candidate, selected);
}
