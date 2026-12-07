import type { CatalogEquipmentModel, ParameterProvenance, PortSpec } from '../contracts';
import {
  buildLoad75OhmPorts,
  buildMixerTerrSatPorts,
  buildSplitterPorts,
  buildTwoPortAttenuatorPorts,
} from './portTemplates';

/**
 * Filtres LTE/5G, atenuadors fixos, repartidors de 3 i 4 sortides, mesclador
 * terrestre + SAT d'una sortida i càrrega Fagor (ampliació del catàleg 2026-12-07).
 */

const CONSULTED_AT = '2026-12-07';

const URL_403201 =
  'https://www.televes.com/en/403201-mr-medium-rejection-lte-5g-filter-with-dc-pass-47-694-mhz-ch-48-f-connector.html';
const URL_403220 =
  'https://www.televes.com/fr/403220-filtre-lte-5g-hr-high-rejection-47-694mhz-c-48-connecteur-f.html';
const URL_543603 = 'https://televes.com/me/543603-easyf-3w-mini-splitter-5-2400-mhz-8-5-db-7-5-db.html';
const URL_543702 =
  'https://www.televes.com/uk/543702-434202-432902-repart4d-easyf-4w-splitter-5-2400-mhz-9-db-7-5-db.html';
const URL_745210 =
  'https://televes.com/downloadfile/PSH01232610_0_Espanol_1222360.pdf/745210_es_ES_product_sheet_PSH01232610_745210.pdf';
const URL_FAGOR_ACC = 'https://www.fagorelectronica.com/site/assets/files/16297/accesorios.pdf';

const DIDACTIC_PRICE_SOURCE = "Estimació didàctica de referència d'aula";

function prov(
  field: string,
  value: string | number,
  unit: string,
  documentCode: string,
  location: string,
  url: string,
  notes?: string,
): ParameterProvenance {
  return {
    field,
    value,
    unit,
    documentCode,
    revision: '—',
    location,
    url,
    consultedAt: CONSULTED_AT,
    ...(notes ? { notes } : {}),
  };
}

/** Ports d'un filtre en línia (F femella a l'entrada i a la sortida). */
function buildInlineFilterPorts(dcPass: boolean): PortSpec[] {
  return buildTwoPortAttenuatorPorts('F_female').map((p) => ({ ...p, supportsCoaxDcPass: dcPass }));
}

function didacticFixedAttenuator(db: number, price: number): CatalogEquipmentModel {
  const code = String(db).padStart(2, '0');
  const label = db.toLocaleString('ca-ES', { minimumFractionDigits: 1 });
  return {
    id: `did-att-${code}`,
    family: 'passive',
    subtype: 'attenuator_fixed',
    manufacturer: 'DIDÀCTIC',
    reference: `DID-ATT-${code}`,
    nameCa: `Atenuador fix F ${db} dB (DID-ATT-${code})`,
    nameEs: `Atenuador fijo F ${db} dB (DID-ATT-${code})`,
    descriptionCa: `Atenuador fix didàctic de ${label} dB amb connectors F femella en entrada i sortida i pas de CC.`,
    isDidactic: true,
    activeInPhase1: true,
    ports: buildTwoPortAttenuatorPorts('F_female'),
    rfSpecs: { freqRangeMhz: [5, 2400], fixedAttenuationDb: db },
    powerSpecs: { dcPass: true },
    price: { amountEur: price, isDidactic: true, source: "Tarifa didàctica interna d'aula", date: CONSULTED_AT },
    provenance: [],
    unknownFields: [],
  };
}

export const FILTER_AND_SPLITTER_ITEMS: CatalogEquipmentModel[] = [
  // ── A1 · Filtres LTE/5G ────────────────────────────────────────────────
  {
    id: 'televes-403201',
    family: 'passive',
    subtype: 'filter_lte',
    manufacturer: 'Televés',
    reference: '403201',
    commercialName: 'Filtre LTE/5G MR',
    nameCa: 'Filtre LTE/5G MR C48 amb pas de CC (Televés 403201)',
    nameEs: 'Filtro LTE/5G MR C48 con paso de CC (Televés 403201)',
    descriptionCa:
      'Filtre LTE/5G de rebuig mitjà: deixa passar 47–694 MHz (fins al canal 48) amb 1 dB de pèrdua i atenua > 20 dB la banda 733–862 MHz. Connectors F i pas de CC entrada↔sortida (300 mA màx.) per alimentar el preamplificador.',
    isDidactic: false,
    activeInPhase1: true,
    ports: buildInlineFilterPorts(true),
    rfSpecs: {
      freqRangeMhz: [47, 862],
      lteRejectionMhz: 694,
      insertionLossDb: 1,
      adjacentRejectionDb: 20,
    },
    powerSpecs: { dcPass: true, remotePreampMaxMa: 300 },
    price: { amountEur: 12.0, isDidactic: true, source: DIDACTIC_PRICE_SOURCE, date: CONSULTED_AT },
    datasheetUrl: URL_403201,
    dimensionsMm: { width: 49, height: 33, depth: 23 },
    provenance: [
      prov('freqRangeMhz', '47–694 (pas) / 733–862 (rebuig)', 'MHz', 'Televés 403201', 'Taula «Technical specifications»', URL_403201),
      prov('insertionLossDb', 1, 'dB (banda de pas)', 'Televés 403201', 'Taula «Technical specifications»', URL_403201),
      prov('adjacentRejectionDb', '>20', 'dB (banda 733–862 MHz)', 'Televés 403201', 'Taula «Technical specifications»', URL_403201),
      prov('lteRejectionMhz', 694, 'MHz (límit superior de la banda de pas)', 'Televés 403201', 'Títol del producte «47...694 MHz (Ch.48)»', URL_403201),
      prov('dcPass', 'In↔Out, 300 mA màx.', 'boolean', 'Televés 403201', 'Taula «Technical specifications»', URL_403201),
      prov('dimensionsMm', '49 x 33 x 23', 'mm', 'Televés 403201', 'Dades físiques (pes net 82 g)', URL_403201),
    ],
    unknownFields: [
      {
        field: 'price',
        didacticFallbackValue: 12,
        unit: '€',
        reasonCa: 'La pàgina de producte de Televés no publica el preu; s’aplica una estimació didàctica.',
      },
    ],
  },
  {
    id: 'televes-403220',
    family: 'passive',
    subtype: 'filter_lte',
    manufacturer: 'Televés',
    reference: '403220',
    commercialName: 'Filtre LTE/5G HR',
    nameCa: 'Filtre LTE/5G HR C48 d’alt rebuig (Televés 403220)',
    nameEs: 'Filtro LTE/5G HR C48 de alto rechazo (Televés 403220)',
    descriptionCa:
      'Filtre LTE/5G d’alt rebuig per a interior: banda de pas 47–694 MHz (canal 48) amb 1 dB de pèrdua i atenuació > 25 dB a 733–862 MHz. Connectors F.',
    isDidactic: false,
    activeInPhase1: true,
    ports: buildInlineFilterPorts(false),
    rfSpecs: {
      freqRangeMhz: [47, 862],
      lteRejectionMhz: 694,
      insertionLossDb: 1,
      adjacentRejectionDb: 25,
    },
    powerSpecs: { dcPass: false },
    price: { amountEur: 15.0, isDidactic: true, source: DIDACTIC_PRICE_SOURCE, date: CONSULTED_AT },
    datasheetUrl: URL_403220,
    dimensionsMm: { width: 64, height: 34, depth: 23 },
    provenance: [
      prov('freqRangeMhz', '47–694 (pas) / 733–862 (rebuig)', 'MHz', 'Televés 403220', 'Taula de característiques', URL_403220),
      prov('insertionLossDb', 1, 'dB (banda de pas)', 'Televés 403220', 'Taula de característiques', URL_403220),
      prov('adjacentRejectionDb', '>25', 'dB (banda 733–862 MHz)', 'Televés 403220', 'Taula de característiques', URL_403220,
        'La pàgina titula el producte «HR» però l’encapçalament diu «MR»; es pren el valor de la taula.'),
      prov('lteRejectionMhz', 694, 'MHz', 'Televés 403220', 'Títol del producte «47...694MHz (C.48)»', URL_403220),
      prov('dimensionsMm', '64 x 34 x 23', 'mm', 'Televés 403220', 'Dades físiques (pes net 71 g)', URL_403220),
    ],
    unknownFields: [
      {
        field: 'dcPass',
        didacticFallbackValue: 'No',
        unit: 'boolean',
        reasonCa: 'La taula de la pàgina no té fila de pas de CC; es modela sense pas de CC (a diferència del 403201).',
      },
      {
        field: 'price',
        didacticFallbackValue: 15,
        unit: '€',
        reasonCa: 'La pàgina de producte de Televés no publica el preu; s’aplica una estimació didàctica.',
      },
    ],
  },
  {
    id: 'did-flt-lte48',
    family: 'passive',
    subtype: 'filter_lte',
    manufacturer: 'DIDÀCTIC',
    reference: 'DID-FLT-LTE48',
    nameCa: 'Filtre LTE/5G didàctic C21–48 (DID-FLT-LTE48)',
    nameEs: 'Filtro LTE/5G didáctico C21–48 (DID-FLT-LTE48)',
    descriptionCa:
      'Filtre didàctic de banda de pas 470–694 MHz (1 dB de pèrdua) amb rebuig de 30 dB per sobre de 694 MHz i pas de CC, per practicar l’efecte de les interferències LTE/5G.',
    isDidactic: true,
    activeInPhase1: true,
    ports: buildInlineFilterPorts(true),
    rfSpecs: { freqRangeMhz: [470, 862], lteRejectionMhz: 694, insertionLossDb: 1, adjacentRejectionDb: 30 },
    powerSpecs: { dcPass: true },
    price: { amountEur: 10.0, isDidactic: true, source: "Tarifa didàctica interna d'aula", date: CONSULTED_AT },
    provenance: [],
    unknownFields: [],
  },

  // ── A2 · Atenuadors fixos ──────────────────────────────────────────────
  {
    id: 'fagor-fat-010',
    family: 'passive',
    subtype: 'attenuator_fixed',
    manufacturer: 'Fagor',
    reference: '85041',
    commercialName: 'FAT 010',
    nameCa: 'Atenuador fix F 10 dB amb bloqueig de CC (Fagor FAT 010)',
    nameEs: 'Atenuador fijo F 10 dB con bloqueo de CC (Fagor FAT 010)',
    descriptionCa:
      'Atenuador fix de 10 dB, 5–2300 MHz, 75 Ω, pèrdues de retorn 10 dB i bloqueig de CC. Connectors F(m)–F(h) en línia.',
    isDidactic: false,
    activeInPhase1: true,
    ports: buildTwoPortAttenuatorPorts('F_male').map((p) => ({ ...p, supportsCoaxDcPass: false })),
    rfSpecs: { freqRangeMhz: [5, 2300], fixedAttenuationDb: 10, returnLossZDb: 10 },
    powerSpecs: { dcPass: false },
    price: { amountEur: 6.5, isDidactic: true, source: DIDACTIC_PRICE_SOURCE, date: CONSULTED_AT },
    datasheetUrl: URL_FAGOR_ACC,
    provenance: [
      prov('freqRangeMhz', '5–2300', 'MHz', 'Catàleg Fagor · Accesorios', 'p. 100, «Atenuador fijo» (Ref. 85041)', URL_FAGOR_ACC),
      prov('fixedAttenuationDb', 10, 'dB', 'Catàleg Fagor · Accesorios', 'p. 100, «Atenuador fijo»', URL_FAGOR_ACC),
      prov('returnLossZDb', 10, 'dB', 'Catàleg Fagor · Accesorios', 'p. 100, «Atenuador fijo»', URL_FAGOR_ACC),
      prov('dcPass', 'DC Block', 'boolean', 'Catàleg Fagor · Accesorios', 'p. 100, «Atenuador fijo»', URL_FAGOR_ACC),
    ],
    unknownFields: [
      {
        field: 'dimensionsMm',
        didacticFallbackValue: '—',
        unit: 'mm',
        reasonCa: 'El catàleg d’accessoris de Fagor (p. 100) no indica les dimensions de l’atenuador.',
      },
      {
        field: 'price',
        didacticFallbackValue: 6.5,
        unit: '€',
        reasonCa: 'El catàleg d’accessoris de Fagor no inclou tarifa; s’aplica una estimació didàctica.',
      },
    ],
  },
  didacticFixedAttenuator(3, 8.5),
  didacticFixedAttenuator(12, 9.5),
  didacticFixedAttenuator(20, 10.0),

  // ── A5 · Repartidors de 3 i 4 sortides ─────────────────────────────────
  {
    id: 'televes-543603',
    family: 'passive',
    subtype: 'splitter_3way',
    manufacturer: 'Televés',
    reference: '543603',
    commercialName: 'Mini EasyF 3D',
    nameCa: 'Repartidor 3D Mini EasyF 5–2400 MHz (Televés 543603)',
    nameEs: 'Repartidor 3D Mini EasyF 5–2400 MHz (Televés 543603)',
    descriptionCa:
      'Repartidor de 3 sortides asimètric (5–2400 MHz): 8,5 dB a les sortides 1 i 2 i 5 dB a la sortida 3 en banda terrestre (7,5 / 4 dB en SAT), aïllament > 15 dB i pas de CC sortida→entrada (40 V, 300 mA). Connectors EasyF (cable preparat com a F).',
    isDidactic: false,
    activeInPhase1: true,
    ports: buildSplitterPorts(3, true),
    rfSpecs: {
      freqRangeMhz: [5, 2400],
      insertionLossDb: 8.5,
      portLossDb: { rf_out_1: 8.5, rf_out_2: 8.5, rf_out_3: 5.0 },
    },
    powerSpecs: { dcPass: true, remotePreampMaxMa: 300 },
    price: { amountEur: 9.5, isDidactic: true, source: DIDACTIC_PRICE_SOURCE, date: CONSULTED_AT },
    datasheetUrl: URL_543603,
    dimensionsMm: { width: 57, height: 46, depth: 11 },
    provenance: [
      prov('freqRangeMhz', '5–2400', 'MHz', 'Televés 543603', 'Taula de característiques', URL_543603),
      prov('portLossDb', 'S1: 8,5 | S2: 8,5 | S3: 5 (TERR) · 7,5 / 7,5 / 4 (SAT)', 'dB', 'Televés 543603', 'Taula «Through losses»', URL_543603),
      prov('dcPass', 'Out→In, 40 V / 300 mA', 'boolean', 'Televés 543603', 'Taula de característiques', URL_543603,
        'Aïllament entre sortides > 15 dB (TERR i SAT).'),
      prov('dimensionsMm', '57 x 46 x 11', 'mm', 'Televés 543603', 'Dades físiques (pes net 55 g)', URL_543603),
    ],
    unknownFields: [],
  },
  {
    id: 'televes-543702',
    family: 'passive',
    subtype: 'splitter_4way',
    manufacturer: 'Televés',
    reference: '543702',
    commercialName: 'EasyF 4D',
    nameCa: 'Repartidor 4D EasyF 5–2400 MHz (Televés 543702)',
    nameEs: 'Repartidor 4D EasyF 5–2400 MHz (Televés 543702)',
    descriptionCa:
      'Repartidor simètric de 4 sortides (5–2400 MHz): 9 dB de pèrdua en banda terrestre i 7,5 dB en SAT, aïllament > 17 dB (TERR) / > 15 dB (SAT) i pas de CC sortida→entrada (40 V, 300 mA). Connectors EasyF.',
    isDidactic: false,
    activeInPhase1: true,
    ports: buildSplitterPorts(4, true),
    rfSpecs: { freqRangeMhz: [5, 2400], insertionLossDb: 9, splitterTapLossDb: 9 },
    powerSpecs: { dcPass: true, remotePreampMaxMa: 300 },
    price: { amountEur: 11.5, isDidactic: true, source: DIDACTIC_PRICE_SOURCE, date: CONSULTED_AT },
    datasheetUrl: URL_543702,
    dimensionsMm: { width: 80, height: 55, depth: 14 },
    provenance: [
      prov('freqRangeMhz', '5–2400', 'MHz', 'Televés 543702', 'Taula de característiques', URL_543702),
      prov('splitterTapLossDb', '9 (TERR) / 7,5 (SAT)', 'dB', 'Televés 543702', 'Taula «Through losses»', URL_543702),
      prov('dcPass', 'Out→In, 40 V / 300 mA', 'boolean', 'Televés 543702', 'Taula de característiques', URL_543702,
        'Aïllament entre sortides > 17 dB (TERR) / > 15 dB (SAT).'),
      prov('dimensionsMm', '80 x 55 x 14', 'mm', 'Televés 543702', 'Dades físiques (pes net 112 g)', URL_543702),
    ],
    unknownFields: [],
  },

  // ── A5 · Mesclador terrestre + SAT d'una sortida ───────────────────────
  {
    id: 'televes-745210',
    family: 'passive',
    subtype: 'mixer_matv_sat',
    manufacturer: 'Televés',
    reference: '745210',
    commercialName: 'ESW101LTE',
    nameCa: 'Mesclador passiu MATV + SAT d’una sortida (Televés 745210)',
    nameEs: 'Mezclador pasivo MATV + SAT de una salida (Televés 745210)',
    descriptionCa:
      'Mesclador de 2 entrades (terrestre 47–790 MHz i FI 950–2400 MHz) i 1 sortida: pèrdua 1,5 dB terrestre i 1,8 dB SAT, aïllament > 30 dB entre bandes, pas de CC de la sortida cap a l’entrada SAT per alimentar l’LNB. Xassís de zamak, connectors F.',
    isDidactic: false,
    activeInPhase1: true,
    ports: buildMixerTerrSatPorts(),
    rfSpecs: {
      freqRangeMhz: [47, 2400],
      splitterTapLossDb: 1.5,
      insertionLossDb: 1.5,
      adjacentRejectionDb: 30,
      returnLossZDb: 10,
    },
    powerSpecs: { dcPass: true },
    price: { amountEur: 11.0, isDidactic: true, source: DIDACTIC_PRICE_SOURCE, date: CONSULTED_AT },
    datasheetUrl: URL_745210,
    dimensionsMm: { width: 98, height: 66, depth: 27 },
    provenance: [
      prov('freqRangeMhz', '47–790 (TERR) / 950–2400 (SAT)', 'MHz', 'PSH01232610', 'Especificaciones técnicas, p. 3', URL_745210),
      prov('splitterTapLossDb', '1,5 (TERR → OUT) / 1,8 (SAT → OUT)', 'dB', 'PSH01232610', 'Especificaciones técnicas, p. 3', URL_745210),
      prov('adjacentRejectionDb', '>30', 'dB (entre bandes)', 'PSH01232610', 'Especificaciones técnicas, p. 3', URL_745210),
      prov('returnLossZDb', '>10', 'dB', 'PSH01232610', 'Especificaciones técnicas, p. 3', URL_745210),
      prov('dcPass', 'Sortida → entrada SAT (alimentació LNB)', 'boolean', 'PSH01232610', 'Apartat «Destaca por», p. 1', URL_745210),
      prov('dimensionsMm', '98 x 66 x 27', 'mm', 'PSH01232610', 'Datos físicos, p. 1 (pes 188 g)', URL_745210),
    ],
    unknownFields: [],
  },

  // ── Càrrega de 75 Ω per als mòduls Fagor ──────────────────────────────
  {
    id: 'fagor-cx-75f',
    family: 'passive',
    subtype: 'load_75ohm',
    manufacturer: 'Fagor',
    reference: '84011',
    commercialName: 'CX 75 F',
    nameCa: 'Càrrega coaxial 75 Ω F mascle (Fagor CX 75 F)',
    nameEs: 'Carga coaxial 75 Ω F macho (Fagor CX 75 F)',
    descriptionCa:
      'Càrrega resistiva de 75 Ω amb connector F mascle per tancar les entrades i sortides lliures dels sistemes de desmescla i automescla (mòduls Fagor NEX).',
    isDidactic: false,
    activeInPhase1: true,
    ports: buildLoad75OhmPorts(),
    rfSpecs: { freqRangeMhz: [5, 2400] },
    powerSpecs: { dcPass: false },
    price: { amountEur: 2.5, isDidactic: true, source: DIDACTIC_PRICE_SOURCE, date: CONSULTED_AT },
    datasheetUrl: URL_FAGOR_ACC,
    provenance: [
      prov('ports', '75 Ω / F (m)', 'Ω', 'Catàleg Fagor · Accesorios', 'p. 101, «Carga coaxial 75 Ω F» (Ref. 84011)', URL_FAGOR_ACC),
    ],
    unknownFields: [
      {
        field: 'freqRangeMhz',
        didacticFallbackValue: '5–2400',
        unit: 'MHz',
        reasonCa: 'El catàleg de Fagor no indica la banda de la càrrega; s’assumeix el rang coaxial estàndard.',
      },
      {
        field: 'dimensionsMm',
        didacticFallbackValue: '—',
        unit: 'mm',
        reasonCa: 'El catàleg d’accessoris de Fagor (p. 101) no indica les dimensions de la càrrega.',
      },
    ],
  },
];
