import {
  CATALOG_VERSION,
  DEFAULT_ICT_PROFILE_DATE,
  PROJECT_SCHEMA_VERSION,
  SUPPORTED_PROJECT_SCHEMA_VERSIONS,
  type CatalogEquipmentModel,
  type FaultSpec,
  type FaultType,
  type LinkType,
  type PlacedLink,
  type PlacedNode,
  type PracticeScenario,
  type ProjectDocument,
} from '../contracts';
import {
  decodeStatementCode,
  DEFAULT_STATEMENT_CODE,
  encodeStatementCode,
} from '../domain/seed/statementConfig';

export const AUTOSAVE_STORAGE_KEY = 'simulador-rits:active-project:v1';

const VALID_LINK_TYPES = new Set<LinkType>(['coax_rg6', 'bridge_z', 'direct_f', 'dc_power']);
const VALID_FAULT_TYPES = new Set<FaultType>([
  'faulty_connector',
  'cut_cable',
  'failed_module',
  'failed_psu',
  'faulty_z_bridge',
  'altered_config',
]);

export type ImportValidationResult =
  | { ok: true; project: ProjectDocument }
  | { ok: false; errors: string[] };

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function hasOwn(obj: object, key: string): boolean {
  return Object.prototype.hasOwnProperty.call(obj, key);
}

function getSafeStorage(explicit?: Storage): Storage | null {
  if (explicit) return explicit;
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function createEmptyProject(
  scenario: PracticeScenario,
  effectiveSeed: string,
  ictProfileId: string,
  student = { nameOrId: '', group: '' },
  statementCode?: string,
): ProjectDocument {
  const normalizedCode = statementCode
    ? (() => {
        const decoded = decodeStatementCode(statementCode);
        if (!decoded) return undefined;
        const canonical = encodeStatementCode(decoded);
        return canonical === DEFAULT_STATEMENT_CODE ? undefined : canonical;
      })()
    : undefined;

  return {
    schemaVersion: PROJECT_SCHEMA_VERSION,
    scenarioId: scenario.id,
    scenarioVersion: scenario.version,
    catalogVersion: CATALOG_VERSION,
    ictProfileId,
    statementDate: scenario.statementDate || DEFAULT_ICT_PROFILE_DATE,
    student: {
      nameOrId: student.nameOrId,
      group: student.group,
    },
    effectiveSeed,
    ...(normalizedCode ? { statementCode: normalizedCode } : {}),
    nodes: [],
    links: [],
    activeFaults: [],
    observations: '',
    actionLog: [],
    fingerprintSha256: '0'.repeat(64),
    updatedAt: new Date().toISOString(),
  };
}

export function validateImportedProjectJson(
  rawJson: string,
  catalogMap: Record<string, CatalogEquipmentModel>,
  scenariosById: Record<string, PracticeScenario>,
): ImportValidationResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return {
      ok: false,
      errors: ['El fitxer no conté un JSON vàlid.'],
    };
  }

  if (!isPlainObject(parsed)) {
    return {
      ok: false,
      errors: ['L’arrel del fitxer JSON ha de ser un objecte de projecte.'],
    };
  }

  const errors: string[] = [];

  if (
    typeof parsed.schemaVersion !== 'string' ||
    !SUPPORTED_PROJECT_SCHEMA_VERSIONS.includes(parsed.schemaVersion)
  ) {
    errors.push(
      `Versió d’esquema incompatible (${String(parsed.schemaVersion ?? 'absent')}; s’esperava ${PROJECT_SCHEMA_VERSION}).`,
    );
  }

  const scenarioId = parsed.scenarioId;
  if (typeof scenarioId !== 'string' || !hasOwn(scenariosById, scenarioId)) {
    errors.push(`Escenari desconegut o invàlid: "${String(scenarioId ?? '')}".`);
  }

  if (!Array.isArray(parsed.nodes)) {
    errors.push('El camp "nodes" ha de ser una llista vàlida d’equips.');
  }

  if (!Array.isArray(parsed.links)) {
    errors.push('El camp "links" ha de ser una llista vàlida d’enllaços.');
  }

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  const rawNodes = parsed.nodes as unknown[];
  const rawLinks = parsed.links as unknown[];
  const validatedNodes: PlacedNode[] = [];
  const nodeModelById = new Map<string, CatalogEquipmentModel>();
  const seenNodeIds = new Set<string>();

  rawNodes.forEach((rawNode, index) => {
    if (!isPlainObject(rawNode)) {
      errors.push(`L’element de node #${index + 1} té una estructura invàlida.`);
      return;
    }
    const id = rawNode.id;
    const modelId = rawNode.modelId;
    const pos = rawNode.position;
    const settings = rawNode.settings;

    if (typeof id !== 'string' || id.trim() === '') {
      errors.push(`El node #${index + 1} no té un identificador "id" vàlid.`);
      return;
    }
    if (seenNodeIds.has(id)) {
      errors.push(`Identificador de node duplicat: "${id}".`);
      return;
    }
    seenNodeIds.add(id);

    if (typeof modelId !== 'string' || modelId.trim() === '') {
      errors.push(`El node "${id}" no especifica cap "modelId".`);
      return;
    }

    const model = hasOwn(catalogMap, modelId) ? catalogMap[modelId] : undefined;
    if (!model) {
      errors.push(
        `Referència de catàleg inexistent al node "${id}": model "${modelId}" desconegut.`,
      );
    } else {
      nodeModelById.set(id, model);
    }

    if (!isPlainObject(pos) || !isFiniteNumber(pos.x) || !isFiniteNumber(pos.y)) {
      errors.push(`El node "${id}" té una posició { x, y } invàlida.`);
      return;
    }

    if (settings !== undefined && !isPlainObject(settings)) {
      errors.push(`El node "${id}" té un camp "settings" invàlid.`);
      return;
    }

    const cleanSettings: PlacedNode['settings'] = {};
    if (isPlainObject(settings)) {
      if (settings.channel !== undefined) {
        if (!isFiniteNumber(settings.channel)) {
          errors.push(`El node "${id}" té un canal invàlid.`);
        } else {
          cleanSettings.channel = settings.channel;
        }
      }
      if (settings.gainDb !== undefined) {
        if (!isFiniteNumber(settings.gainDb)) {
          errors.push(`El node "${id}" té un guany invàlid.`);
        } else {
          cleanSettings.gainDb = settings.gainDb;
        }
      }
      if (settings.targetOutputDbuv !== undefined) {
        if (!isFiniteNumber(settings.targetOutputDbuv)) {
          errors.push(`El node "${id}" té un nivell de sortida programat invàlid.`);
        } else {
          cleanSettings.targetOutputDbuv = settings.targetOutputDbuv;
        }
      }
      if (settings.attenuationDb !== undefined) {
        if (!isFiniteNumber(settings.attenuationDb)) {
          errors.push(`El node "${id}" té una atenuació invàlida.`);
        } else {
          cleanSettings.attenuationDb = settings.attenuationDb;
        }
      }
      if (typeof settings.label === 'string') {
        cleanSettings.label = settings.label;
      }
      if (settings.zInSwapped === true) cleanSettings.zInSwapped = true;
      if (settings.zOutSwapped === true) cleanSettings.zOutSwapped = true;
    }

    const rawMount = rawNode.mount;
    let cleanMount: PlacedNode['mount'];
    if (rawMount !== undefined) {
      if (
        !isPlainObject(rawMount) ||
        typeof rawMount.rackNodeId !== 'string' ||
        !isFiniteNumber(rawMount.slot) ||
        !Number.isInteger(rawMount.slot) ||
        rawMount.slot < 0
      ) {
        errors.push(`El node "${id}" té un muntatge en bastidor ("mount") invàlid.`);
      } else {
        cleanMount = { rackNodeId: rawMount.rackNodeId, slot: rawMount.slot };
      }
    }

    validatedNodes.push({
      id,
      modelId,
      position: { x: pos.x, y: pos.y },
      settings: cleanSettings,
      ...(cleanMount ? { mount: cleanMount } : {}),
    });
  });

  const validatedLinks: PlacedLink[] = [];
  const seenLinkIds = new Set<string>();

  rawLinks.forEach((rawLink, index) => {
    if (!isPlainObject(rawLink)) {
      errors.push(`L’element d’enllaç #${index + 1} té una estructura invàlida.`);
      return;
    }

    const {
      id,
      sourceNodeId,
      sourcePortId,
      targetNodeId,
      targetPortId,
      linkType,
      catalogModelId,
      lengthMeters,
    } = rawLink;

    if (typeof id !== 'string' || id.trim() === '') {
      errors.push(`L’enllaç #${index + 1} no té un identificador "id" vàlid.`);
      return;
    }
    if (seenLinkIds.has(id)) {
      errors.push(`Identificador d’enllaç duplicat: "${id}".`);
      return;
    }
    seenLinkIds.add(id);

    if (
      typeof sourceNodeId !== 'string' ||
      typeof sourcePortId !== 'string' ||
      typeof targetNodeId !== 'string' ||
      typeof targetPortId !== 'string'
    ) {
      errors.push(`L’enllaç "${id}" té extrems incomplets.`);
      return;
    }

    if (typeof linkType !== 'string' || !VALID_LINK_TYPES.has(linkType as LinkType)) {
      errors.push(`L’enllaç "${id}" té un "linkType" desconegut: "${String(linkType ?? '')}".`);
      return;
    }

    if (catalogModelId !== undefined) {
      if (typeof catalogModelId !== 'string' || !hasOwn(catalogMap, catalogModelId)) {
        errors.push(
          `Referència de catàleg inexistent a l’enllaç "${id}": model "${String(catalogModelId)}" desconegut.`,
        );
      }
    }

    if (lengthMeters !== undefined && (!isFiniteNumber(lengthMeters) || lengthMeters < 0)) {
      errors.push(`L’enllaç "${id}" té una longitud invàlida.`);
    }

    if (!seenNodeIds.has(sourceNodeId)) {
      errors.push(`L’enllaç "${id}" referencia un node origen inexistent ("${sourceNodeId}").`);
    } else {
      const srcModel = nodeModelById.get(sourceNodeId);
      if (srcModel && !srcModel.ports.some((p) => p.id === sourcePortId)) {
        errors.push(
          `L’enllaç "${id}" referencia un port origen inexistent ("${sourceNodeId}:${sourcePortId}").`,
        );
      }
    }

    if (!seenNodeIds.has(targetNodeId)) {
      errors.push(`L’enllaç "${id}" referencia un node destí inexistent ("${targetNodeId}").`);
    } else {
      const tgtModel = nodeModelById.get(targetNodeId);
      if (tgtModel && !tgtModel.ports.some((p) => p.id === targetPortId)) {
        errors.push(
          `L’enllaç "${id}" referencia un port destí inexistent ("${targetNodeId}:${targetPortId}").`,
        );
      }
    }

    validatedLinks.push({
      id,
      sourceNodeId,
      sourcePortId,
      targetNodeId,
      targetPortId,
      linkType: linkType as LinkType,
      ...(typeof catalogModelId === 'string' ? { catalogModelId } : {}),
      ...(isFiniteNumber(lengthMeters) ? { lengthMeters } : {}),
    });
  });

  const validatedFaults: FaultSpec[] = [];
  if (parsed.activeFaults !== undefined) {
    if (!Array.isArray(parsed.activeFaults)) {
      errors.push('El camp "activeFaults" ha de ser una llista d’avaries vàlida.');
    } else {
      parsed.activeFaults.forEach((rawFault, index) => {
        if (!isPlainObject(rawFault)) {
          errors.push(`L’element d’avaria #${index + 1} té una estructura invàlida.`);
          return;
        }
        const {
          id,
          type,
          targetNodeId,
          targetLinkId,
          targetPortId,
          extraLossDb,
          forcedGainDb,
          forcedChannel,
          descriptionCa,
        } = rawFault;

        if (typeof id !== 'string' || id.trim() === '') {
          errors.push(`L’avaria #${index + 1} no té un identificador "id" vàlid.`);
          return;
        }
        if (typeof type !== 'string' || !VALID_FAULT_TYPES.has(type as FaultType)) {
          errors.push(`L’avaria "${id}" té un tipus desconegut: "${String(type ?? '')}".`);
          return;
        }
        for (const [field, val] of [
          ['targetNodeId', targetNodeId],
          ['targetLinkId', targetLinkId],
          ['targetPortId', targetPortId],
          ['descriptionCa', descriptionCa],
        ] as const) {
          if (val !== undefined && typeof val !== 'string') {
            errors.push(`L’avaria "${id}" té un camp "${field}" invàlid.`);
          }
        }
        for (const [field, val] of [
          ['extraLossDb', extraLossDb],
          ['forcedGainDb', forcedGainDb],
          ['forcedChannel', forcedChannel],
        ] as const) {
          if (val !== undefined && !isFiniteNumber(val)) {
            errors.push(`L’avaria "${id}" té un valor numèric "${field}" invàlid.`);
          }
        }

        validatedFaults.push({
          id,
          type: type as FaultType,
          ...(typeof targetNodeId === 'string' ? { targetNodeId } : {}),
          ...(typeof targetLinkId === 'string' ? { targetLinkId } : {}),
          ...(typeof targetPortId === 'string' ? { targetPortId } : {}),
          ...(isFiniteNumber(extraLossDb) ? { extraLossDb } : {}),
          ...(isFiniteNumber(forcedGainDb) ? { forcedGainDb } : {}),
          ...(isFiniteNumber(forcedChannel) ? { forcedChannel } : {}),
          ...(typeof descriptionCa === 'string' ? { descriptionCa } : {}),
        });
      });
    }
  }

  let validatedStatementCode: string | undefined;
  if (parsed.statementCode !== undefined) {
    if (typeof parsed.statementCode !== 'string') {
      errors.push('El camp "statementCode" ha de ser un codi d’enunciat vàlid.');
    } else {
      const decoded = decodeStatementCode(parsed.statementCode);
      if (!decoded) {
        errors.push(`Codi d’enunciat desconegut o invàlid: "${parsed.statementCode}".`);
      } else {
        const canonical = encodeStatementCode(decoded);
        validatedStatementCode = canonical === DEFAULT_STATEMENT_CODE ? undefined : canonical;
      }
    }
  }

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  const scenario = scenariosById[scenarioId as string];
  const rawStudent = isPlainObject(parsed.student) ? parsed.student : {};
  const rawActionLog = Array.isArray(parsed.actionLog) ? parsed.actionLog : [];
  const safeActionLog = rawActionLog.filter(
    (entry): entry is ProjectDocument['actionLog'][number] =>
      isPlainObject(entry) &&
      typeof entry.id === 'string' &&
      typeof entry.timestamp === 'string' &&
      typeof entry.type === 'string' &&
      typeof entry.summaryCa === 'string',
  );

  const project: ProjectDocument = {
    schemaVersion: PROJECT_SCHEMA_VERSION,
    scenarioId: scenario.id,
    scenarioVersion:
      typeof parsed.scenarioVersion === 'string' ? parsed.scenarioVersion : scenario.version,
    catalogVersion:
      typeof parsed.catalogVersion === 'string' ? parsed.catalogVersion : CATALOG_VERSION,
    ictProfileId:
      typeof parsed.ictProfileId === 'string' ? parsed.ictProfileId : 'ict-rd346-2025-vigente',
    statementDate:
      typeof parsed.statementDate === 'string'
        ? parsed.statementDate
        : scenario.statementDate || DEFAULT_ICT_PROFILE_DATE,
    student: {
      nameOrId: typeof rawStudent.nameOrId === 'string' ? rawStudent.nameOrId : '',
      group: typeof rawStudent.group === 'string' ? rawStudent.group : '',
    },
    effectiveSeed: typeof parsed.effectiveSeed === 'string' ? parsed.effectiveSeed : '',
    ...(validatedStatementCode ? { statementCode: validatedStatementCode } : {}),
    nodes: validatedNodes,
    links: validatedLinks,
    activeFaults: validatedFaults,
    observations: typeof parsed.observations === 'string' ? parsed.observations : '',
    ...(isPlainObject(parsed.faultReport)
      ? {
          faultReport: {
            symptoms:
              typeof parsed.faultReport.symptoms === 'string' ? parsed.faultReport.symptoms : '',
            hypothesis:
              typeof parsed.faultReport.hypothesis === 'string' ? parsed.faultReport.hypothesis : '',
            locatedElementId:
              typeof parsed.faultReport.locatedElementId === 'string'
                ? parsed.faultReport.locatedElementId
                : '',
          },
        }
      : {}),
    actionLog: safeActionLog,
    fingerprintSha256:
      typeof parsed.fingerprintSha256 === 'string' ? parsed.fingerprintSha256 : '0'.repeat(64),
    updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
  };

  return { ok: true, project };
}

export function saveActiveProject(project: ProjectDocument, explicitStorage?: Storage): void {
  const storage = getSafeStorage(explicitStorage);
  if (!storage) return;
  try {
    storage.setItem(AUTOSAVE_STORAGE_KEY, JSON.stringify(project));
  } catch {
    // Ignore storage quota / private mode failures gracefully
  }
}

export function loadActiveProject(
  catalogMap: Record<string, CatalogEquipmentModel>,
  scenariosById: Record<string, PracticeScenario>,
  explicitStorage?: Storage,
): { project: ProjectDocument | null; error: string | null } {
  const storage = getSafeStorage(explicitStorage);
  if (!storage) return { project: null, error: null };

  let raw: string | null = null;
  try {
    raw = storage.getItem(AUTOSAVE_STORAGE_KEY);
  } catch {
    return { project: null, error: null };
  }

  if (!raw) return { project: null, error: null };

  const validation = validateImportedProjectJson(raw, catalogMap, scenariosById);
  if (!validation.ok) {
    return {
      project: null,
      error: validation.errors.join(' '),
    };
  }
  return { project: validation.project, error: null };
}

export function clearActiveProject(explicitStorage?: Storage): void {
  const storage = getSafeStorage(explicitStorage);
  if (!storage) return;
  try {
    storage.removeItem(AUTOSAVE_STORAGE_KEY);
  } catch {
    // Ignore errors
  }
}

export function buildExportFilename(project: ProjectDocument, ext: 'json' | 'pdf'): string {
  const seedSlug = (project.effectiveSeed || project.scenarioId || 'rits')
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return `simulador-rits-${seedSlug || 'projecte'}.${ext}`;
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadProjectJson(project: ProjectDocument): void {
  const json = JSON.stringify(project, null, 2);
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
  triggerBlobDownload(blob, buildExportFilename(project, 'json'));
}
