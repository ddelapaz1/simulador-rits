import type { SignalNature } from './rfContracts';

export interface ScenarioMuxSignal {
  muxId: string;
  label: string;
  channel: number;
  nature: SignalNature;
  /** Terminal voltage (dBµV) on the declared reference antenna */
  baseLevelDbuv?: number;
  /** Optional field strength (dBµV/m) for alternative field-based input */
  fieldStrengthDbuvm?: number;
  /** Target output level at headend exit (dBµV) */
  targetHeadendOutputDbuv: number;
  toleranceDb: number;
  mandatory: boolean;
}

export interface OutletLossProfile {
  outletId: string;
  labelCa: string;
  lossAt470MhzDb: number;
  lossAt694MhzDb: number;
}

export interface ScenarioRequiredServices {
  /** Whether FM radio (88–108 MHz) must be captured and amplified */
  fm: boolean;
  /** Whether DAB radio (band III, 174–230 MHz) must be captured and amplified */
  dab: boolean;
  /** Number of satellite dishes (FI 950–2150 MHz) to capture and amplify: 0, 1 or 2 */
  satDishes: 0 | 1 | 2;
}

export interface StatementConfig {
  /** Number of UHF TDT multiplex channels (4..6) */
  uhfChannelCount: 4 | 5 | 6;
  /** Target output level at the RITS headend output (80..105 dBµV) */
  targetHeadendOutputDbuv: number;
  /** Require FM radio capture and amplification */
  requireFm: boolean;
  /** Require DAB radio (BIII) capture and amplification */
  requireDab: boolean;
  /** Require 0, 1, or 2 satellite dishes (FI SAT) captured and amplified */
  satDishes: 0 | 1 | 2;
  /** Deterministic variant key ('BASE' for default channels, or 4-char unambiguous code) */
  variantKey: string;
}

export interface PracticeScenario {
  id: string;
  version: string;
  phase: 1 | 2 | 3;
  titleCa: string;
  titleEs: string;
  statementCa: string;
  statementEs: string;
  statementDate: string;
  baseSeed: string;
  referenceAntennaGainDbi: number;
  totalOutletsServed: number;
  muxes: ScenarioMuxSignal[];
  outletLossProfiles?: OutletLossProfile[];
  /** Optional design equalization tilt across UHF band (dB) */
  plannedEqualizationTiltDb?: number;
  /** Optional additional non-TDT services required by the statement */
  requiredServices?: ScenarioRequiredServices;
  /** Optional canonical shareable code identifying this statement configuration */
  statementCode?: string;
  allowedFamilies: string[];
  curriculumCriteriaIds: string[];
  objectivesCa: string[];
}
