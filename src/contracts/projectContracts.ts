import type { LinkType } from './catalogContracts';
import type { FaultSpec } from './rfContracts';

export interface NodeSettings {
  /** Selected UHF channel (21..48) for monocanal modules */
  channel?: number;
  /** Configured gain in dB (or attenuation reduction) */
  gainDb?: number;
  /** Nivell de sortida programat per CAG en dBµV (centrals programables) */
  targetOutputDbuv?: number;
  /** Configured attenuation in dB for variable attenuators */
  attenuationDb?: number;
  /** Optional custom label */
  label?: string;
  /**
   * Mòduls amb bus Z: connectors d'entrada (o de sortida) intercanviats físicament.
   * Permet muntar els ponts Z en l'altra diagonal (pont «girat») sense canviar
   * el sentit lògic del senyal.
   */
  zInSwapped?: boolean;
  zOutSwapped?: boolean;
}

export interface RackMount {
  /** Identificador del node bastidor on està muntat l'equip. */
  rackNodeId: string;
  /** Primera posició (0..slots-1) que ocupa l'equip al bastidor. */
  slot: number;
}

export interface PlacedNode {
  id: string;
  modelId: string;
  /** Posició absoluta al llenç (per als equips muntats es deriva del bastidor i la posició). */
  position: { x: number; y: number };
  settings: NodeSettings;
  /** Present si l'equip està muntat en un bastidor. */
  mount?: RackMount;
}

export interface PlacedLink {
  id: string;
  sourceNodeId: string;
  sourcePortId: string;
  targetNodeId: string;
  targetPortId: string;
  linkType: LinkType;
  catalogModelId?: string;
  lengthMeters?: number;
}

export type ActionLogType =
  | 'equipment_added'
  | 'equipment_removed'
  | 'equipment_replaced'
  | 'link_created'
  | 'link_removed'
  | 'setting_changed'
  | 'measurement_taken'
  | 'verification_run'
  | 'fault_repaired';

export interface ActionLogEntry {
  id: string;
  timestamp: string;
  type: ActionLogType;
  summaryCa: string;
  details?: Record<string, string | number | boolean>;
}

export interface FaultReport {
  symptoms: string;
  hypothesis: string;
  locatedElementId: string;
}

export interface StudentInfo {
  nameOrId: string;
  group: string;
}

export interface ProjectDocument {
  schemaVersion: string;
  scenarioId: string;
  scenarioVersion: string;
  catalogVersion: string;
  ictProfileId: string;
  statementDate: string;
  student: StudentInfo;
  effectiveSeed: string;
  /** Optional shareable statement code that parameterizes the scenario */
  statementCode?: string;
  nodes: PlacedNode[];
  links: PlacedLink[];
  /** Active faults (empty in Fase 1; supported by domain engine and Fase 2) */
  activeFaults?: FaultSpec[];
  observations: string;
  faultReport?: FaultReport;
  actionLog: ActionLogEntry[];
  fingerprintSha256: string;
  updatedAt: string;
}
