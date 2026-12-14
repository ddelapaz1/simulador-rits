import { formatReference, isPriceStale } from '../catalog';
import type { CatalogEquipmentModel, ParameterProvenance } from '../contracts';

/** Fila d'especificació: `field` és la clau del contracte, per enllaçar-la amb la procedència. */
export interface SpecRow {
  field: string;
  label: string;
  value: string;
}

function fmt(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toLocaleString('ca-ES', { maximumFractionDigits: 2 });
}

const SERVICE_BAND_SHORT: Record<string, string> = {
  FM: 'FM',
  BIII_DAB: 'DAB',
  FM_DAB: 'FM + DAB',
  SAT_FI: 'FI SAT',
};

/** Especificacions tècniques visibles a la fitxa i al comparador. */
export function buildSpecRows(model: CatalogEquipmentModel): SpecRow[] {
  const rf = model.rfSpecs;
  const pwr = model.powerSpecs;
  const rows: SpecRow[] = [
    { field: 'reference', label: 'Referència', value: `${model.manufacturer} · ${formatReference(model)}` },
  ];
  if (model.components?.length) {
    rows.push({
      field: 'components',
      label: 'Components del conjunt',
      value: model.components.map((c) => `${c.quantity}× ${c.reference} — ${c.nameCa}`).join(' · '),
    });
  }
  if (rf.freqRangeMhz[1] > 0) {
    rows.push({ field: 'freqRangeMhz', label: 'Banda de freqüència', value: `${fmt(rf.freqRangeMhz[0])}–${fmt(rf.freqRangeMhz[1])} MHz` });
  }
  if (rf.serviceBand) rows.push({ field: 'serviceBand', label: 'Servei', value: SERVICE_BAND_SHORT[rf.serviceBand] });
  if (rf.gainDbi !== undefined) rows.push({ field: 'gainDbi', label: 'Guany antena', value: `${fmt(rf.gainDbi)} dBi` });
  if (rf.frontToBackRatioDb !== undefined)
    rows.push({ field: 'frontToBackRatioDb', label: 'Relació davant/darrere', value: `${fmt(rf.frontToBackRatioDb)} dB` });
  if (rf.channelsSupported)
    rows.push({
      field: 'channelsSupported',
      label: 'Canals suportats',
      value: `C${rf.channelsSupported[0]}–C${rf.channelsSupported[1]}`,
    });
  if (rf.nominalGainDb !== undefined)
    rows.push({ field: 'nominalGainDb', label: 'Guany nominal', value: `${fmt(rf.nominalGainDb)} dB` });
  if (rf.gainRegulationRangeDb)
    rows.push({
      field: 'gainRegulationRangeDb',
      label: 'Regulació de guany',
      value: `${fmt(rf.gainRegulationRangeDb[0])}–${fmt(rf.gainRegulationRangeDb[1])} dB (pas ${fmt(rf.gainStepDb ?? 0.5)} dB)`,
    });
  if (rf.filterCount !== undefined)
    rows.push({ field: 'filterCount', label: 'Filtres digitals programables', value: `${rf.filterCount} filtres` });
  if (rf.targetOutputRangeDbuv)
    rows.push({
      field: 'targetOutputRangeDbuv',
      label: 'Sortida programable CAG',
      value: `${fmt(rf.targetOutputRangeDbuv[0])}–${fmt(rf.targetOutputRangeDbuv[1])} dBµV`,
    });
  if (rf.slopeDbRange)
    rows.push({ field: 'slopeDbRange', label: 'Equalització / pendent', value: `${fmt(rf.slopeDbRange[0])}–${fmt(rf.slopeDbRange[1])} dB` });
  if (rf.lteRejectionMhz !== undefined)
    rows.push({ field: 'lteRejectionMhz', label: 'Tall filtre LTE / 5G', value: `> ${fmt(rf.lteRejectionMhz)} MHz` });
  if (rf.inputLoopLossDb !== undefined)
    rows.push({ field: 'inputLoopLossDb', label: 'Pèrdua pas entrada Z', value: `${fmt(rf.inputLoopLossDb)} dB` });
  if (rf.outputThroughLossDb !== undefined)
    rows.push({ field: 'outputThroughLossDb', label: 'Pèrdua pas sortida Z', value: `${fmt(rf.outputThroughLossDb)} dB` });
  if (rf.maxInputDbuv !== undefined)
    rows.push({ field: 'maxInputDbuv', label: 'Nivell màx. entrada', value: `${fmt(rf.maxInputDbuv)} dBµV` });
  if (rf.maxOutputDbuv !== undefined)
    rows.push({
      field: 'maxOutputDbuv',
      label: 'Nivell màx. sortida',
      value: `${fmt(rf.maxOutputDbuv)} dBµV (${rf.maxOutputMethod ?? '—'})`,
    });
  if (rf.noiseFigureDb !== undefined)
    rows.push({ field: 'noiseFigureDb', label: 'Figura de soroll', value: `${fmt(rf.noiseFigureDb)} dB` });
  if (rf.adjacentRejectionDb !== undefined)
    rows.push({ field: 'adjacentRejectionDb', label: 'Rebuig / aïllament', value: `${fmt(rf.adjacentRejectionDb)} dB` });
  if (rf.returnLossZDb !== undefined)
    rows.push({ field: 'returnLossZDb', label: 'Pèrdues de retorn', value: `${fmt(rf.returnLossZDb)} dB` });
  if (rf.fixedAttenuationDb !== undefined)
    rows.push({ field: 'fixedAttenuationDb', label: 'Atenuació fixa', value: `${fmt(rf.fixedAttenuationDb)} dB` });
  if (rf.variableAttenuationRangeDb)
    rows.push({
      field: 'variableAttenuationRangeDb',
      label: 'Atenuació regulable',
      value: `${fmt(rf.variableAttenuationRangeDb[0])}–${fmt(rf.variableAttenuationRangeDb[1])} dB`,
    });
  if (rf.insertionLossDb !== undefined)
    rows.push({ field: 'insertionLossDb', label: "Pèrdua d'inserció", value: `${fmt(rf.insertionLossDb)} dB` });
  if (rf.splitterTapLossDb !== undefined)
    rows.push({ field: 'splitterTapLossDb', label: 'Pèrdua de repartiment', value: `${fmt(rf.splitterTapLossDb)} dB` });
  if (rf.portLossDb)
    rows.push({
      field: 'portLossDb',
      label: 'Pèrdua per sortida',
      value: Object.entries(rf.portLossDb)
        .map(([port, db]) => `${port.replace('rf_out_', 'S')}: ${fmt(db)} dB`)
        .join(' · '),
    });
  if (rf.coaxAttenuationDbPer100m)
    rows.push({
      field: 'coaxAttenuationDbPer100m',
      label: 'Atenuació (dB/100 m)',
      value: rf.coaxAttenuationDbPer100m.map((p) => `${p.freqMhz} MHz: ${fmt(p.dbPer100m)}`).join(' · '),
    });
  if (rf.bridgeInsertionLossDb !== undefined)
    rows.push({ field: 'bridgeInsertionLossDb', label: 'Pèrdua per pont Z', value: `${fmt(rf.bridgeInsertionLossDb)} dB` });
  if (rf.zBridgeFamily) rows.push({ field: 'zBridgeFamily', label: 'Família de pont Z', value: rf.zBridgeFamily });
  if (model.rackMount)
    rows.push({
      field: 'rackMount',
      label: 'Muntatge',
      value: `Carril ${model.rackMount.system} · ${model.rackMount.widthSlots} posició${model.rackMount.widthSlots > 1 ? 'ns' : ''}`,
    });
  if (model.rackSpec)
    rows.push({
      field: 'rackSpec',
      label: 'Bastidor',
      value: `${model.rackSpec.system} · ${model.rackSpec.slots} posicions de ${model.rackSpec.slotPitchMm} mm`,
    });
  if (pwr?.supplyVoltageVdc !== undefined)
    rows.push({ field: 'supplyVoltageVdc', label: 'Tensió alimentació', value: `+${fmt(pwr.supplyVoltageVdc)} Vcc` });
  if (pwr?.currentConsumptionMa !== undefined)
    rows.push({ field: 'currentConsumptionMa', label: 'Consum', value: `${fmt(pwr.currentConsumptionMa)} mA` });
  if (pwr?.maxOutputCurrentMa !== undefined)
    rows.push({ field: 'maxOutputCurrentMa', label: 'Corrent màx. sortida', value: `${fmt(pwr.maxOutputCurrentMa)} mA` });
  if (pwr?.dcPass !== undefined)
    rows.push({ field: 'dcPass', label: 'Pas de CC', value: pwr.dcPass ? 'Sí' : 'No' });
  if (model.dimensionsMm)
    rows.push({
      field: 'dimensionsMm',
      label: 'Dimensions (Am × Al × Pr)',
      value: `${model.dimensionsMm.width} × ${model.dimensionsMm.height} × ${model.dimensionsMm.depth} mm`,
    });
  if (model.price) {
    const stale = isPriceStale(model.price.date);
    rows.push({
      field: 'price',
      label: `Preu orientatiu${model.price.isDidactic ? ' [D]' : ''}`,
      value: `${model.price.amountEur.toFixed(2)} € · ${model.price.date}${stale ? ' · desactualitzat (> 12 mesos)' : ''}`,
    });
  }
  return rows;
}

/** Clau base d'un camp de procedència («coaxAttenuationDbPer100m.2150» → «coaxAttenuationDbPer100m»). */
export function provenanceBaseField(field: string): string {
  return field.split(/[ .(]/)[0];
}

/** Procedències associades a una fila d'especificació. */
export function provenanceForField(model: CatalogEquipmentModel, field: string): ParameterProvenance[] {
  const aliases: Record<string, string[]> = {
    supplyVoltageVdc: ['supplyVoltageVdc', 'powerSpecs'],
    currentConsumptionMa: ['currentConsumptionMa', 'powerSpecs'],
    reference: ['reference', 'commercialName'],
  };
  const keys = aliases[field] ?? [field];
  return model.provenance.filter((p) => keys.includes(provenanceBaseField(p.field)));
}

/** Indica si el camp té un valor didàctic de reserva. */
export function isDidacticSpecField(model: CatalogEquipmentModel, field: string): boolean {
  return model.unknownFields.some((u) => provenanceBaseField(u.field) === field);
}

/** Dades clau per a la targeta del catàleg (D19): 2–3 xifres que identifiquen l'equip. */
export function keySpecChips(model: CatalogEquipmentModel): string[] {
  const rf = model.rfSpecs;
  const pwr = model.powerSpecs;
  const chips: string[] = [];
  switch (model.family) {
    case 'antenna':
      chips.push(rf.serviceBand ? SERVICE_BAND_SHORT[rf.serviceBand] : 'UHF TDT');
      if (rf.gainDbi !== undefined) chips.push(`${fmt(rf.gainDbi)} dBi`);
      if (rf.lteRejectionMhz) chips.push('LTE');
      break;
    case 'monocanal':
      chips.push(
        rf.serviceBand
          ? SERVICE_BAND_SHORT[rf.serviceBand]
          : rf.channelsSupported
            ? `C${rf.channelsSupported[0]}–${rf.channelsSupported[1]}`
            : 'UHF',
      );
      if (rf.nominalGainDb !== undefined) chips.push(`${fmt(rf.nominalGainDb)} dB`);
      if (rf.maxOutputDbuv !== undefined) chips.push(`${fmt(rf.maxOutputDbuv)} dBµV`);
      break;
    case 'broadband':
    case 'programmable':
      if (model.ports.some((port) => port.id === 'rf_in_sat2')) chips.push('2 × FI');
      if (rf.filterCount !== undefined) chips.push(`${rf.filterCount} filtres`);
      if (rf.nominalGainDb !== undefined) chips.push(`${fmt(rf.nominalGainDb)} dB`);
      if (rf.maxOutputDbuv !== undefined) chips.push(`${fmt(rf.maxOutputDbuv)} dBµV`);
      break;
    case 'passive': {
      const outs = model.ports.filter((p) => p.role === 'rf' && p.direction === 'out').length;
      if (rf.fixedAttenuationDb !== undefined) chips.push(`${fmt(rf.fixedAttenuationDb)} dB`);
      if (rf.variableAttenuationRangeDb)
        chips.push(`${fmt(rf.variableAttenuationRangeDb[0])}–${fmt(rf.variableAttenuationRangeDb[1])} dB`);
      if (model.subtype === 'filter_lte' && rf.lteRejectionMhz !== undefined) {
        chips.push(`≤ ${fmt(rf.lteRejectionMhz)} MHz`);
        if (rf.adjacentRejectionDb !== undefined) chips.push(`rebuig ${fmt(rf.adjacentRejectionDb)} dB`);
      }
      if (model.subtype?.startsWith('splitter_') || model.subtype === 'mixer_matv_sat') {
        chips.push(`${outs} sort.`);
        const loss = rf.splitterTapLossDb ?? rf.insertionLossDb;
        if (loss !== undefined) chips.push(`${fmt(loss)} dB`);
      }
      if (model.subtype === 'load_75ohm') chips.push('75 Ω');
      if (pwr?.dcPass) chips.push('pas CC');
      break;
    }
    case 'accessory_power':
      if (pwr?.supplyVoltageVdc !== undefined && pwr.maxOutputCurrentMa !== undefined)
        chips.push(`${fmt(pwr.supplyVoltageVdc)} V · ${fmt(pwr.maxOutputCurrentMa / 1000)} A`);
      if (model.rackSpec) chips.push(`${model.rackSpec.system} · ${model.rackSpec.slots} pos.`);
      break;
    case 'interconnect':
      if (rf.zBridgeFamily) chips.push(rf.zBridgeFamily);
      if (rf.bridgeInsertionLossDb !== undefined) chips.push(`${fmt(rf.bridgeInsertionLossDb)} dB/salt`);
      if (rf.coaxAttenuationDbPer100m) {
        const at694 = rf.coaxAttenuationDbPer100m.find((p) => p.freqMhz === 694);
        if (at694) chips.push(`${fmt(at694.dbPer100m)} dB/100 m @694`);
      }
      break;
    default:
      break;
  }
  return chips.slice(0, 3);
}
