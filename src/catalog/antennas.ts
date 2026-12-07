import type { CatalogEquipmentModel } from '../contracts';
import { buildAntennaPorts } from './portTemplates';

const CONSULTED_AT = '2026-12-04';

export const ANTENNA_UHF_ITEMS: CatalogEquipmentModel[] = [
  {
    id: 'televes-149221',
    family: 'antenna',
    subtype: 'antenna_tdt',
    manufacturer: 'Televés',
    reference: '149221',
    nameCa: 'Antena UHF V Zenit 2n Dividend Digital (LTE700)',
    nameEs: 'Antena UHF V Zenit 2º Dividendo Digital (LTE700)',
    descriptionCa:
      'Antena passiva UHF (C21–C48, 470–698 MHz) amb filtre LTE700, guany de 15 dBi, relació D/A > 23 dB i connector F femella.',
    isDidactic: false,
    activeInPhase1: true,
    ports: buildAntennaPorts(),
    rfSpecs: {
      freqRangeMhz: [470, 698],
      channelsSupported: [21, 48],
      gainDbi: 15,
      frontToBackRatioDb: 23,
      lteRejectionMhz: 698,
    },
    powerSpecs: {
      dcPass: false,
    },
    price: {
      amountEur: 62.0,
      isDidactic: true,
      source: "Estimació didàctica de referència d'aula",
      date: CONSULTED_AT,
    },
    datasheetUrl:
      'https://www.televes.com/downloadfile/PSH01230877_0_Espanol_1745820.pdf/149221_es_ES_product_sheet_PSH01230877_149221.pdf',
    dimensionsMm: {
      width: 552,
      height: 550,
      depth: 963,
    },
    provenance: [
      {
        field: 'freqRangeMhz',
        value: '470–698',
        unit: 'MHz (C21–48)',
        documentCode: 'PSH01230877',
        revision: '0',
        location: 'Fitxa tècnica 149221 / pàgina de producte',
        url: 'https://www.televes.com/downloadfile/PSH01230877_0_Espanol_1745820.pdf/149221_es_ES_product_sheet_PSH01230877_149221.pdf',
        consultedAt: CONSULTED_AT,
        notes:
          'Pàgina de producte complementària: https://www.televes.com/es/14922x-vzenit-700-antena-v-zenit-uhf-2o-dividendo-digital-lte700.html',
      },
      {
        field: 'gainDbi',
        value: 15,
        unit: 'dBi',
        documentCode: 'PSH01230877',
        revision: '0',
        location: 'Taula de característiques tècniques (passiva)',
        url: 'https://www.televes.com/downloadfile/PSH01230877_0_Espanol_1745820.pdf/149221_es_ES_product_sheet_PSH01230877_149221.pdf',
        consultedAt: CONSULTED_AT,
      },
      {
        field: 'frontToBackRatioDb',
        value: '>23',
        unit: 'dB',
        documentCode: 'PSH01230877',
        revision: '0',
        location: 'Taula de característiques tècniques (relació D/A)',
        url: 'https://www.televes.com/downloadfile/PSH01230877_0_Espanol_1745820.pdf/149221_es_ES_product_sheet_PSH01230877_149221.pdf',
        consultedAt: CONSULTED_AT,
      },
      {
        field: 'dimensionsMm',
        value: '963 x 552 x 550',
        unit: 'mm',
        documentCode: 'PSH01230877',
        revision: '0',
        location: 'Especificacions físiques; connector F femella',
        url: 'https://www.televes.com/es/14922x-vzenit-700-antena-v-zenit-uhf-2o-dividendo-digital-lte700.html',
        consultedAt: CONSULTED_AT,
      },
    ],
    unknownFields: [],
  },
  {
    id: 'alcad-neo-042',
    family: 'antenna',
    subtype: 'antenna_tdt',
    manufacturer: 'Alcad',
    reference: '9000200',
    commercialName: 'NEO-042',
    nameCa: 'Antena UHF triple array Yagi Alcad NEO-042 (LTE700)',
    nameEs: 'Antena UHF triple array Yagi Alcad NEO-042 (LTE700)',
    descriptionCa:
      'Antena triple array Yagi C21–C48 (470–694 MHz) amb filtre LTE700 integrat i guany de 16 dBi.',
    isDidactic: false,
    activeInPhase1: true,
    ports: buildAntennaPorts(),
    rfSpecs: {
      freqRangeMhz: [470, 694],
      channelsSupported: [21, 48],
      gainDbi: 16,
      frontToBackRatioDb: 20,
      lteRejectionMhz: 694,
    },
    powerSpecs: {
      dcPass: false,
    },
    price: {
      amountEur: 69.4,
      isDidactic: false,
      source: 'Catálogo-Tarifa Alcad 2025–2026, p. 168 i p. 203 (PVP IVA excl.)',
      date: CONSULTED_AT,
    },
    datasheetUrl: 'https://www.alcadelectronics.com/uploads/archivos/CATALOGO_TARIFA_ALCAD_ES.pdf',
    provenance: [
      {
        field: 'freqRangeMhz',
        value: '470–694',
        unit: 'MHz (C21–48)',
        documentCode: 'CATALOGO_TARIFA_ALCAD_ES',
        revision: '2025–2026',
        location: 'p. 168 (filtre LTE700 integrat)',
        url: 'https://www.alcadelectronics.com/uploads/archivos/CATALOGO_TARIFA_ALCAD_ES.pdf',
        consultedAt: CONSULTED_AT,
      },
      {
        field: 'gainDbi',
        value: 16,
        unit: 'dBi',
        documentCode: 'CATALOGO_TARIFA_ALCAD_ES',
        revision: '2025–2026',
        location: 'p. 168 (taula de característiques)',
        url: 'https://www.alcadelectronics.com/uploads/archivos/CATALOGO_TARIFA_ALCAD_ES.pdf',
        consultedAt: CONSULTED_AT,
      },
      {
        field: 'price',
        value: 69.4,
        unit: 'EUR (PVP IVA excl.)',
        documentCode: 'CATALOGO_TARIFA_ALCAD_ES',
        revision: '2025–2026',
        location: 'p. 168 i p. 203 (Cód. 9000200)',
        url: 'https://www.alcadelectronics.com/uploads/archivos/CATALOGO_TARIFA_ALCAD_ES.pdf',
        consultedAt: CONSULTED_AT,
      },
    ],
    unknownFields: [
      {
        field: 'dimensionsMm',
        didacticFallbackValue: '—',
        unit: 'mm',
        reasonCa: 'El Catálogo-Tarifa Alcad 2025–2026 no indica les dimensions de l’antena.',
      },
      {
        field: 'frontToBackRatioDb',
        didacticFallbackValue: 20,
        unit: 'dB',
        reasonCa:
          'La relació davant/darrere (D/A) no figura a la taula del Catálogo-Tarifa Alcad 2025–2026 (p. 168); es declara valor didàctic de referència.',
      },
    ],
  },
  {
    id: 'ikusi-hdt694v',
    family: 'antenna',
    subtype: 'antenna_tdt',
    manufacturer: 'Ikusi',
    reference: '1812',
    commercialName: 'FLASHD LTE HDT694V',
    nameCa: 'Antena UHF Ikusi FLASHD LTE HDT694V',
    nameEs: 'Antena UHF Ikusi FLASHD LTE HDT694V',
    descriptionCa:
      'Antena UHF C21–C48 (470–694 MHz) amb guany de 17 dB (modelat com a 17 dBi), relació D/A >= 20 dB i longitud de 1050 mm.',
    isDidactic: false,
    activeInPhase1: true,
    ports: buildAntennaPorts(),
    rfSpecs: {
      freqRangeMhz: [470, 694],
      channelsSupported: [21, 48],
      gainDbi: 17,
      frontToBackRatioDb: 20,
      lteRejectionMhz: 694,
    },
    powerSpecs: {
      dcPass: false,
    },
    price: {
      amountEur: 74.0,
      isDidactic: true,
      source: "Estimació didàctica de referència d'aula",
      date: CONSULTED_AT,
    },
    datasheetUrl: 'https://www.ikusi.tv/sites/default/files/Catalogue_Ikusi_Multimedia_2017_web.pdf',
    provenance: [
      {
        field: 'freqRangeMhz',
        value: '470–694',
        unit: 'MHz (C21–48)',
        documentCode: 'Catalogue Ikusi Multimedia 2017',
        revision: '2017',
        location: 'p. 10 (PDF p. 12)',
        url: 'https://www.ikusi.tv/sites/default/files/Catalogue_Ikusi_Multimedia_2017_web.pdf',
        consultedAt: CONSULTED_AT,
      },
      {
        field: 'gainDbi',
        value: '17 dB (tractat com a 17 dBi)',
        unit: 'dBi',
        documentCode: 'Catalogue Ikusi Multimedia 2017',
        revision: '2017',
        location: 'p. 10 (PDF p. 12)',
        url: 'https://www.ikusi.tv/sites/default/files/Catalogue_Ikusi_Multimedia_2017_web.pdf',
        consultedAt: CONSULTED_AT,
        notes: 'El catàleg indica literalment «17 dB»; al simulador es tracta com a 17 dBi.',
      },
      {
        field: 'frontToBackRatioDb',
        value: '>=20',
        unit: 'dB',
        documentCode: 'Catalogue Ikusi Multimedia 2017',
        revision: '2017',
        location: 'p. 10 (PDF p. 12)',
        url: 'https://www.ikusi.tv/sites/default/files/Catalogue_Ikusi_Multimedia_2017_web.pdf',
        consultedAt: CONSULTED_AT,
      },
      {
        field: 'dimensionsMm.width',
        value: 1050,
        unit: 'mm',
        documentCode: 'Catalogue Ikusi Multimedia 2017',
        revision: '2017',
        location: 'p. 10 (PDF p. 12)',
        url: 'https://www.ikusi.tv/sites/default/files/Catalogue_Ikusi_Multimedia_2017_web.pdf',
        consultedAt: CONSULTED_AT,
      },
    ],
    unknownFields: [
      {
        field: 'dimensionsMm',
        didacticFallbackValue: '—',
        unit: 'mm',
        reasonCa: 'El catàleg Ikusi 2017 (p. 10) només dona la longitud (1050 mm); falten l’amplada i la profunditat.',
      },
      {
        field: 'gainDbi',
        didacticFallbackValue: '17 dBi (literal fitxa: 17 dB)',
        unit: 'dBi',
        reasonCa:
          'El catàleg Ikusi Multimedia 2017 (p. 10) expressa el guany en «17 dB» sense especificar dBi vs dBd; al simulador es tracta com a 17 dBi.',
      },
    ],
  },
  {
    id: 'televes-149922-off',
    family: 'antenna',
    subtype: 'antenna_tdt',
    manufacturer: 'Televés',
    reference: '149922',
    commercialName: 'DAT BOSS LTE (mode OFF)',
    nameCa: 'Antena UHF DAT BOSS C21–48 LTE700 (mode passiu OFF)',
    nameEs: 'Antena UHF DAT BOSS C21–48 LTE700 (modo pasivo OFF)',
    descriptionCa:
      'Antena DAT BOSS UHF (470–698 MHz, C21–48) operada exclusivament en mode passiu OFF (17 dBi, D/A > 20 dB). El mode actiu BOSS ON (42 dBi) no se simula dinàmicament en Fase 1.',
    isDidactic: false,
    activeInPhase1: true,
    ports: buildAntennaPorts(),
    rfSpecs: {
      freqRangeMhz: [470, 698],
      channelsSupported: [21, 48],
      gainDbi: 17,
      frontToBackRatioDb: 20,
      lteRejectionMhz: 698,
    },
    powerSpecs: {
      dcPass: false,
    },
    price: {
      amountEur: 85.0,
      isDidactic: true,
      source: "Estimació didàctica de referència d'aula",
      date: CONSULTED_AT,
    },
    datasheetUrl:
      'https://www.televes.com/downloadfile/PSH01230902_0_Espanol_1741694.pdf/149922_es_ES_product_sheet_PSH01230902_149922.pdf',
    dimensionsMm: {
      width: 736,
      height: 560,
      depth: 1142,
    },
    provenance: [
      {
        field: 'freqRangeMhz',
        value: '470–698',
        unit: 'MHz (C21–48)',
        documentCode: 'PSH01230902',
        revision: '0',
        location: 'Fitxa tècnica 149922',
        url: 'https://www.televes.com/downloadfile/PSH01230902_0_Espanol_1741694.pdf/149922_es_ES_product_sheet_PSH01230902_149922.pdf',
        consultedAt: CONSULTED_AT,
      },
      {
        field: 'gainDbi',
        value: 17,
        unit: 'dBi (mode passiu OFF)',
        documentCode: 'PSH01230902',
        revision: '0',
        location: 'Taula tècnica (mode OFF; mode BOSS ON 42 dBi automàtic no simulat en Fase 1)',
        url: 'https://www.televes.com/downloadfile/PSH01230902_0_Espanol_1741694.pdf/149922_es_ES_product_sheet_PSH01230902_149922.pdf',
        consultedAt: CONSULTED_AT,
      },
      {
        field: 'frontToBackRatioDb',
        value: '>20',
        unit: 'dB',
        documentCode: 'PSH01230902',
        revision: '0',
        location: 'Taula tècnica (relació D/A)',
        url: 'https://www.televes.com/downloadfile/PSH01230902_0_Espanol_1741694.pdf/149922_es_ES_product_sheet_PSH01230902_149922.pdf',
        consultedAt: CONSULTED_AT,
      },
      {
        field: 'dimensionsMm',
        value: '1142 x 736 x 560',
        unit: 'mm',
        documentCode: 'PSH01230902',
        revision: '0',
        location: 'Especificacions mecàniques',
        url: 'https://www.televes.com/downloadfile/PSH01230902_0_Espanol_1741694.pdf/149922_es_ES_product_sheet_PSH01230902_149922.pdf',
        consultedAt: CONSULTED_AT,
      },
    ],
    unknownFields: [
      {
        field: 'gainDbi',
        didacticFallbackValue: 'Mode passiu OFF (17 dBi fix)',
        unit: 'dBi',
        reasonCa:
          'El mode actiu automàtic BOSS ON (42 dBi) no se simula dinàmicament en Fase 1; el model representa el funcionament en mode passiu OFF.',
      },
    ],
  },
];

const CONSULTED_ANT = '2026-12-05';

function antProv(
  field: string,
  value: string | number,
  unit: string,
  documentCode: string,
  url: string,
  notes?: string,
) {
  return {
    field,
    value,
    unit,
    documentCode,
    revision: '—',
    location: 'Taula d’especificacions de la pàgina de producte',
    url,
    consultedAt: CONSULTED_ANT,
    ...(notes ? { notes } : {}),
  };
}

const NO_TDT_NOTICE = {
  field: 'serviceBand',
  didacticFallbackValue: 'sense senyal TDT',
  unit: '—',
  reasonCa:
    'El simulador només genera els múltiplexos TDT de la pràctica: aquesta antena no en capta cap. Es pot muntar i cablejar per practicar la capçalera completa.',
};

const URL_1201 = 'https://www.televes.com/en/1201-fm-antenna-radio-reception.html';
const URL_1050 = 'https://www.televes.com/en/1050xx-antenadab-dab-biii-antenna.html';
const URL_ISKRA = 'https://iskra.eu/en/Radio-Antennas/radio_antenna_dabfm_f';
const URL_QSD85 = 'https://www.televes.com/me/7903xx-qsd85-qsd85-aluminium-offset-dishes-85x95cm.html';
const URL_LNB = 'https://www.televes.com/en/lnb-single-single-lnb-offset-universal-1-output-hh-vh-hl-vl.html';

/** Antenes de radio (FM, DAB) i parabòlica de satèl·lit. */
export const ANTENNA_OTHER_BANDS_ITEMS: CatalogEquipmentModel[] = [
  {
    id: 'televes-1201',
    family: 'antenna',
    subtype: 'antenna_fm',
    manufacturer: 'Televés',
    reference: '1201',
    nameCa: 'Antena FM circular omnidireccional (Televés 1201)',
    nameEs: 'Antena FM circular omnidireccional (Televés 1201)',
    descriptionCa:
      'Antena de FM (88–108 MHz) omnidireccional formada per un dipol circular compacte amb balun a la caixa de connexions. Guany 1 dBi.',
    isDidactic: false,
    activeInPhase1: true,
    ports: buildAntennaPorts(),
    rfSpecs: { serviceBand: 'FM', freqRangeMhz: [88, 108], gainDbi: 1 },
    powerSpecs: { dcPass: false },
    price: { amountEur: 24.0, isDidactic: true, source: "Estimació didàctica de referència d'aula", date: CONSULTED_ANT },
    datasheetUrl: URL_1201,
    dimensionsMm: { width: 665, height: 500, depth: 90 },
    provenance: [
      antProv('freqRangeMhz', '88–108', 'MHz', 'PSH01230023', URL_1201),
      antProv('gainDbi', 1, 'dBi', 'PSH01230023', URL_1201),
      antProv('dimensionsMm', '665 x 500 x 90', 'mm', 'PSH01230023', URL_1201),
    ],
    unknownFields: [NO_TDT_NOTICE],
  },
  {
    id: 'televes-1050',
    family: 'antenna',
    subtype: 'antenna_dab',
    manufacturer: 'Televés',
    reference: '1050',
    nameCa: 'Antena DAB banda III de 3 elements (Televés 1050)',
    nameEs: 'Antena DAB banda III de 3 elementos (Televés 1050)',
    descriptionCa:
      'Antena directiva per a ràdio digital DAB (banda III, 174–230 MHz, canals 5–12). Guany 8 dBi, relació D/A > 15 dB.',
    isDidactic: false,
    activeInPhase1: true,
    ports: buildAntennaPorts(),
    rfSpecs: { serviceBand: 'BIII_DAB', freqRangeMhz: [174, 230], gainDbi: 8, frontToBackRatioDb: 15 },
    powerSpecs: { dcPass: false },
    price: { amountEur: 32.0, isDidactic: true, source: "Estimació didàctica de referència d'aula", date: CONSULTED_ANT },
    datasheetUrl: URL_1050,
    dimensionsMm: { width: 556, height: 695, depth: 115 },
    provenance: [
      antProv('freqRangeMhz', '174–230', 'MHz (canals 5–12)', 'PSH01230005', URL_1050),
      antProv('gainDbi', 8, 'dBi', 'PSH01230005', URL_1050),
      antProv('frontToBackRatioDb', '>15', 'dB', 'PSH01230005', URL_1050),
      antProv('dimensionsMm', '556 x 695 x 115', 'mm', 'PSH01230005', URL_1050),
    ],
    unknownFields: [NO_TDT_NOTICE],
  },
  {
    id: 'iskra-dab-fm-f',
    family: 'antenna',
    subtype: 'antenna_fm_dab',
    manufacturer: 'Iskra',
    reference: 'DAB+FM F',
    nameCa: 'Antena combinada FM + DAB omnidireccional (Iskra DAB+FM F)',
    nameEs: 'Antena combinada FM + DAB omnidireccional (Iskra DAB+FM F)',
    descriptionCa:
      'Antena omnidireccional combinada per a FM i DAB+ amb una sola sortida coaxial F. Guany FM −0,8 dBi; DAB+ 2,2 dBi.',
    isDidactic: false,
    activeInPhase1: true,
    ports: buildAntennaPorts(),
    rfSpecs: { serviceBand: 'FM_DAB', freqRangeMhz: [87.5, 240], gainDbi: 2.2 },
    powerSpecs: { dcPass: false },
    price: { amountEur: 45.0, isDidactic: true, source: "Estimació didàctica de referència d'aula", date: CONSULTED_ANT },
    datasheetUrl: URL_ISKRA,
    provenance: [
      antProv('gainDbi', '2,2 (DAB+) / −0,8 (FM)', 'dBi', 'Iskra DAB+FM F', URL_ISKRA),
      antProv('freqRangeMhz', 'FM + DAB+ (banda III)', 'MHz', 'Iskra DAB+FM F', URL_ISKRA),
    ],
    unknownFields: [
      {
        field: 'dimensionsMm',
        didacticFallbackValue: '—',
        unit: 'mm',
        reasonCa: 'La documentació d’Iskra consultada no indica les dimensions.',
      },
      NO_TDT_NOTICE,
      {
        field: 'freqRangeMhz',
        didacticFallbackValue: '87,5–240',
        unit: 'MHz',
        reasonCa: 'La pàgina del fabricant indica les bandes FM i DAB+ sense límits numèrics; es prenen els límits habituals de la FM i de la banda III.',
      },
      {
        field: 'price',
        didacticFallbackValue: 45,
        unit: '€',
        reasonCa: 'Televés no té cap antena combinada FM + DAB al catàleg; es fa servir aquest model d’Iskra amb preu didàctic.',
      },
    ],
  },
  {
    id: 'televes-7903-7475',
    family: 'antenna',
    subtype: 'dish_sat',
    manufacturer: 'Televés',
    reference: '7903',
    commercialName: 'QSD85 + LNB 7475',
    components: [
      { reference: '7903', commercialName: 'QSD85', nameCa: 'Parabòlica offset d’alumini 85 × 95 cm', quantity: 1 },
      { reference: '7475', commercialName: 'LNB universal', nameCa: 'LNB universal d’una sortida (OL 9,75 / 10,6 GHz)', quantity: 1 },
    ],
    nameCa: 'Parabòlica offset QSD85 (Televés 7903) amb LNB universal (Televés 7475)',
    nameEs: 'Parabólica offset QSD85 (Televés 7903) con LNB universal (Televés 7475)',
    descriptionCa:
      'Antena parabòlica offset d’alumini de 85 × 95 cm (guany 39,5 dBi a 11,75 GHz, 10,7–12,75 GHz) amb LNB universal d’una sortida (OL 9,75 / 10,6 GHz, figura de soroll 0,3 dB). La sortida F de l’LNB lliura la FI de satèl·lit (950–2150 MHz).',
    isDidactic: false,
    activeInPhase1: true,
    ports: buildAntennaPorts(),
    rfSpecs: { serviceBand: 'SAT_FI', freqRangeMhz: [950, 2150], gainDbi: 39.5, noiseFigureDb: 0.3 },
    powerSpecs: { dcPass: true, currentConsumptionMa: 90 },
    price: { amountEur: 78.0, isDidactic: true, source: "Estimació didàctica de referència d'aula", date: CONSULTED_ANT },
    datasheetUrl: URL_QSD85,
    dimensionsMm: { width: 850, height: 955, depth: 600 },
    provenance: [
      antProv('gainDbi', 39.5, 'dBi a 11,75 GHz', 'QSD85 7903xx', URL_QSD85, 'Banda 10,7–12,75 GHz; angle offset 27,2°; F/D 0,6'),
      antProv('dimensionsMm', '850 x 955', 'mm (plat)', 'QSD85 7903xx', URL_QSD85),
      antProv('noiseFigureDb', 0.3, 'dB (LNB)', 'LNB single 7475', URL_LNB, 'Oscil·lador local 9,75 GHz (sense to 22 kHz) / 10,6 GHz (amb to)'),
    ],
    unknownFields: [
      NO_TDT_NOTICE,
      {
        field: 'powerSpecs',
        didacticFallbackValue: '90 mA pel coaxial',
        unit: 'mA',
        reasonCa:
          'L’LNB s’alimenta pel mateix coaxial (13/18 V des del mòdul FI 508012); el simulador no calcula aquesta telealimentació.',
      },
      {
        field: 'dimensionsMm.depth',
        didacticFallbackValue: 600,
        unit: 'mm',
        reasonCa: 'La fitxa no indica la profunditat del conjunt plat + braç de l’LNB; valor orientatiu.',
      },
    ],
  },
];
