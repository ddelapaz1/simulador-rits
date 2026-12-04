import fs from 'node:fs';
import path from 'node:path';
import { PDFDocument } from 'pdf-lib';
import { describe, expect, it } from 'vitest';
import type {
  CatalogEquipmentModel,
  PracticeScenario,
  ProjectDocument,
  ProjectVerificationSummary,
  SimulationResult,
} from '../../src/contracts';
import { generateReportPdf, wrapTextToLines, type PdfFontBuffers } from '../../src/pdf';
import { PRACTICA_01_SCENARIO } from '../../src/scenarios/practica01';
import referenceFixture from '../../src/scenarios/fixtures/practica-01-referencia-contrato.json';

const ROOT_DIR = path.resolve(__dirname, '../..');

function loadFonts(): PdfFontBuffers {
  const fontsDir = path.join(ROOT_DIR, 'public', 'fonts');
  return {
    regular: new Uint8Array(fs.readFileSync(path.join(fontsDir, 'DejaVuSans.ttf'))),
    bold: new Uint8Array(fs.readFileSync(path.join(fontsDir, 'DejaVuSans-Bold.ttf'))),
  };
}

function buildMockCatalogMap(): Record<string, CatalogEquipmentModel> {
  return {
    'televes-149221': {
      id: 'televes-149221',
      family: 'antenna_uhf',
      manufacturer: 'Televés',
      reference: '149221',
      nameCa: 'Antena UHF DAT BOSS (Televés 149221)',
      nameEs: 'Antena UHF DAT BOSS (Televés 149221)',
      descriptionCa: 'Antena receptora UHF C21–C48.',
      isDidactic: false,
      activeInPhase1: true,
      ports: [
        {
          id: 'rf_out',
          labelCa: 'Sortida RF (75 Ω)',
          labelEs: 'Salida RF (75 Ω)',
          role: 'rf',
          direction: 'out',
          connector: 'F_female',
          acceptedLinkTypes: ['coax_rg6', 'direct_f'],
          impedanceOhm: 75,
          maxConnections: 1,
        },
      ],
      rfSpecs: { freqRangeMhz: [470, 694], gainDbi: 17.5 },
      price: { amountEur: 68.5, isDidactic: true, source: 'Tarifa didàctica', date: '2026-12-04' },
      provenance: [],
      unknownFields: [],
    },
    'televes-549812': {
      id: 'televes-549812',
      family: 'accessory_power',
      subtype: 'power_supply',
      manufacturer: 'Televés',
      reference: '549812',
      nameCa: "Font d'alimentació T12 24 Vcc / 2,5 A",
      nameEs: 'Fuente de alimentación T12 24 Vcc / 2,5 A',
      descriptionCa: 'Font commutada 24 Vcc.',
      isDidactic: false,
      activeInPhase1: true,
      ports: [
        {
          id: 'dc_out',
          labelCa: 'Sortida +24 Vcc',
          labelEs: 'Salida +24 Vcc',
          role: 'dc_power',
          direction: 'out',
          connector: 'DC_bus',
          acceptedLinkTypes: ['dc_power'],
          impedanceOhm: null,
          maxConnections: 16,
        },
      ],
      rfSpecs: { freqRangeMhz: [0, 0] },
      powerSpecs: { supplyVoltageVdc: 24, maxOutputCurrentMa: 2500 },
      price: { amountEur: 125.0, isDidactic: true, source: 'Tarifa didàctica', date: '2026-12-04' },
      provenance: [],
      unknownFields: [],
    },
    'televes-509812': {
      id: 'televes-509812',
      family: 'monocanal_uhf',
      manufacturer: 'Televés',
      reference: '509812',
      nameCa: 'Amplificador monocanal T12 (Televés 509812)',
      nameEs: 'Amplificador monocanal T12 (Televés 509812)',
      descriptionCa: 'Mòdul monocanal UHF amb bus Z T12.',
      isDidactic: false,
      activeInPhase1: true,
      ports: [
        {
          id: 'rf_in_a',
          labelCa: 'Entrada RF A (bus Z)',
          labelEs: 'Entrada RF A (bus Z)',
          role: 'rf',
          direction: 'in',
          connector: 'F_female',
          acceptedLinkTypes: ['coax_rg6', 'bridge_z', 'direct_f'],
          zBridgeFamily: 'T12',
          impedanceOhm: 75,
          maxConnections: 1,
          requires75OhmTerminationWhenUnused: true,
        },
        {
          id: 'rf_in_b',
          labelCa: 'Pas / desmescla RF B (bus Z)',
          labelEs: 'Paso / desmezcla RF B (bus Z)',
          role: 'rf',
          direction: 'loop_out',
          connector: 'F_female',
          acceptedLinkTypes: ['coax_rg6', 'bridge_z', 'direct_f'],
          zBridgeFamily: 'T12',
          impedanceOhm: 75,
          maxConnections: 1,
          requires75OhmTerminationWhenUnused: true,
        },
        {
          id: 'rf_out_a',
          labelCa: 'Mescla sortida RF A (bus Z)',
          labelEs: 'Mezcla salida RF A (bus Z)',
          role: 'rf',
          direction: 'mix_in',
          connector: 'F_female',
          acceptedLinkTypes: ['coax_rg6', 'bridge_z', 'direct_f'],
          zBridgeFamily: 'T12',
          impedanceOhm: 75,
          maxConnections: 1,
          requires75OhmTerminationWhenUnused: true,
        },
        {
          id: 'rf_out_b',
          labelCa: 'Sortida RF B (bus Z)',
          labelEs: 'Salida RF B (bus Z)',
          role: 'rf',
          direction: 'out',
          connector: 'F_female',
          acceptedLinkTypes: ['coax_rg6', 'bridge_z', 'direct_f'],
          zBridgeFamily: 'T12',
          impedanceOhm: 75,
          maxConnections: 1,
          requires75OhmTerminationWhenUnused: true,
        },
        {
          id: 'dc_in',
          labelCa: 'Alimentació +24 Vcc',
          labelEs: 'Alimentación +24 Vcc',
          role: 'dc_power',
          direction: 'in',
          connector: 'DC_bus',
          acceptedLinkTypes: ['dc_power'],
          impedanceOhm: null,
          maxConnections: 1,
        },
      ],
      rfSpecs: {
        freqRangeMhz: [470, 694],
        channelsSupported: [21, 48],
        nominalGainDb: 50,
        gainRegulationRangeDb: [20, 50],
        maxOutputDbuv: 120,
      },
      powerSpecs: { supplyVoltageVdc: 24, currentConsumptionMa: 85, requiresExternalPsu: true },
      price: { amountEur: 92.0, isDidactic: true, source: 'Tarifa didàctica', date: '2026-12-04' },
      provenance: [],
      unknownFields: [
        {
          field: 'outputThroughLossDb',
          didacticFallbackValue: 2.0,
          unit: 'dB',
          reasonCa: 'La fitxa comercial no publica la pèrdua de pas de sortida en Z.',
        },
      ],
    },
    'televes-4061': {
      id: 'televes-4061',
      family: 'passive',
      subtype: 'load_75ohm',
      manufacturer: 'Televés',
      reference: '4061',
      nameCa: 'Càrrega terminal 75 Ω F mascle (Televés 4061)',
      nameEs: 'Carga terminal 75 Ω F macho (Televés 4061)',
      descriptionCa: 'Càrrega adaptada 75 Ω.',
      isDidactic: false,
      activeInPhase1: true,
      ports: [
        {
          id: 'rf_term',
          labelCa: 'Connexió terminal 75 Ω',
          labelEs: 'Conexión terminal 75 Ω',
          role: 'rf',
          direction: 'bidirectional',
          connector: 'F_male',
          acceptedLinkTypes: ['direct_f'],
          impedanceOhm: 75,
          maxConnections: 1,
        },
      ],
      rfSpecs: { freqRangeMhz: [5, 2400] },
      price: { amountEur: 2.1, isDidactic: false, source: 'Catàleg referència', date: '2026-12-04' },
      provenance: [],
      unknownFields: [],
    },
    'rits-dist-out': {
      id: 'rits-dist-out',
      family: 'distribution_exit',
      subtype: 'rits_output',
      manufacturer: 'ICT',
      reference: 'RITS-OUT',
      nameCa: 'Sortida troncal cap a distribució RITS',
      nameEs: 'Salida troncal hacia distribución RITS',
      descriptionCa: 'Punt límit de capçalera RITS.',
      isDidactic: true,
      activeInPhase1: true,
      ports: [
        {
          id: 'rf_in',
          labelCa: 'Entrada RF troncal',
          labelEs: 'Entrada RF troncal',
          role: 'rf',
          direction: 'in',
          connector: 'F_female',
          acceptedLinkTypes: ['coax_rg6', 'direct_f'],
          impedanceOhm: 75,
          maxConnections: 1,
        },
      ],
      rfSpecs: { freqRangeMhz: [47, 862] },
      provenance: [],
      unknownFields: [],
    },
    'televes-5074': {
      id: 'televes-5074',
      family: 'accessory_power',
      subtype: 'bridge_z',
      manufacturer: 'Televés',
      reference: '5074',
      nameCa: 'Pont Z 40,8 mm T12 (Televés 5074)',
      nameEs: 'Puente Z 40,8 mm T12 (Televés 5074)',
      descriptionCa: 'Pont rígid T12.',
      isDidactic: false,
      activeInPhase1: true,
      ports: [],
      rfSpecs: { freqRangeMhz: [5, 2400], bridgeInsertionLossDb: 0.2, zBridgeFamily: 'T12' },
      price: { amountEur: 4.5, isDidactic: true, source: 'Tarifa didàctica', date: '2026-12-04' },
      provenance: [],
      unknownFields: [],
    },
    'televes-214102': {
      id: 'televes-214102',
      family: 'accessory_power',
      subtype: 'coax_rg6',
      manufacturer: 'Televés',
      reference: '214102',
      nameCa: 'Cable coaxial RG-6 T-100plus (Televés 214102)',
      nameEs: 'Cable coaxial RG-6 T-100plus (Televés 214102)',
      descriptionCa: 'Cable coaxial 75 Ω.',
      isDidactic: false,
      activeInPhase1: true,
      ports: [],
      rfSpecs: { freqRangeMhz: [47, 862] },
      price: { amountEur: 0.95, isDidactic: true, source: 'Estimació didàctica (€/m)', date: '2026-12-04' },
      provenance: [],
      unknownFields: [],
    },
  };
}

function buildMockSimulation(mode: 'passing' | 'failing' | 'incomplete'): SimulationResult {
  const muxes = PRACTICA_01_SCENARIO.muxes;
  if (mode === 'incomplete') {
    return {
      effectiveSeed: 'p01-incomplet',
      measurementPoints: {
        'ant-1:rf_out': {
          pointId: 'ant-1:rf_out',
          nodeId: 'ant-1',
          portId: 'rf_out',
          kind: 'antenna_out',
          labelCa: 'Sortida antena UHF',
          aggregatePowerDbuv: 72.1,
          channels: muxes.map((m) => ({
            muxId: m.muxId,
            channel: m.channel,
            frequencyMhz: 474 + 8 * (m.channel - 21),
            nature: m.nature,
            levelDbuv: m.baseLevelDbuv ?? 60,
            reliable: true,
            overloadFlags: [],
            trace: [
              { stageLabel: 'Captació antena UHF', deltaDb: 15.0, levelAfterDbuv: m.baseLevelDbuv ?? 60 },
            ],
          })),
        },
      },
      wiringErrors: [
        {
          id: 'we-1',
          severity: 'error',
          code: 'missing_rits_output',
          messageCa: 'Manca la connexió fins a la sortida troncal RITS.',
        },
      ],
      equipmentDiagnostics: [
        {
          nodeId: 'mono-1',
          modelId: 'televes-509812',
          code: 'unpowered',
          severity: 'error',
          messageCa: 'Mòdul monocanal sense alimentació de +24 Vcc.',
        },
      ],
      powerSummary: [],
      outletEstimates: [],
      headendOutputPointId: null,
    };
  }

  const outLevel = mode === 'passing' ? 96.0 : 116.5;
  const reliable = mode === 'passing';
  const overloadFlags = mode === 'failing' ? (['output_overload'] as const) : ([] as const);

  return {
    effectiveSeed: 'p01-alumne-referencia',
    headendOutputPointId: 'rits-out:rf_in',
    measurementPoints: {
      'ant-1:rf_out': {
        pointId: 'ant-1:rf_out',
        nodeId: 'ant-1',
        portId: 'rf_out',
        kind: 'antenna_out',
        labelCa: 'Sortida antena UHF',
        aggregatePowerDbuv: 72.4,
        channels: muxes.map((m) => ({
          muxId: m.muxId,
          channel: m.channel,
          frequencyMhz: 474 + 8 * (m.channel - 21),
          nature: m.nature,
          levelDbuv: m.baseLevelDbuv ?? 60,
          reliable: true,
          overloadFlags: [],
          trace: [
            { stageLabel: 'Antena UHF (17,5 dBi)', deltaDb: 2.5, levelAfterDbuv: m.baseLevelDbuv ?? 60 },
          ],
        })),
      },
      'mono-1:rf_in_a': {
        pointId: 'mono-1:rf_in_a',
        nodeId: 'mono-1',
        portId: 'rf_in_a',
        kind: 'equipment_port',
        labelCa: 'Entrada capçalera (mono-1)',
        aggregatePowerDbuv: 71.0,
        channels: muxes.map((m) => ({
          muxId: m.muxId,
          channel: m.channel,
          frequencyMhz: 474 + 8 * (m.channel - 21),
          nature: m.nature,
          levelDbuv: (m.baseLevelDbuv ?? 60) - 1.4,
          reliable: true,
          overloadFlags: [],
          trace: [],
        })),
      },
      'rits-out:rf_in': {
        pointId: 'rits-out:rf_in',
        nodeId: 'rits-out',
        portId: 'rf_in',
        kind: 'headend_output',
        labelCa: 'Sortida troncal RITS',
        aggregatePowerDbuv: outLevel + 6.0,
        channels: muxes.map((m, idx) => ({
          muxId: m.muxId,
          channel: m.channel,
          frequencyMhz: 474 + 8 * (m.channel - 21),
          nature: m.nature,
          levelDbuv: outLevel + (idx === 1 && mode === 'failing' ? 2.5 : 0),
          reliable,
          overloadFlags: [...overloadFlags],
          trace: [
            {
              stageNodeId: 'ant-1',
              stageLabel: 'Antena Televés 149221',
              deltaDb: 2.5,
              levelAfterDbuv: m.baseLevelDbuv ?? 60,
            },
            {
              stageLabel: 'Cable RG-6 (10 m)',
              deltaDb: -1.4,
              levelAfterDbuv: (m.baseLevelDbuv ?? 60) - 1.4,
            },
            {
              stageNodeId: `mono-${idx + 1}`,
              stageLabel: `Monocanal C${m.channel} (+40 dB)`,
              deltaDb: 40.0,
              levelAfterDbuv: outLevel + 2.2,
            },
            {
              stageLabel: 'Pas bus sortida Z [Est. didàctica]',
              deltaDb: -2.2,
              levelAfterDbuv: outLevel,
              isDidacticEstimate: true,
              note: 'Valor didàctic aplicat per absència a fitxa',
            },
          ],
        })),
      },
    },
    wiringErrors: [],
    equipmentDiagnostics:
      mode === 'failing'
        ? [
            {
              nodeId: 'mono-2',
              modelId: 'televes-509812',
              code: 'output_overload',
              severity: 'error',
              channel: 28,
              measuredValue: 119.0,
              limitValue: 113.0,
              messageCa: 'Sobrecàrrega a la sortida del mòdul (supera el límit ICT 113 dBµV).',
            },
          ]
        : [],
    powerSummary: [
      {
        psuNodeId: 'psu-1',
        psuModelId: 'televes-549812',
        maxOutputCurrentMa: 2500,
        totalLoadMa: 340,
        overloaded: false,
        failedByFault: false,
        fedNodeIds: ['mono-1', 'mono-2', 'mono-3', 'mono-4'],
      },
    ],
    outletEstimates: [
      {
        outletId: 'presa-favorable',
        labelCa: 'Presa més favorable',
        channels: muxes.map((m) => ({
          muxId: m.muxId,
          channel: m.channel,
          frequencyMhz: 474 + 8 * (m.channel - 21),
          nature: m.nature,
          levelDbuv: outLevel - 31.0,
          reliable,
          overloadFlags: [...overloadFlags],
          trace: [],
        })),
      },
      {
        outletId: 'presa-desfavorable',
        labelCa: 'Presa més desfavorable',
        channels: muxes.map((m) => ({
          muxId: m.muxId,
          channel: m.channel,
          frequencyMhz: 474 + 8 * (m.channel - 21),
          nature: m.nature,
          levelDbuv: outLevel - 43.0,
          reliable,
          overloadFlags: [...overloadFlags],
          trace: [],
        })),
      },
    ],
  };
}

function buildMockVerification(mode: 'passing' | 'failing' | 'incomplete'): ProjectVerificationSummary {
  if (mode === 'incomplete') {
    return {
      profileId: 'ict-rd346-2025-vigente',
      profileVersion: '1.0.0',
      globalApplicablePass: false,
      hasIncompleteMontage: true,
      counts: { compleix: 0, no_compleix: 0, no_avaluable: 3, no_aplica: 1 },
      rules: [
        {
          id: 'ict-max-headend-output',
          layer: 'ict_regulation',
          titleCa: 'Nivell màxim a sortida de capçalera COFDM-TV',
          status: 'no_avaluable',
          measuredValue: null,
          roundedValue: null,
          limitDisplay: '≤ 113 dBµV',
          unit: 'dBµV',
          operator: '<=',
          evaluationPointCa: 'Sortida de capçalera',
          sourceCitation: 'RD 346/2011 Annex I ap. 4.5 (mod. RD 250/2025)',
          causeCa: 'Muntatge incomplet: no arriba senyal a la sortida troncal RITS.',
        },
        {
          id: 'ict-outlet-window',
          layer: 'ict_regulation',
          titleCa: 'Nivell a presa d’usuari COFDM-TV',
          status: 'no_avaluable',
          measuredValue: null,
          roundedValue: null,
          limitDisplay: '47–70 dBµV',
          unit: 'dBµV',
          operator: 'between',
          evaluationPointCa: 'Preses d’usuari',
          sourceCitation: 'RD 346/2011 Annex I ap. 4.5',
        },
      ],
      unevaluatedQualityParamsCa: ['MER (≥ 21 dB)', 'BER post-Viterbi', 'Relació C/N'],
    };
  }

  const failing = mode === 'failing';
  return {
    profileId: 'ict-rd346-2025-vigente',
    profileVersion: '1.0.0',
    globalApplicablePass: !failing,
    hasIncompleteMontage: false,
    counts: failing
      ? { compleix: 2, no_compleix: 2, no_avaluable: 0, no_aplica: 1 }
      : { compleix: 4, no_compleix: 0, no_avaluable: 0, no_aplica: 1 },
    rules: [
      {
        id: 'ict-max-headend-output',
        layer: 'ict_regulation',
        titleCa: 'Nivell màxim a sortida de capçalera COFDM-TV',
        status: failing ? 'no_compleix' : 'compleix',
        measuredValue: failing ? 119.0 : 96.0,
        roundedValue: failing ? 119.0 : 96.0,
        limitDisplay: '≤ 113 dBµV',
        unit: 'dBµV',
        operator: '<=',
        evaluationPointCa: 'Sortida de capçalera',
        channel: 28,
        muxId: 'MPE2',
        sourceCitation: 'RD 346/2011 Annex I ap. 4.5',
        ...(failing ? { causeCa: 'Supera el límit de 113 dBµV per excés de guany.' } : {}),
      },
      {
        id: 'ict-tilt-general',
        layer: 'ict_regulation',
        titleCa: 'Desnivell màxim entre canals COFDM-TV',
        status: 'compleix',
        measuredValue: 0.4,
        roundedValue: 0.4,
        limitDisplay: '≤ 3,0 dB',
        unit: 'dB',
        operator: '<=',
        evaluationPointCa: 'Sortida de capçalera',
        sourceCitation: 'RD 346/2011 Annex I ap. 4.5',
      },
      {
        id: 'ict-outlet-window',
        layer: 'ict_regulation',
        titleCa: 'Nivell a presa d’usuari COFDM-TV',
        status: failing ? 'no_compleix' : 'compleix',
        measuredValue: failing ? 85.5 : 65.0,
        roundedValue: failing ? 85.5 : 65.0,
        limitDisplay: '47–70 dBµV',
        unit: 'dBµV',
        operator: 'between',
        evaluationPointCa: 'Presa més favorable',
        sourceCitation: 'RD 346/2011 Annex I ap. 4.5',
      },
      {
        id: 'scen-target-c22',
        layer: 'scenario_objective',
        titleCa: 'Consigna de sortida RGE1 (C22)',
        status: 'compleix',
        measuredValue: 96.0,
        roundedValue: 96.0,
        limitDisplay: '96,0 ±1,5 dBµV',
        unit: 'dBµV',
        operator: 'between',
        evaluationPointCa: 'Sortida RITS',
        channel: 22,
        muxId: 'RGE1',
        sourceCitation: 'Enunciat Pràctica 1',
      },
      {
        id: 'ict-30-outlets-exception',
        layer: 'ict_regulation',
        titleCa: 'Excepció < 3 dB (> 30 preses)',
        status: 'no_aplica',
        measuredValue: null,
        roundedValue: null,
        limitDisplay: '< 3,0 dB',
        unit: 'dB',
        operator: '<',
        evaluationPointCa: 'Sortida de capçalera',
        sourceCitation: 'RD 346/2011 Annex I ap. 4.5',
      },
    ],
    unevaluatedQualityParamsCa: ['MER (≥ 21 dB)', 'BER post-Viterbi', 'Relació C/N'],
  };
}

const LONG_CATALAN_OBSERVATIONS = Array.from({ length: 12 }, (_, idx) => {
  return `Paràgraf ${idx + 1}: En la instal·lació col·lectiva de telecomunicacions del RITS hem treballat en paral·lel els mòduls monocanal UHF per evitar l'anul·lació del senyal i la col·lisió de canals. També hem verificat el càlcul d'atenuació del cable coaxial RG-6 (75 Ω), les pèrdues en ponts Z, la tensió de +24 Vcc i les diferències respecte a una possible ampliació de satèl·lit amb límits ≤ 113 dBµV i ≥ 47 dBµV (±1,5 dB) → sortida troncal.`;
}).join('\n\n');

describe('Generació de l’informe PDF A4 (Apartat 10)', () => {
  const fonts = loadFonts();
  const catalogMap = buildMockCatalogMap();
  const scenario: PracticeScenario = PRACTICA_01_SCENARIO;
  const baseProject = referenceFixture as unknown as ProjectDocument;

  it('incrusta totes les grafies catalanes i tècniques amb DejaVuSans sense errors', async () => {
    const doc = await PDFDocument.create();
    const { default: fontkit } = await import('@pdf-lib/fontkit');
    doc.registerFontkit(fontkit as unknown as Parameters<PDFDocument['registerFontkit']>[0]);
    const regular = await doc.embedFont(fonts.regular);
    const bold = await doc.embedFont(fonts.bold);

    const sampleText =
      'instal·lació col·lectiva paral·lel anul·lació satèl·lit càlcul çÇ àèéíòóú ÀÈÉÍÒÓÚ Ω µ ≤ ≥ ± → €';
    expect(regular.widthOfTextAtSize(sampleText, 10)).toBeGreaterThan(100);
    expect(bold.widthOfTextAtSize(sampleText, 10)).toBeGreaterThan(100);

    const wrapped = wrapTextToLines(sampleText, regular, 9, 140);
    // Words containing middle dot (l·l) must stay intact and never split mid-word
    for (const word of ['instal·lació', 'col·lectiva', 'paral·lel', 'anul·lació', 'satèl·lit']) {
      expect(wrapped.some((line) => line.includes(word))).toBe(true);
    }
  });

  it('genera un PDF A4 multipàgina vàlid per al muntatge Apte', async () => {
    const project: ProjectDocument = {
      ...baseProject,
      fingerprintSha256: 'a1b2c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4e5f60718293a4b5c6d7e8f90',
      actionLog: [
        {
          id: 'a1',
          timestamp: '2026-12-04T18:00:00.000Z',
          type: 'equipment_added',
          summaryCa: 'Afegits antena UHF, 4 monocanals T12, font CC i càrregues 75 Ω.',
        },
        {
          id: 'a2',
          timestamp: '2026-12-04T18:10:00.000Z',
          type: 'verification_run',
          summaryCa: 'Verificació normativa executada: estat Apte.',
        },
      ],
    };

    const bytes = await generateReportPdf({
      project,
      scenario,
      catalogMap,
      simulation: buildMockSimulation('passing'),
      verification: buildMockVerification('passing'),
      fonts,
      generatedAt: '2026-12-04T19:00:00.000Z',
    });

    const header = new TextDecoder().decode(bytes.slice(0, 5));
    expect(header).toBe('%PDF-');

    const loaded = await PDFDocument.load(bytes);
    expect(loaded.getPageCount()).toBeGreaterThanOrEqual(2);
    const firstPage = loaded.getPage(0);
    const { width, height } = firstPage.getSize();
    expect(width).toBeCloseTo(595.28, 1);
    expect(height).toBeCloseTo(841.89, 1);
  });

  it('genera un PDF A4 vàlid per al muntatge No apte (fallit)', async () => {
    const project: ProjectDocument = {
      ...baseProject,
      student: { nameOrId: 'Alumne Fallit', group: '2n STI' },
      observations: 'Surt per sobre del límit màxim ICT de 113 dBµV al canal 28.',
      fingerprintSha256: 'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb',
    };

    const bytes = await generateReportPdf({
      project,
      scenario,
      catalogMap,
      simulation: buildMockSimulation('failing'),
      verification: buildMockVerification('failing'),
      fonts,
    });

    expect(new TextDecoder().decode(bytes.slice(0, 5))).toBe('%PDF-');
    const loaded = await PDFDocument.load(bytes);
    expect(loaded.getPageCount()).toBeGreaterThanOrEqual(2);
  });

  it('genera un PDF A4 vàlid per al muntatge incomplet', async () => {
    const project: ProjectDocument = {
      ...baseProject,
      nodes: baseProject.nodes.slice(0, 2),
      links: [],
      student: { nameOrId: 'Alumne Incomplet', group: '2n STI' },
      observations: 'Muntatge interromput abans de connectar la sortida troncal RITS.',
      fingerprintSha256: 'cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc',
    };

    const bytes = await generateReportPdf({
      project,
      scenario,
      catalogMap,
      simulation: buildMockSimulation('incomplete'),
      verification: buildMockVerification('incomplete'),
      fonts,
    });

    expect(new TextDecoder().decode(bytes.slice(0, 5))).toBe('%PDF-');
    const loaded = await PDFDocument.load(bytes);
    expect(loaded.getPageCount()).toBeGreaterThanOrEqual(2);
  });

  it('pagina observacions llargues (>2400 caràcters) amb l·l i taules extenses sense desbordaments', async () => {
    expect(LONG_CATALAN_OBSERVATIONS.length).toBeGreaterThan(2400);

    const manyActions = Array.from({ length: 35 }, (_, i) => ({
      id: `act-${i + 1}`,
      timestamp: `2026-12-04T18:${String(i % 60).padStart(2, '0')}:00.000Z`,
      type: 'setting_changed' as const,
      summaryCa: `Ajust #${i + 1} de guany i verificació de la instal·lació col·lectiva en paral·lel al mòdul monocanal.`,
    }));

    const project: ProjectDocument = {
      ...baseProject,
      observations: LONG_CATALAN_OBSERVATIONS,
      actionLog: manyActions,
      fingerprintSha256: 'dddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddd',
    };

    const bytes = await generateReportPdf({
      project,
      scenario,
      catalogMap,
      simulation: buildMockSimulation('passing'),
      verification: buildMockVerification('passing'),
      fonts,
    });

    expect(new TextDecoder().decode(bytes.slice(0, 5))).toBe('%PDF-');
    const loaded = await PDFDocument.load(bytes);
    expect(loaded.getPageCount()).toBeGreaterThanOrEqual(4);
  });
});
