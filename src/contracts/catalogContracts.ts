export type EquipmentFamily =
  /** Antenes de recepció (TDT, FM, DAB i parabòliques; el subtipus concreta la banda). */
  | 'antenna'
  /** Mòduls de capçalera amb bus Z (monocanals TDT i amplificadors de banda FM/DAB/FI). */
  | 'monocanal'
  /** Amplificadors de banda ampla (inclou l'amplificador de FI satèl·lit). */
  | 'broadband'
  /** Centrals programables multifiltre. */
  | 'programmable'
  | 'passive'
  /** Fonts d'alimentació i suports/carrils de muntatge. */
  | 'accessory_power'
  /** Elements d'interconnexió: cables coaxials, ponts Z i ponts d'alimentació. */
  | 'interconnect'
  | 'distribution_exit';

/** Banda de servei d'antenes i mòduls no TDT (FM, DAB/banda III, FI de satèl·lit). */
export type ServiceBand = 'FM' | 'FM_DAB' | 'BIII_DAB' | 'SAT_FI';

export type EquipmentSubtype =
  /** Antenes (família `antenna`). Ha de ser coherent amb `rfSpecs.serviceBand`. */
  | 'antenna_tdt'
  | 'antenna_fm'
  | 'antenna_dab'
  | 'antenna_fm_dab'
  | 'dish_sat'
  /** Mòduls de bus Z de banda no TDT (FM/DAB, banda III, FI) de la família `monocanal`. */
  | 'band_amplifier'
  /** Amplificador de FI satèl·lit de la família `broadband`. */
  | 'sat_if_amplifier'
  | 'attenuator_fixed'
  | 'attenuator_variable'
  | 'splitter_2way'
  | 'splitter_3way'
  | 'splitter_4way'
  | 'mixer_matv_sat'
  | 'load_75ohm'
  | 'filter_lte'
  | 'power_supply'
  | 'bridge_z'
  | 'coax_rg6'
  | 'rits_output'
  | 'rack_rail'
  | 'bridge_dc';

/** Sistema mecànic de muntatge en bastidor / carril (mòduls de capçalera). */
export type RackSystem = 'T12' | 'DID';

export interface RackMountSpec {
  system: RackSystem;
  /** Amplada del mòdul en posicions del bastidor (T12: 35 mm = 1 posició). */
  widthSlots: number;
}

export interface RackSpec {
  system: RackSystem;
  slots: number;
  slotPitchMm: number;
}

export type ZBridgeFamily = 'T12' | 'SZB' | 'ALCAD_ZG' | 'FAGOR_NEX' | 'DID_Z';

export type LinkType = 'coax_rg6' | 'bridge_z' | 'direct_f' | 'dc_power';

/** IEC = connector coaxial de pressió de 9,5 mm (p. ex. mòduls Alcad 905-ZG). */
export type ConnectorType = 'F_female' | 'F_male' | 'IEC_female' | 'IEC_male' | 'DC_bus';

export type PortDirection = 'in' | 'out' | 'loop_out' | 'mix_in' | 'bidirectional';

export interface PortSpec {
  id: string;
  labelCa: string;
  labelEs: string;
  role: 'rf' | 'dc_power';
  direction: PortDirection;
  connector: ConnectorType;
  acceptedLinkTypes: LinkType[];
  zBridgeFamily?: ZBridgeFamily;
  impedanceOhm: 75 | null;
  maxConnections: number;
  supportsCoaxDcPass?: boolean;
  requires75OhmTerminationWhenUnused?: boolean;
}

export interface ParameterProvenance {
  field: string;
  value: string | number;
  unit: string;
  documentCode: string;
  revision: string;
  location: string;
  url: string;
  consultedAt: string;
  notes?: string;
}

export interface UnknownFieldNotice {
  field: string;
  didacticFallbackValue: number | string;
  unit: string;
  reasonCa: string;
}

export type OutputMaxTestMethod =
  | 'EN50083_DIN45004B_3T'
  | 'EN50083_3_IMD3_35dB_2x'
  | 'IMD3_50dB_2x'
  | 'DIDACTIC_MODEL';

export interface EquipmentPrice {
  amountEur: number;
  isDidactic: boolean;
  source: string;
  date: string;
}

export interface CatalogRfSpecs {
  freqRangeMhz: [number, number];
  /** Fixed antenna gain in dBi, or frequency-dependent table. */
  gainDbi?: number;
  gainByChannelMhz?: { freqMhz: number; gainDbi: number }[];
  frontToBackRatioDb?: number;
  lteRejectionMhz?: number;
  /** Monocanal / amplifier RF specifications */
  channelsSupported?: [number, number];
  /**
   * Mòduls T.12 de banda no TDT (FM/DAB, banda III, FI satèl·lit): no seleccionen
   * cap canal UHF; en una capçalera TDT només deixen passar els busos Z.
   */
  serviceBand?: ServiceBand;
  channelBandwidthMhz?: number;
  nominalGainDb?: number;
  gainRegulationRangeDb?: [number, number];
  gainStepDb?: number;
  /** Input Z-bus loop-through loss (dB) */
  inputLoopLossDb?: number;
  /** Output Z-bus through loss (dB) */
  outputThroughLossDb?: number;
  /** Max input level per channel (dBµV), or didactic fallback */
  maxInputDbuv?: number;
  /** Max output level (dBµV) per datasheet method */
  maxOutputDbuv?: number;
  maxOutputMethod?: OutputMaxTestMethod;
  /** Optional explicit multichannel back-off formula parameters */
  multichannelBackoffFormula?: 'didactic_7_5_log' | 'datasheet_table';
  noiseFigureDb?: number;
  adjacentRejectionDb?: number;
  returnLossZDb?: number;
  /** Broadband/programmable extensions (Fase 2) */
  slopeDbRange?: [number, number];
  filterCount?: number;
  targetOutputRangeDbuv?: [number, number];
  guaranteesUnder3DbOver30Outlets?: boolean;
  /** Passive specifications */
  fixedAttenuationDb?: number;
  variableAttenuationRangeDb?: [number, number];
  insertionLossDb?: number;
  splitterTapLossDb?: number;
  /**
   * Pèrdua (dB) de l'entrada terrestre cap a cada sortida, quan no és simètrica
   * (p. ex. repartidors de 3 sortides amb una sortida de menys pèrdua).
   */
  portLossDb?: Record<string, number>;
  /** Coaxial cable attenuation curve (dB per 100m at given MHz) */
  coaxAttenuationDbPer100m?: { freqMhz: number; dbPer100m: number }[];
  /** Z-bridge insertion loss per hop (dB) */
  bridgeInsertionLossDb?: number;
  zBridgeFamily?: ZBridgeFamily;
}

export interface CatalogPowerSpecs {
  supplyVoltageVdc?: number;
  currentConsumptionMa?: number;
  maxOutputCurrentMa?: number;
  remotePreampPassVdc?: number;
  remotePreampMaxMa?: number;
  requiresExternalPsu?: boolean;
  dcPass?: boolean;
}

/** Component d'un equip que es ven com a conjunt (p. ex. parabòlica + LNB). */
export interface CatalogKitComponent {
  reference: string;
  commercialName?: string;
  nameCa: string;
  quantity: number;
}

export interface CatalogEquipmentModel {
  id: string;
  family: EquipmentFamily;
  subtype?: EquipmentSubtype;
  manufacturer: string;
  /**
   * Codi de comanda del fabricant, sense text addicional (p. ex. «9050083», «509812»).
   * Per a un conjunt, el codi del component principal (vegeu `components`).
   */
  reference: string;
  /** Nom comercial o model (p. ex. «AS-125», «T-100plus»). */
  commercialName?: string;
  /** Conjunt format per diversos productes amb referència pròpia. */
  components?: CatalogKitComponent[];
  nameCa: string;
  nameEs: string;
  descriptionCa: string;
  isDidactic: boolean;
  activeInPhase1: boolean;
  ports: PortSpec[];
  rfSpecs: CatalogRfSpecs;
  powerSpecs?: CatalogPowerSpecs;
  price?: EquipmentPrice;
  provenance: ParameterProvenance[];
  unknownFields: UnknownFieldNotice[];
  datasheetUrl?: string;
  dimensionsMm?: { width: number; height: number; depth: number };
  /** Equip que s'ha de muntar obligatòriament en un bastidor del sistema indicat. */
  rackMount?: RackMountSpec;
  /** Bastidor / suport amb carril on es munten mòduls contigus. */
  rackSpec?: RackSpec;
}
