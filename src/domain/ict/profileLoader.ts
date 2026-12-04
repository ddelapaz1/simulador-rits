import yaml from 'yaml';
import type { IctProfileVersion } from '../../contracts';

interface RawPerfilIctFile {
  schemaVersion: string;
  defaultProfileId: string;
  profiles: IctProfileVersion[];
}

function readDefaultPerfilIctYaml(): string {
  try {
    const matched = import.meta.glob<string>('../../../reglas/perfil-ict.yaml', {
      query: '?raw',
      import: 'default',
      eager: true,
    });
    const content = Object.values(matched)[0];
    if (typeof content === 'string' && content.length > 0) {
      return content;
    }
  } catch {
    // Non-Vite Node runtime (e.g., tsx scripts): fall back to Node builtin fs below.
  }

  const getBuiltinModule = (
    process as unknown as {
      getBuiltinModule?: (
        id: string,
      ) => { readFileSync: (url: URL, enc: string) => string } | undefined;
    }
  ).getBuiltinModule;
  const fs = getBuiltinModule?.('node:fs');
  if (fs) {
    return fs.readFileSync(new URL('../../../reglas/perfil-ict.yaml', import.meta.url), 'utf8');
  }
  throw new Error('Cannot load reglas/perfil-ict.yaml in current runtime environment.');
}

let cachedProfiles: IctProfileVersion[] | null = null;

/**
 * Parses a YAML document matching the `reglas/perfil-ict.yaml` schema.
 */
export function parseIctProfilesYaml(yamlText: string): IctProfileVersion[] {
  const parsed = yaml.parse(yamlText) as RawPerfilIctFile | null;
  if (!parsed || !Array.isArray(parsed.profiles) || parsed.profiles.length === 0) {
    throw new Error('Invalid ICT profile YAML: missing non-empty `profiles` array.');
  }
  return parsed.profiles;
}

/**
 * Loads all versioned ICT regulatory profiles from `reglas/perfil-ict.yaml`.
 */
export function loadAllIctProfiles(yamlText?: string): IctProfileVersion[] {
  if (yamlText !== undefined) {
    return parseIctProfilesYaml(yamlText);
  }
  if (!cachedProfiles) {
    cachedProfiles = parseIctProfilesYaml(readDefaultPerfilIctYaml());
  }
  return cachedProfiles;
}

/**
 * Finds an ICT profile by exact `id`.
 */
export function loadIctProfileById(profileId: string, yamlText?: string): IctProfileVersion {
  const profiles = loadAllIctProfiles(yamlText);
  const found = profiles.find((p) => p.id === profileId);
  if (!found) {
    throw new Error(`Unknown ICT profile id: "${profileId}".`);
  }
  return found;
}

/**
 * Selects the active ICT profile for an ISO date (`YYYY-MM-DD`).
 * For `2026-12-04`, returns `ict-rd346-2025-vigente` (2025-03-27..2027-02-05).
 * From `2027-02-06` onward, returns `ict-rd346-2027-rd958`.
 */
export function loadIctProfileForDate(isoDate: string, yamlText?: string): IctProfileVersion {
  const normalizedDate = isoDate.slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(normalizedDate)) {
    throw new Error(`Invalid ISO date for ICT profile selection: "${isoDate}".`);
  }

  const profiles = loadAllIctProfiles(yamlText);
  const match = profiles.find((p) => {
    const afterStart = normalizedDate >= p.validFrom;
    const beforeEnd = p.validTo === null || normalizedDate <= p.validTo;
    return afterStart && beforeEnd;
  });

  if (!match) {
    throw new Error(`No ICT profile covers date "${normalizedDate}".`);
  }
  return match;
}
