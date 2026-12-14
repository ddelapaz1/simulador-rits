import { sha256 } from '@noble/hashes/sha2.js';
import { utf8ToBytes } from '@noble/hashes/utils.js';
import {
  channelCenterFreqMhz,
  type OutletLossProfile,
  type PracticeScenario,
  type ScenarioMuxSignal,
  type ScenarioRequiredServices,
  type StatementConfig,
} from '../../contracts';
import { roundToStep } from '../rf/rounding';

export const MIN_UHF_CHANNELS = 4;
export const MAX_UHF_CHANNELS = 6;
export const MIN_TARGET_OUTPUT_DBUV = 80;
export const MAX_TARGET_OUTPUT_DBUV = 105;

/** Unambiguous 32-char uppercase alphabet (omits 0/O and 1/I to avoid transcription mistakes). */
const VARIANT_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

export const DEFAULT_STATEMENT_CONFIG: StatementConfig = {
  uhfChannelCount: 4,
  targetHeadendOutputDbuv: 96,
  requireFm: false,
  requireDab: false,
  satDishes: 0,
  variantKey: 'BASE',
};

export const DEFAULT_STATEMENT_CODE = encodeStatementCode(DEFAULT_STATEMENT_CONFIG);

const STATEMENT_CODE_REGEX =
  /^P1-([456])U(\d{2,3})-(F?)(D?)S([012])-(BASE|[2-9A-HJ-NP-Z]{4})$/;

const MUX_ID_POOL = ['RGE1', 'RGE2', 'MPE1', 'MPE2', 'MPE3', 'MPE4', 'MPE5', 'MAUT'] as const;

const BASE_EXTRA_MUXES: ReadonlyArray<{ muxId: string; channel: number; baseLevelDbuv: number }> = [
  { muxId: 'RGE2', channel: 31, baseLevelDbuv: 61.0 },
  { muxId: 'MPE3', channel: 41, baseLevelDbuv: 66.0 },
];

const CHANNEL_SUBBANDS: Record<4 | 5 | 6, ReadonlyArray<[number, number]>> = {
  4: [
    [21, 25],
    [28, 32],
    [35, 39],
    [42, 48],
  ],
  5: [
    [21, 24],
    [27, 30],
    [33, 36],
    [39, 42],
    [45, 48],
  ],
  6: [
    [21, 23],
    [26, 28],
    [31, 33],
    [36, 38],
    [41, 43],
    [46, 48],
  ],
};

function clampInt(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Math.round(val)));
}

function normalizeVariantKey(raw: string): string {
  const clean = raw.trim().toUpperCase();
  if (clean === 'BASE') return 'BASE';
  if (/^[2-9A-HJ-NP-Z]{4}$/.test(clean)) return clean;
  return 'BASE';
}

export function normalizeStatementConfig(input: Partial<StatementConfig>): StatementConfig {
  const rawCount = input.uhfChannelCount ?? DEFAULT_STATEMENT_CONFIG.uhfChannelCount;
  const uhfChannelCount = clampInt(rawCount, MIN_UHF_CHANNELS, MAX_UHF_CHANNELS) as 4 | 5 | 6;
  const targetHeadendOutputDbuv = clampInt(
    input.targetHeadendOutputDbuv ?? DEFAULT_STATEMENT_CONFIG.targetHeadendOutputDbuv,
    MIN_TARGET_OUTPUT_DBUV,
    MAX_TARGET_OUTPUT_DBUV,
  );
  const rawSat = input.satDishes ?? DEFAULT_STATEMENT_CONFIG.satDishes;
  const satDishes = clampInt(rawSat, 0, 2) as 0 | 1 | 2;
  const variantKey = normalizeVariantKey(input.variantKey ?? DEFAULT_STATEMENT_CONFIG.variantKey);

  return {
    uhfChannelCount,
    targetHeadendOutputDbuv,
    requireFm: Boolean(input.requireFm),
    requireDab: Boolean(input.requireDab),
    satDishes,
    variantKey,
  };
}

export function isDefaultStatementConfig(config: StatementConfig): boolean {
  return (
    config.uhfChannelCount === DEFAULT_STATEMENT_CONFIG.uhfChannelCount &&
    config.targetHeadendOutputDbuv === DEFAULT_STATEMENT_CONFIG.targetHeadendOutputDbuv &&
    config.requireFm === DEFAULT_STATEMENT_CONFIG.requireFm &&
    config.requireDab === DEFAULT_STATEMENT_CONFIG.requireDab &&
    config.satDishes === DEFAULT_STATEMENT_CONFIG.satDishes &&
    config.variantKey === DEFAULT_STATEMENT_CONFIG.variantKey
  );
}

/**
 * Encodes a StatementConfig into a short, human-readable, shareable statement code.
 * Example: `P1-5U92-FS1-4K7M` (5 UHF channels, 92 dBµV target, FM + 1 SAT dish, variant 4K7M).
 */
export function encodeStatementCode(config: StatementConfig): string {
  const norm = normalizeStatementConfig(config);
  const svc = `${norm.requireFm ? 'F' : ''}${norm.requireDab ? 'D' : ''}S${norm.satDishes}`;
  return `P1-${norm.uhfChannelCount}U${norm.targetHeadendOutputDbuv}-${svc}-${norm.variantKey}`;
}

/**
 * Decodes a statement code string into a validated StatementConfig, or returns null if invalid.
 * Case-insensitive and ignores surrounding whitespace.
 */
export function decodeStatementCode(rawCode: string): StatementConfig | null {
  if (typeof rawCode !== 'string') return null;
  const cleaned = rawCode.trim().toUpperCase().replace(/\s+/g, '');
  const match = STATEMENT_CODE_REGEX.exec(cleaned);
  if (!match) return null;

  const uhfChannelCount = Number(match[1]) as 4 | 5 | 6;
  const targetHeadendOutputDbuv = Number(match[2]);
  if (
    !Number.isInteger(targetHeadendOutputDbuv) ||
    targetHeadendOutputDbuv < MIN_TARGET_OUTPUT_DBUV ||
    targetHeadendOutputDbuv > MAX_TARGET_OUTPUT_DBUV
  ) {
    return null;
  }

  const requireFm = match[3] === 'F';
  const requireDab = match[4] === 'D';
  const satDishes = Number(match[5]) as 0 | 1 | 2;
  const variantKey = match[6];

  return {
    uhfChannelCount,
    targetHeadendOutputDbuv,
    requireFm,
    requireDab,
    satDishes,
    variantKey,
  };
}

function defaultRandomUnit(): number {
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const arr = new Uint32Array(1);
    crypto.getRandomValues(arr);
    return arr[0] / 0x100000000;
  }
  return Math.random();
}

/**
 * Generates a fresh randomized statement configuration (4–6 UHF channels, 80–105 dBµV target,
 * optional FM, DAB, and 0–2 satellite dishes, plus a 4-character deterministic variant key).
 */
export function generateRandomStatementConfig(rng: () => number = defaultRandomUnit): StatementConfig {
  const randInt = (min: number, max: number): number =>
    min + Math.floor(Math.min(0.999999999, Math.max(0, rng())) * (max - min + 1));

  const uhfChannelCount = randInt(MIN_UHF_CHANNELS, MAX_UHF_CHANNELS) as 4 | 5 | 6;
  const targetHeadendOutputDbuv = randInt(MIN_TARGET_OUTPUT_DBUV, MAX_TARGET_OUTPUT_DBUV);
  const requireFm = randInt(0, 1) === 1;
  const requireDab = randInt(0, 1) === 1;
  const satDishes = randInt(0, 2) as 0 | 1 | 2;

  let variantKey = 'BASE';
  while (variantKey === 'BASE') {
    let chars = '';
    for (let i = 0; i < 4; i += 1) {
      chars += VARIANT_ALPHABET[randInt(0, VARIANT_ALPHABET.length - 1)];
    }
    variantKey = chars;
  }

  return {
    uhfChannelCount,
    targetHeadendOutputDbuv,
    requireFm,
    requireDab,
    satDishes,
    variantKey,
  };
}

/** Deterministic uint32 stream derived from sha256(seed:index). */
function deterministicWord(seed: string, index: number): number {
  const digest = sha256(utf8ToBytes(`${seed}:${index}`));
  return ((digest[0] << 24) | (digest[1] << 16) | (digest[2] << 8) | digest[3]) >>> 0;
}

function buildSolvableLevelBounds(targetDbuv: number): [number, number] {
  // Keeps every mux comfortably solvable with standard 20..50 dB monocanals even with
  // 6 UHF + FM/DAB + 2×SAT FI passive losses (~12 dB) and ±1.5 dB student seed delta,
  // while staying well below 85 dBµV maxInputDbuv.
  const minLvl = Math.max(49, targetDbuv - 36);
  const maxLvl = Math.min(76, targetDbuv - 18);
  return [minLvl, Math.max(minLvl + 4, maxLvl)];
}

function buildStatementMuxes(
  baseScenario: PracticeScenario,
  config: StatementConfig,
): ScenarioMuxSignal[] {
  const target = config.targetHeadendOutputDbuv;
  const [minLvl, maxLvl] = buildSolvableLevelBounds(target);

  if (config.variantKey === 'BASE') {
    const rawMuxes: Array<{ muxId: string; channel: number; baseLevelDbuv: number }> = [
      ...baseScenario.muxes.map((m) => ({
        muxId: m.muxId,
        channel: m.channel,
        baseLevelDbuv: m.baseLevelDbuv ?? 60.0,
      })),
      ...BASE_EXTRA_MUXES.slice(0, Math.max(0, config.uhfChannelCount - baseScenario.muxes.length)),
    ].slice(0, config.uhfChannelCount);

    rawMuxes.sort((a, b) => a.channel - b.channel);

    // Preserve exact original base levels when target === 96; shift smoothly otherwise so monocanals stay in range
    const shiftDb = target === 96 ? 0 : roundToStep((target - 96) * 0.65, 0.5);

    return rawMuxes.map((m) => {
      const freqMhz = channelCenterFreqMhz(m.channel);
      const level =
        target === 96
          ? m.baseLevelDbuv
          : roundToStep(Math.min(maxLvl, Math.max(minLvl, m.baseLevelDbuv + shiftDb)), 0.5);
      return {
        muxId: m.muxId,
        label: `${m.muxId} (C${m.channel} · ${freqMhz} MHz)`,
        channel: m.channel,
        nature: 'COFDM-TV',
        baseLevelDbuv: level,
        targetHeadendOutputDbuv: target,
        toleranceDb: 1.5,
        mandatory: true,
      };
    });
  }

  const seedPrefix = `P1:${config.variantKey}`;
  const subbands = CHANNEL_SUBBANDS[config.uhfChannelCount];

  // Deterministic Fisher-Yates shuffle of authentic Spanish TDT mux IDs
  const pool = [...MUX_ID_POOL];
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const w = deterministicWord(seedPrefix, 100 + i);
    const j = w % (i + 1);
    const tmp = pool[i];
    pool[i] = pool[j];
    pool[j] = tmp;
  }
  const chosenMuxIds = pool.slice(0, config.uhfChannelCount);

  const halfDbSteps = Math.max(1, Math.round((maxLvl - minLvl) * 2));

  return subbands.map(([chMin, chMax], idx) => {
    const chWord = deterministicWord(seedPrefix, idx);
    const channel = chMin + (chWord % (chMax - chMin + 1));
    const freqMhz = channelCenterFreqMhz(channel);

    const lvlWord = deterministicWord(seedPrefix, 50 + idx);
    const level = roundToStep(minLvl + (lvlWord % (halfDbSteps + 1)) * 0.5, 0.5);
    const muxId = chosenMuxIds[idx];

    return {
      muxId,
      label: `${muxId} (C${channel} · ${freqMhz} MHz)`,
      channel,
      nature: 'COFDM-TV',
      baseLevelDbuv: level,
      targetHeadendOutputDbuv: target,
      toleranceDb: 1.5,
      mandatory: true,
    };
  });
}

function buildOutletLossProfiles(
  baseProfiles: OutletLossProfile[] | undefined,
  targetDbuv: number,
): OutletLossProfile[] | undefined {
  if (!baseProfiles || baseProfiles.length === 0) return baseProfiles;
  const delta = targetDbuv - 96;
  if (delta === 0) {
    return baseProfiles.map((p) => ({ ...p }));
  }
  return baseProfiles.map((p) => ({
    ...p,
    lossAt470MhzDb: roundToStep(Math.max(8, p.lossAt470MhzDb + delta), 0.1),
    lossAt694MhzDb: roundToStep(Math.max(10, p.lossAt694MhzDb + delta), 0.1),
  }));
}

function formatMuxListInline(muxes: ScenarioMuxSignal[]): string {
  const parts = muxes.map((m) => `${m.muxId} C${m.channel}`);
  if (parts.length <= 1) return parts[0] ?? '';
  return `${parts.slice(0, -1).join(', ')} i ${parts[parts.length - 1]}`;
}

function formatMuxListInlineEs(muxes: ScenarioMuxSignal[]): string {
  const parts = muxes.map((m) => `${m.muxId} C${m.channel}`);
  if (parts.length <= 1) return parts[0] ?? '';
  return `${parts.slice(0, -1).join(', ')} y ${parts[parts.length - 1]}`;
}

function formatTargetCa(target: number): string {
  return `${target.toFixed(1).replace('.', ',')} dBµV`;
}

function formatExtraServicesSentenceCa(services: ScenarioRequiredServices | undefined): string {
  if (!services) return '';
  const items: string[] = [];
  if (services.fm) items.push('ràdio FM (88–108 MHz)');
  if (services.dab) items.push('ràdio digital DAB (banda III, 174–230 MHz)');
  if (services.satDishes === 1) {
    items.push('1 antena parabòlica de FI satèl·lit (950–2150 MHz)');
  } else if (services.satDishes === 2) {
    items.push(
      '2 antenes parabòliques de FI satèl·lit (950–2150 MHz, distribuïdes de manera independent: cable 1 MATV + SAT1 i cable 2 MATV + SAT2)',
    );
  }
  if (items.length === 0) return '';
  const joined =
    items.length === 1
      ? items[0]
      : `${items.slice(0, -1).join(', ')} i ${items[items.length - 1]}`;
  return ` A més de la TDT UHF, l'enunciat exigeix captar i amplificar ${joined}.`;
}

function formatExtraServicesSentenceEs(services: ScenarioRequiredServices | undefined): string {
  if (!services) return '';
  const items: string[] = [];
  if (services.fm) items.push('radio FM (88–108 MHz)');
  if (services.dab) items.push('radio digital DAB (banda III, 174–230 MHz)');
  if (services.satDishes === 1) {
    items.push('1 antena parabólica de FI satélite (950–2150 MHz)');
  } else if (services.satDishes === 2) {
    items.push(
      '2 antenas parabólicas de FI satélite (950–2150 MHz, distribuidas de forma independiente: cable 1 MATV + SAT1 y cable 2 MATV + SAT2)',
    );
  }
  if (items.length === 0) return '';
  const joined =
    items.length === 1
      ? items[0]
      : `${items.slice(0, -1).join(', ')} y ${items[items.length - 1]}`;
  return ` Además de la TDT UHF, el enunciado exige captar y amplificar ${joined}.`;
}

function buildDynamicObjectivesCa(
  config: StatementConfig,
  muxes: ScenarioMuxSignal[],
  services: ScenarioRequiredServices | undefined,
): string[] {
  const targetStr = formatTargetCa(config.targetHeadendOutputDbuv);
  const objectives: string[] = [
    "Seleccionar una antena receptora UHF (C21–C48) i dimensionar el tram coaxial RG-6 fins a l'equip de capçalera.",
    `Amplificar els ${muxes.length} múltiplexs UHF obligatoris (${formatMuxListInline(muxes)}) amb amplificadors monocanal en cadena Z, central programable o amplificador adequat, amb terminacions de 75 Ω als ports lliures.`,
    "Garantir l'alimentació elèctrica de tots els equips actius sense sobrecàrrega de corrent i mantenir la xarxa de distribució duplicada (dos cables coaxials a la sortida del RITS).",
    `Ajustar cada canal per assolir la consigna de ${targetStr} (±1,5 dB) a la sortida troncal del RITS amb un desnivell màxim ≤ 3,0 dB entre canals.`,
  ];

  if (services?.fm) {
    objectives.push(
      'Captar i amplificar la banda de ràdio FM (88–108 MHz) fins als dos cables de sortida de la xarxa de distribució RITS.',
    );
  }
  if (services?.dab) {
    objectives.push(
      'Captar i amplificar la banda de ràdio digital DAB (banda III, 174–230 MHz) fins als dos cables de sortida de la xarxa de distribució RITS.',
    );
  }
  if (services?.satDishes === 1) {
    objectives.push(
      "Instal·lar 1 antena parabòlica (FI 950–2150 MHz), amplificar-ne el senyal de FI i barrejar-lo cap a la sortida de distribució del RITS.",
    );
  } else if (services?.satDishes === 2) {
    objectives.push(
      "Instal·lar 2 antenes parabòliques independents (FI 950–2150 MHz), amplificar totes dues i barrejar-les sense col·lisió als dos cables coaxials (cable 1 MATV + SAT1 i cable 2 MATV + SAT2).",
    );
  }

  objectives.push(
    "Verificar el compliment de la normativa ICT (RD 346/2011 i RD 250/2025) tant a la sortida de capçalera com a les preses d'usuari extrema i favorable (47–70 dBµV).",
  );
  return objectives;
}

/**
 * Builds a complete, deterministic PracticeScenario from a base scenario and StatementConfig.
 * When `config` equals `DEFAULT_STATEMENT_CONFIG`, returns `baseScenario` unchanged (plus its canonical code).
 */
export function buildScenarioFromStatementConfig(
  baseScenario: PracticeScenario,
  rawConfig: StatementConfig,
): PracticeScenario {
  const config = normalizeStatementConfig(rawConfig);
  const statementCode = encodeStatementCode(config);

  if (isDefaultStatementConfig(config)) {
    return {
      ...baseScenario,
      statementCode,
    };
  }

  const muxes = buildStatementMuxes(baseScenario, config);
  const outletLossProfiles = buildOutletLossProfiles(
    baseScenario.outletLossProfiles,
    config.targetHeadendOutputDbuv,
  );
  const requiredServices: ScenarioRequiredServices | undefined =
    config.requireFm || config.requireDab || config.satDishes > 0
      ? {
          fm: config.requireFm,
          dab: config.requireDab,
          satDishes: config.satDishes,
        }
      : undefined;

  const targetStr = formatTargetCa(config.targetHeadendOutputDbuv);
  const extraCa = formatExtraServicesSentenceCa(requiredServices);
  const extraEs = formatExtraServicesSentenceEs(requiredServices);

  const statementCa =
    `Dissenya, munta i ajusta la capçalera de RTV al RITS d'un edifici d'habitatges amb ${baseScenario.totalOutletsServed} preses d'usuari (RD 346/2011 i RD 250/2025, banda 470–694 MHz). ` +
    `Captaràs ${muxes.length} múltiplexs TDT obligatoris (${formatMuxListInline(muxes)}) amb terminacions de 75 Ω als ports lliures i alimentació adequada.${extraCa} ` +
    `Ajusta cada canal UHF per obtenir ${targetStr} (±1,5 dB) a la sortida troncal del RITS amb un desnivell màxim entre canals ≤ 3,0 dB i verifica que les preses més favorable i més desfavorable compleixin els marges reglamentaris (47–70 dBµV).`;

  const statementEs =
    `Diseña, monta y ajusta la cabecera de RTV en el RITS de un edificio de viviendas con ${baseScenario.totalOutletsServed} tomas de usuario (RD 346/2011 y RD 250/2025, banda 470–694 MHz). ` +
    `Captarás ${muxes.length} múltiples TDT obligatorios (${formatMuxListInlineEs(muxes)}) con terminaciones de 75 Ω en los puertos libres y alimentación adecuada.${extraEs} ` +
    `Ajusta cada canal UHF para obtener ${targetStr} (±1,5 dB) en la salida troncal del RITS con un desnivel máximo entre canales ≤ 3,0 dB y verifica que las tomas más favorable y más desfavorable cumplan los márgenes reglamentarios (47–70 dBµV).`;

  return {
    ...baseScenario,
    statementCa,
    statementEs,
    muxes,
    outletLossProfiles,
    requiredServices,
    statementCode,
    objectivesCa: buildDynamicObjectivesCa(config, muxes, requiredServices),
  };
}

/**
 * Resolves a base scenario with an optional statement code.
 * Unknown or empty codes gracefully fall back to the base scenario with `DEFAULT_STATEMENT_CODE`.
 */
export function resolveScenarioForStatementCode(
  baseScenario: PracticeScenario,
  statementCode?: string,
): PracticeScenario {
  if (!statementCode) {
    return {
      ...baseScenario,
      statementCode: DEFAULT_STATEMENT_CODE,
    };
  }
  const decoded = decodeStatementCode(statementCode);
  if (!decoded) {
    return {
      ...baseScenario,
      statementCode: DEFAULT_STATEMENT_CODE,
    };
  }
  return buildScenarioFromStatementConfig(baseScenario, decoded);
}

/** Extracts the active StatementConfig from a scenario or optional statement code. */
export function getStatementConfigFromCode(statementCode?: string): StatementConfig {
  if (!statementCode) return { ...DEFAULT_STATEMENT_CONFIG };
  return decodeStatementCode(statementCode) ?? { ...DEFAULT_STATEMENT_CONFIG };
}
