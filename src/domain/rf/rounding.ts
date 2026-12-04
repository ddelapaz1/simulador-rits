/**
 * Rounds a floating-point dB/dBµV value to the requested step (default 0.1 dB).
 * Uses symmetric half-up rounding to avoid binary float artifacts such as 1.15 -> 1.1.
 */
export function roundToStep(value: number, step = 0.1): number {
  if (!Number.isFinite(value)) return value;
  if (!Number.isFinite(step) || step <= 0) return value;
  if (Math.abs(value) < 1e-12) return 0;

  const inv = 1 / step;
  const isCleanDecimalStep = Math.abs(inv - Math.round(inv)) < 1e-9;
  if (isCleanDecimalStep) {
    const factor = Math.round(inv);
    const decimals = Math.max(0, Math.round(Math.log10(factor)));
    const sign = value < 0 ? -1 : 1;
    const roundedAbs = Math.round((Math.abs(value) + 1e-12) * factor) / factor;
    const clean = Number((sign * roundedAbs).toFixed(decimals));
    return Object.is(clean, -0) ? 0 : clean;
  }

  const sign = value < 0 ? -1 : 1;
  const rounded = sign * Math.round(Math.abs(value) / step + 1e-12) * step;
  const clean = Number(rounded.toFixed(6));
  return Object.is(clean, -0) ? 0 : clean;
}

/**
 * Computes aggregate RF power in dBµV at constant 75 Ω impedance:
 *   L_total = 10 * log10(sum(10^(L_i / 10)))
 */
export function aggregatePowerDbuv(levelsDbuv: number[]): number | null {
  const valid = levelsDbuv.filter((lvl) => Number.isFinite(lvl));
  if (valid.length === 0) return null;

  let linearSum = 0;
  for (const level of valid) {
    linearSum += 10 ** (level / 10);
  }
  if (linearSum <= 0 || !Number.isFinite(linearSum)) return null;
  return 10 * Math.log10(linearSum);
}
