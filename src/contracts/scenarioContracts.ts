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
  allowedFamilies: string[];
  curriculumCriteriaIds: string[];
  objectivesCa: string[];
}
