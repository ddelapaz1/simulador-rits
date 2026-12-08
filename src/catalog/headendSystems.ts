import type { CatalogEquipmentModel, ParameterProvenance } from '../contracts';
import { buildLoad75OhmPorts, buildMonocanalPorts, buildPowerSupplyPorts, buildZBridgePorts } from './portTemplates';

/**
 * Monocanals Alcad 905-ZG i Fagor NEX, pont Z de Fagor i fonts d'alimentació
 * d'Ikusi i Fagor (ampliació del catàleg 2026-12-07).
 */

const CONSULTED_AT = '2026-12-07';

const URL_ZG421 = 'https://www.alcadelectronics.com/en/product/sheet/858';
const URL_ZG421_SHOP =
  'https://orbitadigital.com/en/satellite-terrestrial/amplification/8889-alcad-zg-421-ampli-uhf-adjacent-50db.html';
const URL_NEX645 = 'https://www.fagorelectronica.com/site/assets/files/15850/nex645-33.pdf';
const URL_FAGOR_ACC = 'https://www.fagorelectronica.com/site/assets/files/16297/accesorios.pdf';
const URL_SPS523 = 'https://fagorelectronica.com/site/assets/files/15845/sps523-37.pdf';
const URL_IKUSI_2250 = 'https://tdtprofesional.com/en/24v-power-supply-for-ikusi-szb-mono-channel-headend.html';
const URL_SZB214_GUIDE = 'https://www.kosmosat.gr/pdf/TRIAX®_SZB-214_Installation_Guide_EN.pdf';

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

export const HEADEND_SYSTEM_ITEMS: CatalogEquipmentModel[] = [
  // ── A3 · Monocanal Alcad sèrie 905-ZG ─────────────────────────────────
  {
    id: 'alcad-zg-421',
    family: 'monocanal',
    manufacturer: 'Alcad',
    reference: '9050039',
    commercialName: 'ZG-421',
    nameCa: 'Amplificador monocanal UHF canal adjacent 50 dB (Alcad ZG-421)',
    nameEs: 'Amplificador monocanal UHF canal adyacente 50 dB (Alcad ZG-421)',
    descriptionCa:
      'Mòdul monocanal UHF de la sèrie 905-ZG per a canals adjacents: 3 filtres de cavitat d’entrada, amplificador i 2 filtres de sortida, guany 50 dB. El canal es fixa de fàbrica en fer la comanda (al simulador es pot triar). Es subministra amb els ponts de mescla i desmescla (família ALCAD_ZG) i el cable d’alimentació.',
    isDidactic: false,
    activeInPhase1: true,
    // Connectors IEC femella de 9,5 mm segons la foto del frontal 905-ZG (no són F).
    ports: buildMonocanalPorts('ALCAD_ZG', 'IEC_female'),
    rackMount: { system: 'DID', widthSlots: 1 },
    rfSpecs: {
      freqRangeMhz: [470, 694],
      channelsSupported: [21, 48],
      channelBandwidthMhz: 8,
      nominalGainDb: 50,
      gainRegulationRangeDb: [30, 50],
      gainStepDb: 0.5,
      inputLoopLossDb: 1.5,
      outputThroughLossDb: 1.0,
      maxInputDbuv: 85,
      maxOutputDbuv: 115,
      maxOutputMethod: 'DIDACTIC_MODEL',
      multichannelBackoffFormula: 'didactic_7_5_log',
      noiseFigureDb: 9,
      zBridgeFamily: 'ALCAD_ZG',
    },
    powerSpecs: { supplyVoltageVdc: 24, currentConsumptionMa: 150, requiresExternalPsu: true },
    price: {
      amountEur: 112.15,
      isDidactic: false,
      source: 'Orbita Digital (PVP IVA incl., preu rebaixat; PVP de referència 172,55 €)',
      date: CONSULTED_AT,
    },
    datasheetUrl: URL_ZG421,
    provenance: [
      prov('nominalGainDb', 50, 'dB', 'Alcad 905 · ZG-421', 'Fitxa de producte «Ampli UHF adjacent G=50dB» (Code 9050039)', URL_ZG421),
      prov('freqRangeMhz', 'UHF (canal a la comanda)', 'MHz', 'Alcad 905 · ZG-421', 'Fitxa de producte, «Description»', URL_ZG421),
      prov('zBridgeFamily', 'Ponts de mescla/desmescla inclosos', '—', 'Alcad 905 · ZG-421', 'Fitxa de producte, «Characteristics»', URL_ZG421),
      prov('price', 112.15, 'EUR (PVP IVA incl.)', 'Orbita Digital · alcad-9050039', 'Fitxa de botiga (EAN 8425988005694)', URL_ZG421_SHOP),
    ],
    unknownFields: [
      {
        field: 'gainRegulationRangeDb',
        didacticFallbackValue: '30–50',
        unit: 'dB',
        reasonCa:
          'La fitxa Alcad no publica el marge de regulació; la imatge del frontal mostra un regulador 0 … −20 dB, que es modela com a 30–50 dB de guany.',
      },
      {
        field: 'maxOutputDbuv',
        didacticFallbackValue: 115,
        unit: 'dBµV',
        reasonCa: 'La fitxa Alcad només diu «High gain and output level» sense xifra; s’aplica un valor didàctic.',
      },
      {
        field: 'noiseFigureDb',
        didacticFallbackValue: 9,
        unit: 'dB',
        reasonCa: 'La fitxa Alcad no publica la figura de soroll; valor didàctic típic d’un monocanal de cavitats.',
      },
      {
        field: 'maxInputDbuv',
        didacticFallbackValue: 85,
        unit: 'dBµV',
        reasonCa: 'La fitxa Alcad no indica el nivell màxim d’entrada.',
      },
      {
        field: 'inputLoopLossDb',
        didacticFallbackValue: 1.5,
        unit: 'dB',
        reasonCa: 'La fitxa Alcad no quantifica la pèrdua del pas de desmescla d’entrada.',
      },
      {
        field: 'outputThroughLossDb',
        didacticFallbackValue: 1.0,
        unit: 'dB',
        reasonCa: 'La fitxa Alcad no quantifica la pèrdua del pas d’automescla de sortida.',
      },
      {
        field: 'powerSpecs',
        didacticFallbackValue: '24 Vcc / 150 mA',
        unit: 'Vdc / mA',
        reasonCa: 'El frontal indica +24 V però la fitxa no publica el consum; s’aplica 150 mA didàctic.',
      },
      {
        field: 'dimensionsMm',
        didacticFallbackValue: '—',
        unit: 'mm',
        reasonCa: 'La fitxa de producte Alcad no inclou les dimensions del mòdul.',
      },
      {
        field: 'ports',
        didacticFallbackValue: 'IEC femella 9,5 mm',
        unit: '—',
        reasonCa:
          'La fitxa no indica el tipus de connector; a la foto del frontal 905-ZG les entrades i sortides són preses IEC (anella moletejada, sense rosca), no F. Els ponts de mescla són tubs en U amb clavilla IEC.',
      },
    ],
  },

  // ── A3 · Monocanal Fagor NEXUM ────────────────────────────────────────
  {
    id: 'fagor-nex-645',
    family: 'monocanal',
    manufacturer: 'Fagor',
    reference: '34121xx',
    commercialName: 'NEX 645',
    nameCa: 'Amplificador monocanal DVB-T NEXUM 53 dB (Fagor NEX 645)',
    nameEs: 'Amplificador monocanal DVB-T NEXUM 53 dB (Fagor NEX 645)',
    descriptionCa:
      'Mòdul monocanal de la sèrie NEXUM per a canal adjacent (C21–69, 8 MHz): guany 53 dB, regulació manual de sortida de 20 dB, sortida màxima 118 dBµV COFDM (IMD3 −35 dB) / 125 dBµV DIN K, entrada operativa 65–95 dBµV, figura de soroll 11 dB, 24 Vcc / 125 mA. Desmescla d’entrada i automescla de sortida amb pont F-F de 40 mm (Ref. 84034).',
    isDidactic: false,
    activeInPhase1: true,
    ports: buildMonocanalPorts('FAGOR_NEX'),
    rackMount: { system: 'DID', widthSlots: 1 },
    rfSpecs: {
      freqRangeMhz: [470, 862],
      channelsSupported: [21, 48],
      channelBandwidthMhz: 8,
      nominalGainDb: 53,
      gainRegulationRangeDb: [33, 53],
      gainStepDb: 0.5,
      inputLoopLossDb: 1.5,
      outputThroughLossDb: 1.0,
      maxInputDbuv: 95,
      maxOutputDbuv: 118,
      maxOutputMethod: 'EN50083_3_IMD3_35dB_2x',
      multichannelBackoffFormula: 'didactic_7_5_log',
      noiseFigureDb: 11,
      adjacentRejectionDb: 30,
      returnLossZDb: 9,
      zBridgeFamily: 'FAGOR_NEX',
    },
    powerSpecs: { supplyVoltageVdc: 24, currentConsumptionMa: 125, requiresExternalPsu: true },
    price: { amountEur: 95.0, isDidactic: true, source: DIDACTIC_PRICE_SOURCE, date: CONSULTED_AT },
    datasheetUrl: URL_NEX645,
    provenance: [
      prov('freqRangeMhz', 'C21…69 (8 MHz)', 'MHz', 'Catàleg Fagor · Serie NEXUM', 'p. 41, taula NEX 645 (Ref. 34121…69)', URL_NEX645,
        'El simulador limita el canal a C21–48 (TDT després del segon dividend digital).'),
      prov('nominalGainDb', 53, 'dB', 'Catàleg Fagor · Serie NEXUM', 'p. 41, taula NEX 645', URL_NEX645),
      prov('gainRegulationRangeDb', '20 (regulació manual de sortida)', 'dB', 'Catàleg Fagor · Serie NEXUM', 'p. 41, taula NEX 645', URL_NEX645),
      prov('maxOutputDbuv', '118 (COFDM, IMD3 −35 dB) / 125 (DIN K)', 'dBµV', 'Catàleg Fagor · Serie NEXUM', 'p. 41, taula NEX 645', URL_NEX645),
      prov('maxInputDbuv', '65…95 (rang operatiu)', 'dBµV', 'Catàleg Fagor · Serie NEXUM', 'p. 41, taula NEX 645', URL_NEX645,
        'Es pren el límit superior del rang operatiu d’entrada com a nivell màxim.'),
      prov('noiseFigureDb', 11, 'dB', 'Catàleg Fagor · Serie NEXUM', 'p. 41, taula NEX 645', URL_NEX645),
      prov('adjacentRejectionDb', '30 a fc ± 8 MHz / 60 a ± 16 MHz', 'dB', 'Catàleg Fagor · Serie NEXUM', 'p. 41, selectivitat', URL_NEX645),
      prov('returnLossZDb', 9, 'dB', 'Catàleg Fagor · Serie NEXUM', 'p. 41, taula NEX 645', URL_NEX645),
      prov('powerSpecs', '24 Vcc / 125 mA', 'Vdc / mA', 'Catàleg Fagor · Serie NEXUM', 'p. 41, taula NEX 645', URL_NEX645),
    ],
    unknownFields: [
      {
        field: 'inputLoopLossDb',
        didacticFallbackValue: 1.5,
        unit: 'dB',
        reasonCa: 'El catàleg Fagor (p. 41) no quantifica la pèrdua del pas de desmescla d’entrada.',
      },
      {
        field: 'outputThroughLossDb',
        didacticFallbackValue: 1.0,
        unit: 'dB',
        reasonCa: 'El catàleg Fagor (p. 41) no quantifica la pèrdua del pas d’automescla de sortida.',
      },
      {
        field: 'dimensionsMm',
        didacticFallbackValue: '195 x 70 x 32 (embalatge)',
        unit: 'mm',
        reasonCa: 'El catàleg només dona les dimensions de l’embalatge (195 × 70 × 32 mm), no les del mòdul.',
      },
      {
        field: 'price',
        didacticFallbackValue: 95,
        unit: '€',
        reasonCa: 'El catàleg Fagor no inclou tarifa; s’aplica una estimació didàctica.',
      },
    ],
  },

  // ── Pont Z de Fagor (família FAGOR_NEX) ──────────────────────────────
  {
    id: 'fagor-pmd-ffn',
    family: 'interconnect',
    subtype: 'bridge_z',
    manufacturer: 'Fagor',
    reference: '84034',
    commercialName: 'PMD FFN',
    nameCa: 'Pont de mescla/desmescla F-F 40 mm NEXUM (Fagor PMD FFN)',
    nameEs: 'Puente de mezcla/desmezcla F-F 40 mm NEXUM (Fagor PMD FFN)',
    descriptionCa:
      'Coaxial rígid de 75 Ω F(m)–F(m) amb pas de 40 mm per a la mescla i desmescla entre mòduls Fagor NEXUM (família FAGOR_NEX).',
    isDidactic: false,
    activeInPhase1: true,
    ports: buildZBridgePorts('FAGOR_NEX'),
    rfSpecs: { freqRangeMhz: [5, 862], bridgeInsertionLossDb: 0.2, zBridgeFamily: 'FAGOR_NEX' },
    powerSpecs: { dcPass: false },
    price: { amountEur: 4.0, isDidactic: true, source: DIDACTIC_PRICE_SOURCE, date: CONSULTED_AT },
    datasheetUrl: URL_FAGOR_ACC,
    provenance: [
      prov('zBridgeFamily', 'Pas 40 mm · Sistema Nexum · F(m)–F(m) 75 Ω', 'mm', 'Catàleg Fagor · Accesorios', 'p. 101, «Puente mezcla-desmezcla 75 Ω F-F» (Ref. 84034)', URL_FAGOR_ACC),
    ],
    unknownFields: [
      {
        field: 'bridgeInsertionLossDb',
        didacticFallbackValue: 0.2,
        unit: 'dB',
        reasonCa: 'El catàleg de Fagor no publica la pèrdua del pont; es modela 0,2 dB per salt com els altres ponts.',
      },
      {
        field: 'dimensionsMm',
        didacticFallbackValue: '—',
        unit: 'mm',
        reasonCa: 'El catàleg d’accessoris de Fagor (p. 101) només indica el pas del pont (40 mm).',
      },
      {
        field: 'freqRangeMhz',
        didacticFallbackValue: '5–862',
        unit: 'MHz',
        reasonCa: 'El catàleg no indica la banda del pont; s’assumeix la banda terrestre dels mòduls NEXUM.',
      },
    ],
  },

  // ── A4 · Fonts d'alimentació d'Ikusi i Fagor ─────────────────────────
  {
    id: 'ikusi-2250',
    family: 'accessory_power',
    subtype: 'power_supply',
    manufacturer: 'Ikusi',
    reference: '2250',
    commercialName: 'SZB-214',
    nameCa: "Font d'alimentació 24 Vcc / 4,5 A per a capçalera SZB (Ikusi 2250)",
    nameEs: 'Fuente de alimentación 24 Vcc / 4,5 A para cabecera SZB (Ikusi 2250)',
    descriptionCa:
      'Font commutada de +24 Vcc i 4,5 A màxims (100–240 Vca) per alimentar una capçalera de monocanals Ikusi SZB. Arrencada suau: la sortida s’activa uns 7 s després de connectar-la a la xarxa.',
    isDidactic: false,
    activeInPhase1: true,
    ports: buildPowerSupplyPorts(),
    rfSpecs: { freqRangeMhz: [0, 0] },
    powerSpecs: { supplyVoltageVdc: 24, maxOutputCurrentMa: 4500 },
    price: {
      amountEur: 72.27,
      isDidactic: true,
      source: 'tdtprofesional.com, SKU IKU2250 (PVP IVA incl., preu de distribuïdor no verificat)',
      date: CONSULTED_AT,
    },
    datasheetUrl: URL_SZB214_GUIDE,
    provenance: [
      prov('supplyVoltageVdc', 24, 'Vdc', 'TRIAX SZB-214 Installation Guide', 'Especificacions de la font (Ref. 2250)', URL_SZB214_GUIDE),
      prov('maxOutputCurrentMa', 4500, 'mA', 'TRIAX SZB-214 Installation Guide', 'Especificacions de la font (Ref. 2250)', URL_SZB214_GUIDE,
        'Arrencada suau: +24 Vcc disponibles ~7 s després de connectar a la xarxa.'),
      prov('price', 72.27, 'EUR (PVP IVA incl.)', 'tdtprofesional.com · IKU2250', 'Fitxa de botiga', URL_IKUSI_2250),
    ],
    unknownFields: [
      {
        field: 'dimensionsMm',
        didacticFallbackValue: '—',
        unit: 'mm',
        reasonCa: 'La fitxa del distribuïdor dona mides sense unitats; no es consignen fins a tenir la fitxa oficial d’Ikusi.',
      },
    ],
  },
  {
    id: 'fagor-sps-523',
    family: 'accessory_power',
    subtype: 'power_supply',
    manufacturer: 'Fagor',
    reference: '69523',
    commercialName: 'SPS 523',
    nameCa: "Font d'alimentació NEXUM 24 Vcc / 2,3 A (Fagor SPS 523)",
    nameEs: 'Fuente de alimentación NEXUM 24 Vcc / 2,3 A (Fagor SPS 523)',
    descriptionCa:
      'Font d’alimentació de la capçalera Fagor NEXUM: 195–265 Vca, 65 W, sortida 24 Vcc amb corrent màxim de 2,3 A.',
    isDidactic: false,
    activeInPhase1: true,
    ports: buildPowerSupplyPorts(),
    rfSpecs: { freqRangeMhz: [0, 0] },
    powerSpecs: { supplyVoltageVdc: 24, maxOutputCurrentMa: 2300 },
    price: { amountEur: 120.0, isDidactic: true, source: DIDACTIC_PRICE_SOURCE, date: CONSULTED_AT },
    datasheetUrl: URL_SPS523,
    provenance: [
      prov('supplyVoltageVdc', 24, 'Vdc', 'Manual SPS 523 / 610 / 620', 'Taula de característiques (Ref. 69523)', URL_SPS523),
      prov('maxOutputCurrentMa', 2300, 'mA', 'Manual SPS 523 / 610 / 620', 'Taula de característiques (2,3 A; 65 W; 195–265 Vca)', URL_SPS523),
    ],
    unknownFields: [
      {
        field: 'dimensionsMm',
        didacticFallbackValue: '—',
        unit: 'mm',
        reasonCa: 'El manual de la SPS 523 no inclou les dimensions.',
      },
      {
        field: 'price',
        didacticFallbackValue: 120,
        unit: '€',
        reasonCa: 'No s’ha trobat tarifa oficial de Fagor; s’aplica una estimació didàctica.',
      },
    ],
  },
  // ── Càrrega IEC per als busos dels mòduls Alcad 905-ZG ─────────────────
  {
    id: 'did-load-iec',
    family: 'passive',
    subtype: 'load_75ohm',
    manufacturer: 'DIDÀCTIC',
    reference: 'DID-LOAD-IEC',
    nameCa: 'Càrrega terminal 75 Ω IEC mascle (DID-LOAD-IEC)',
    nameEs: 'Carga terminal 75 Ω IEC macho (DID-LOAD-IEC)',
    descriptionCa:
      'Càrrega de 75 Ω amb clavilla IEC mascle de 9,5 mm per tancar les preses IEC lliures dels busos dels mòduls Alcad 905-ZG. Element didàctic: no s’ha pogut verificar el codi comercial d’Alcad.',
    isDidactic: true,
    activeInPhase1: true,
    ports: buildLoad75OhmPorts('IEC_male'),
    rfSpecs: { freqRangeMhz: [5, 862] },
    powerSpecs: { dcPass: false },
    price: { amountEur: 2.0, isDidactic: true, source: "Tarifa didàctica interna d'aula", date: CONSULTED_AT },
    provenance: [],
    unknownFields: [],
  },
];
