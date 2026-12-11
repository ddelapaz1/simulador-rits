import type { LinkType } from './catalogContracts';

export type SignalNature = 'COFDM-TV' | 'COFDM-256QAM-TV' | 'LTE-SYNTHETIC';

export function channelCenterFreqMhz(channel: number): number {
  return 474 + 8 * (channel - 21);
}

export interface SignalTraceStep {
  stageNodeId?: string;
  stageLabel: string;
  deltaDb: number;
  levelAfterDbuv: number;
  isDidacticEstimate?: boolean;
  note?: string;
}

export type OverloadFlag =
  | 'input_overload'
  | 'output_overload'
  | 'unpowered'
  | 'psu_overcurrent'
  | 'channel_collision'
  | 'fault_affected';

export interface ChannelSample {
  muxId: string;
  channel: number;
  frequencyMhz: number;
  nature: SignalNature;
  levelDbuv: number | null;
  reliable: boolean;
  absentReason?: string;
  overloadFlags: OverloadFlag[];
  trace: SignalTraceStep[];
}

export interface MeasurementPointResult {
  pointId: string;
  nodeId?: string;
  portId?: string;
  linkId?: string;
  kind:
    | 'antenna_out'
    | 'before_attenuator'
    | 'after_attenuator'
    | 'equipment_port'
    | 'headend_output'
    | 'outlet_estimate';
  labelCa: string;
  channels: ChannelSample[];
  aggregatePowerDbuv: number | null;
}

export type FaultType =
  | 'faulty_connector'
  | 'cut_cable'
  | 'failed_module'
  | 'failed_psu'
  | 'faulty_z_bridge'
  | 'altered_config';

export interface FaultSpec {
  id: string;
  type: FaultType;
  targetNodeId?: string;
  targetLinkId?: string;
  targetPortId?: string;
  extraLossDb?: number;
  forcedGainDb?: number;
  forcedChannel?: number;
  descriptionCa?: string;
}

export interface WiringDiagnostic {
  id: string;
  severity: 'error' | 'warning';
  code:
    | 'incompatible_connector_or_z'
    | 'rf_dc_cross'
    | 'port_occupied'
    | 'rf_loop'
    | 'unterminated_75ohm'
    | 'missing_antenna'
    | 'missing_rits_output'
    | 'disconnected_path'
    | 'not_mounted'
    | 'psu_parallel'
    | 'band_mismatch'
    | 'missing_second_cable';
  nodeId?: string;
  portId?: string;
  linkId?: string;
  messageCa: string;
}

export interface EquipmentDiagnostic {
  nodeId: string;
  modelId: string;
  code:
    | 'unpowered'
    | 'psu_overcurrent'
    | 'input_overload'
    | 'output_overload'
    | 'channel_collision'
    | 'invalid_setting';
  severity: 'error' | 'warning';
  channel?: number;
  measuredValue?: number;
  limitValue?: number;
  isDidacticLimit?: boolean;
  messageCa: string;
}

export interface PsuLoadSummary {
  psuNodeId: string;
  psuModelId: string;
  maxOutputCurrentMa: number;
  totalLoadMa: number;
  overloaded: boolean;
  failedByFault: boolean;
  fedNodeIds: string[];
}

export interface OutletEstimateResult {
  outletId: string;
  labelCa: string;
  channels: ChannelSample[];
}

export interface LinkValidationResult {
  valid: boolean;
  errorCode?:
    | 'self_loop'
    | 'rf_dc_cross'
    | 'direction_mismatch'
    | 'incompatible_connector_or_z'
    | 'port_occupied'
    | 'rf_loop'
    | 'not_adjacent';
  messageCa?: string;
}

export interface ProgrammableFilterConfig {
  /** 1-based filter index assigned automatically by CAG (F1, F2, ...) */
  filterIndex: number;
  nodeId: string;
  inputPortId: string;
  muxId: string;
  channel: number;
  frequencyMhz: number;
  inputLevelDbuv: number;
  gainDb: number;
  outputLevelDbuv: number;
  targetOutputDbuv: number;
  clamped: 'none' | 'max_gain' | 'min_gain';
}

export interface SimulationResult {
  effectiveSeed: string;
  measurementPoints: Record<string, MeasurementPointResult>;
  wiringErrors: WiringDiagnostic[];
  equipmentDiagnostics: EquipmentDiagnostic[];
  powerSummary: PsuLoadSummary[];
  outletEstimates: OutletEstimateResult[];
  headendOutputPointId: string | null;
  /** Filtres digitals creats automàticament per CAG a cada central programable (clau = nodeId) */
  programmableFilters?: Record<string, ProgrammableFilterConfig[]>;
}

export interface LinkInput {
  id: string;
  sourceNodeId: string;
  sourcePortId: string;
  targetNodeId: string;
  targetPortId: string;
  linkType: LinkType;
  catalogModelId?: string;
  lengthMeters?: number;
}
