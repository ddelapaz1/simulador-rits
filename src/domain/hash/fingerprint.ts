import { sha256 } from '@noble/hashes/sha2.js';
import { bytesToHex, utf8ToBytes } from '@noble/hashes/utils.js';
import type {
  PracticeScenario,
  ProjectDocument,
  ProjectVerificationSummary,
  SimulationResult,
} from '../../contracts';

function normalizeForCanonicalJson(value: unknown): unknown {
  if (value === null || value === undefined) {
    return null;
  }
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return null;
    return Object.is(value, -0) ? 0 : value;
  }
  if (typeof value === 'boolean' || typeof value === 'string') {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => normalizeForCanonicalJson(item));
  }
  if (typeof value === 'object') {
    const record = value as Record<string, unknown>;
    const sortedKeys = Object.keys(record).sort();
    const sortedObj: Record<string, unknown> = {};
    for (const key of sortedKeys) {
      const propVal = record[key];
      if (propVal !== undefined) {
        sortedObj[key] = normalizeForCanonicalJson(propVal);
      }
    }
    return sortedObj;
  }
  return null;
}

/**
 * Produces deterministic canonical JSON with recursively sorted object keys
 * and preserved array order.
 */
export function canonicalJsonStringify(value: unknown): string {
  return JSON.stringify(normalizeForCanonicalJson(value));
}

export interface FingerprintBundleInput {
  project: ProjectDocument;
  [key: string]: unknown;
}

function isProjectDocument(
  input: ProjectDocument | FingerprintBundleInput,
): input is ProjectDocument {
  return 'nodes' in input && 'links' in input && 'schemaVersion' in input;
}

/**
 * Computes a reproducible SHA-256 hex fingerprint over a `ProjectDocument`
 * (excluding `fingerprintSha256` itself) or a `{ project, ... }` evaluation bundle.
 */
export function computeProjectFingerprint(
  input: ProjectDocument | FingerprintBundleInput,
  extraContext?: unknown,
): string {
  let basePayload: unknown;
  if (isProjectDocument(input)) {
    const { fingerprintSha256: _ignored, ...rest } = input;
    basePayload = rest;
  } else {
    const { fingerprintSha256: _ignored, ...restProject } = input.project;
    basePayload = { ...input, project: restProject };
  }
  const payload =
    extraContext !== undefined
      ? isProjectDocument(input)
        ? { project: basePayload, extra: extraContext }
        : { ...(basePayload as Record<string, unknown>), extra: extraContext }
      : basePayload;
  const canonical = canonicalJsonStringify(payload);
  return bytesToHex(sha256(utf8ToBytes(canonical)));
}

/**
 * Verifies whether a `ProjectDocument`'s stored `fingerprintSha256` matches
 * its current canonical content.
 */
export function verifyProjectFingerprint(
  project: ProjectDocument,
  extraContext?: unknown,
): boolean {
  if (!project.fingerprintSha256 || !/^[0-9a-f]{64}$/i.test(project.fingerprintSha256)) {
    return false;
  }
  return computeProjectFingerprint(project, extraContext) === project.fingerprintSha256.toLowerCase();
}

/**
 * Computes the official SHA-256 fingerprint over the canonical ProjectDocument
 * together with simulation results and frozen scenario, catalog, and ICT profile versions.
 */
export function computeEvaluatedProjectFingerprint(args: {
  project: ProjectDocument;
  scenario: PracticeScenario;
  simulation: SimulationResult;
  verification: ProjectVerificationSummary;
}): string {
  return computeProjectFingerprint({
    project: args.project,
    scenarioVersion: args.scenario.version,
    catalogVersion: args.project.catalogVersion,
    ictProfileId: args.verification.profileId,
    ictProfileVersion: args.verification.profileVersion,
    simulation: args.simulation,
    verification: args.verification,
  });
}

/**
 * Verifies whether a `ProjectDocument`'s stored `fingerprintSha256` matches its
 * evaluated bundle (`computeEvaluatedProjectFingerprint`).
 */
export function verifyEvaluatedProjectFingerprint(args: {
  project: ProjectDocument;
  scenario: PracticeScenario;
  simulation: SimulationResult;
  verification: ProjectVerificationSummary;
}): boolean {
  const fp = args.project.fingerprintSha256;
  if (!fp || !/^[0-9a-f]{64}$/i.test(fp)) {
    return false;
  }
  return computeEvaluatedProjectFingerprint(args) === fp.toLowerCase();
}
