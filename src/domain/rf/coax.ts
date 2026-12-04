import type { CatalogEquipmentModel } from '../../contracts';

const DIDACTIC_RG6_CURVE: { freqMhz: number; dbPer100m: number }[] = [
  { freqMhz: 470, dbPer100m: 15.0 },
  { freqMhz: 694, dbPer100m: 18.5 },
  { freqMhz: 862, dbPer100m: 20.5 },
];

function interpolateCurve(
  curve: { freqMhz: number; dbPer100m: number }[],
  freqMhz: number,
): number {
  const sorted = [...curve].sort((a, b) => a.freqMhz - b.freqMhz);
  if (sorted.length === 1 || freqMhz <= sorted[0].freqMhz) {
    return sorted[0].dbPer100m;
  }
  const last = sorted[sorted.length - 1];
  if (freqMhz >= last.freqMhz) {
    return last.dbPer100m;
  }
  for (let i = 0; i < sorted.length - 1; i++) {
    const left = sorted[i];
    const right = sorted[i + 1];
    if (freqMhz >= left.freqMhz && freqMhz <= right.freqMhz) {
      if (right.freqMhz === left.freqMhz) return left.dbPer100m;
      const ratio = (freqMhz - left.freqMhz) / (right.freqMhz - left.freqMhz);
      return left.dbPer100m + ratio * (right.dbPer100m - left.dbPer100m);
    }
  }
  return last.dbPer100m;
}

/**
 * Returns coaxial attenuation in dB/100m at `freqMhz` via linear interpolation.
 */
export function getCoaxAttenuationPer100m(
  model: CatalogEquipmentModel | undefined,
  freqMhz: number,
): { dbPer100m: number; isDidacticEstimate: boolean } {
  const curve = model?.rfSpecs.coaxAttenuationDbPer100m;
  if (!curve || curve.length === 0) {
    return {
      dbPer100m: interpolateCurve(DIDACTIC_RG6_CURVE, freqMhz),
      isDidacticEstimate: true,
    };
  }
  return {
    dbPer100m: interpolateCurve(curve, freqMhz),
    isDidacticEstimate: model?.unknownFields.some((u) => u.field === 'coaxAttenuationDbPer100m') ?? false,
  };
}

/**
 * Computes total coaxial attenuation in dB for a cable of `lengthMeters` at `freqMhz`.
 */
export function computeCoaxLossDb(
  model: CatalogEquipmentModel | undefined,
  freqMhz: number,
  lengthMeters = 0,
): { lossDb: number; isDidacticEstimate: boolean } {
  if (!Number.isFinite(lengthMeters) || lengthMeters <= 0) {
    return { lossDb: 0, isDidacticEstimate: false };
  }
  const { dbPer100m, isDidacticEstimate } = getCoaxAttenuationPer100m(model, freqMhz);
  return {
    lossDb: dbPer100m * (lengthMeters / 100),
    isDidacticEstimate,
  };
}
