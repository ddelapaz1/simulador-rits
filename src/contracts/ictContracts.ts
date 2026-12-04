export type RuleStatus = 'compleix' | 'no_compleix' | 'no_avaluable' | 'no_aplica';

export type EvaluationLayer = 'scenario_objective' | 'equipment_operation' | 'ict_regulation';

export type RuleOperator = '<=' | '<' | '>=' | '>' | 'between' | 'boolean';

export interface EvaluatedRule {
  id: string;
  layer: EvaluationLayer;
  titleCa: string;
  status: RuleStatus;
  measuredValue: number | null;
  roundedValue: number | null;
  limitDisplay: string;
  unit: string;
  operator: RuleOperator;
  evaluationPointCa: string;
  channel?: number;
  muxId?: string;
  sourceCitation: string;
  causeCa?: string;
  isDidacticEstimate?: boolean;
}

export interface IctProfileRuleDef {
  id: string;
  titleCa: string;
  titleEs: string;
  source: string;
  section: string;
  validity: string;
  appliesWhen: string;
  magnitude: string;
  unit: string;
  evaluationPoint: 'headend_output' | 'user_outlet';
  operator: RuleOperator;
  value?: number;
  min?: number;
  max?: number;
  roundingStepDb: number;
}

export interface IctProfileVersion {
  id: string;
  nameCa: string;
  validFrom: string;
  validTo: string | null;
  roundingStepDb: number;
  rules: IctProfileRuleDef[];
  unevaluatedInPhase1: {
    id: string;
    parameterCa: string;
    limitDisplay: string;
    source: string;
    reasonCa: string;
  }[];
}

export interface ProjectVerificationSummary {
  profileId: string;
  profileVersion: string;
  globalApplicablePass: boolean;
  hasIncompleteMontage: boolean;
  counts: Record<RuleStatus, number>;
  rules: EvaluatedRule[];
  unevaluatedQualityParamsCa: string[];
}
