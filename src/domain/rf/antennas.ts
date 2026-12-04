import type { CatalogEquipmentModel } from '../../contracts';

/**
 * Converts electric field strength E (dBµV/m) to terminal voltage V (dBµV)
 * on a matched 75 Ω load for an antenna of gain G (dBi) at frequency f (MHz):
 *   V_dBµV = E_dBµV/m + G_dBi - 20 * log10(f_MHz) + 31.53
 */
export function fieldStrengthToTerminalDbuv(
  fieldDbuvm: number,
  antennaGainDbi: number,
  freqMhz: number,
): number {
  if (!Number.isFinite(fieldDbuvm) || !Number.isFinite(antennaGainDbi)) {
    throw new Error('Field strength and antenna gain must be finite numbers.');
  }
  if (!Number.isFinite(freqMhz) || freqMhz <= 0) {
    throw new Error(`Invalid frequency in MHz: ${freqMhz}`);
  }
  return fieldDbuvm + antennaGainDbi - 20 * Math.log10(freqMhz) + 31.53;
}

/**
 * Resolves antenna gain (dBi) at a given frequency (MHz) using linear interpolation
 * over `gainByChannelMhz` when present, or falling back to `gainDbi`.
 */
export function getAntennaGainAtFreq(model: CatalogEquipmentModel, freqMhz: number): number {
  const table = model.rfSpecs.gainByChannelMhz;
  if (!table || table.length === 0) {
    return model.rfSpecs.gainDbi ?? 0;
  }

  const sorted = [...table].sort((a, b) => a.freqMhz - b.freqMhz);
  if (sorted.length === 1 || freqMhz <= sorted[0].freqMhz) {
    return sorted[0].gainDbi;
  }
  const last = sorted[sorted.length - 1];
  if (freqMhz >= last.freqMhz) {
    return last.gainDbi;
  }

  for (let i = 0; i < sorted.length - 1; i++) {
    const left = sorted[i];
    const right = sorted[i + 1];
    if (freqMhz >= left.freqMhz && freqMhz <= right.freqMhz) {
      if (right.freqMhz === left.freqMhz) return left.gainDbi;
      const ratio = (freqMhz - left.freqMhz) / (right.freqMhz - left.freqMhz);
      return left.gainDbi + ratio * (right.gainDbi - left.gainDbi);
    }
  }

  return model.rfSpecs.gainDbi ?? last.gainDbi;
}
