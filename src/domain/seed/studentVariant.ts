import { sha256 } from '@noble/hashes/sha2.js';
import { bytesToHex, utf8ToBytes } from '@noble/hashes/utils.js';
import type { PracticeScenario, ScenarioMuxSignal } from '../../contracts';
import { roundToStep } from '../rf/rounding';

/**
 * Derives a deterministic effective seed from a practice's baseSeed and a student identifier.
 * Empty/whitespace student identifiers return `baseSeed` unchanged so base scenarios stay exact.
 */
export function deriveEffectiveSeed(baseSeed: string, studentId: string): string {
  const normalizedStudent = studentId.trim().toLowerCase().replace(/\s+/g, ' ');
  if (!normalizedStudent) {
    return baseSeed;
  }
  const digest = sha256(utf8ToBytes(`${baseSeed}:${normalizedStudent}`));
  const suffix = bytesToHex(digest).slice(0, 8);
  return `${baseSeed}-${suffix}`;
}

/**
 * Resolves scenario mux signal levels for a given `effectiveSeed`.
 * When `effectiveSeed === scenario.baseSeed`, mux levels remain unmodified.
 * For student-specific seeds, applies deterministic bounded perturbations in [-1.5, +1.5] dB
 * rounded to 0.1 dB per mux.
 */
export function resolveScenarioMuxes(
  scenario: PracticeScenario,
  effectiveSeed: string,
): ScenarioMuxSignal[] {
  if (!effectiveSeed || effectiveSeed === scenario.baseSeed) {
    return scenario.muxes.map((mux) => ({ ...mux }));
  }

  return scenario.muxes.map((mux) => {
    const digest = sha256(utf8ToBytes(`${effectiveSeed}:${mux.muxId}`));
    const word =
      ((digest[0] << 24) | (digest[1] << 16) | (digest[2] << 8) | digest[3]) >>> 0;
    // Bounded delta in [-1.5, +1.5] dB in 0.1 dB steps (31 discrete steps: -15..+15)
    const deltaDb = ((word % 31) - 15) / 10;

    return {
      ...mux,
      baseLevelDbuv:
        mux.baseLevelDbuv !== undefined
          ? roundToStep(mux.baseLevelDbuv + deltaDb, 0.1)
          : undefined,
      fieldStrengthDbuvm:
        mux.fieldStrengthDbuvm !== undefined
          ? roundToStep(mux.fieldStrengthDbuvm + deltaDb, 0.1)
          : undefined,
    };
  });
}
