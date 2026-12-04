import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CATALOG_MAP } from '../src/catalog';
import {
  computeEvaluatedProjectFingerprint,
  evaluateProject,
  loadIctProfileForDate,
  simulateHeadend,
} from '../src/domain';
import type { ProjectDocument } from '../src/contracts';
import { generateReportPdf, type PdfFontBuffers } from '../src/pdf';
import {
  PRACTICA_01,
  buildPractica01FailingProject,
  buildPractica01IncompleteProject,
  buildPractica01ReferenceProject,
} from '../src/scenarios';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const OUTPUT_DIR = path.join(ROOT_DIR, 'docs', 'evidencias-fase1', 'pdfs');

const LONG_OBSERVATIONS_CA = [
  "Memòria tècnica detallada de la instal·lació col·lectiva de telecomunicacions al RITS de l'edifici d'habitatges (24 preses d'usuari, M0237).",
  '',
  "1. Càlcul previ de la xarxa i selecció de components: En aquesta pràctica hem dissenyat una capçalera modular en paral·lel amb quatre amplificadors monocanal UHF sintonitzats als múltiplexs obligatoris RGE1 (C22 · 482 MHz), MPE2 (C28 · 530 MHz), MAUT (C35 · 586 MHz) i MPE5 (C44 · 658 MHz). Tot i que en altres edificis també s'hi integra la captació de satèl·lit en FI, aquesta Fase 1 es concentra exclusivament en la banda terrestre UHF (470–694 MHz) d'acord amb el RD 250/2025 i l'Annex I del RD 346/2011.",
  '',
  "2. Muntatge físic, bus Z i anul·lació de reflexions: Per garantir l'adaptació d'impedàncies a 75 Ω, s'han col·locat ponts Z rígids compatibles de la família T12 tant al bus de desmescla d'entrada com al bus d'autòmescla de sortida. Als ports lliures extrems (entrada del darrer mòdul i sortida del primer mòdul) s'hi han cargolat càrregues terminals de 75 Ω per aconseguir l'anul·lació d'ones estacionàries i evitar rissat en freqüència. També s'ha verificat la compatibilitat mecànica i elèctrica perquè no hi hagi col·lisió de canals adjacents ni connexions creuades entre RF i el bus d'alimentació de +24 Vcc.",
  '',
  "3. Ajust de nivells i verificació reglamentària: El tram de cable coaxial RG-6 entre l'antena receptora i el primer monocanal introdueix una atenuació dependent de la freqüència (entre ~1,3 dB al canal 22 i ~1,5 dB al canal 44 per a 10 metres). Mitjançant l'ajust individual del guany de cada mòdul monocanal i considerant les pèrdues de pas en Z (inclòs el valor d'estimació didàctica documentat a la fitxa de sortida Z), hem equalitzat la sortida troncal de capçalera entorn de 96,0 dBµV (±1,5 dB), molt per sota del límit reglamentari de 113 dBµV i amb un desnivell màxim entre canals ≤ 3,0 dB.",
  '',
  "4. Comprovació en preses d'usuari i traçabilitat: Les mesures simulades a la presa més favorable (planta 6a) i a la presa més desfavorable (planta baixa) se situen dins la finestra normativa COFDM-TV de 47–70 dBµV. Així mateix, el consum agregat dels quatre amplificadors al bus de +24 Vcc resta molt per sota de la capacitat màxima de la font d'alimentació (2.500 mA). En un muntatge real al taller caldria completar aquest informe amb el mesurador de camp calibrat per certificar MER, BER i relació C/N, paràmetres que queden documentats explícitament com a no avaluats en aquesta fase.",
  '',
  "5. Conclusions sobre l'eina i la seguretat: La seqüència d'execució ha seguit totes les recomanacions de qualitat, seguretat elèctrica (REBT) i identificació del cablejat. El càlcul del pressupost estimat [D] permet valorar el cost orientatiu del material de capçalera i comparar alternatives comercials de fabricants diversos sense comprometre la compatibilitat física dels ponts Z ni les especificacions tècniques de l'edifici.",
].join('\n');

function loadFonts(): PdfFontBuffers {
  const fontsDir = path.join(ROOT_DIR, 'public', 'fonts');
  return {
    regular: new Uint8Array(fs.readFileSync(path.join(fontsDir, 'DejaVuSans.ttf'))),
    bold: new Uint8Array(fs.readFileSync(path.join(fontsDir, 'DejaVuSans-Bold.ttf'))),
  };
}

function evaluateAndSign(project: ProjectDocument) {
  const ictProfile = loadIctProfileForDate(project.statementDate || PRACTICA_01.statementDate);
  const simulation = simulateHeadend({
    project,
    scenario: PRACTICA_01,
    catalogMap: CATALOG_MAP,
  });
  const verification = evaluateProject({
    project,
    scenario: PRACTICA_01,
    catalogMap: CATALOG_MAP,
    simulation,
    ictProfile,
  });
  const hydrated: ProjectDocument = {
    ...project,
    ictProfileId: ictProfile.id,
  };
  const fingerprintSha256 = computeEvaluatedProjectFingerprint({
    project: hydrated,
    scenario: PRACTICA_01,
    simulation,
    verification,
  });
  return {
    project: { ...hydrated, fingerprintSha256 },
    simulation,
    verification,
  };
}

async function main(): Promise<void> {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  const fonts = loadFonts();

  const refBase = buildPractica01ReferenceProject('Laura Garcia · alu014', '2n STI A');
  const failingBase = buildPractica01FailingProject('Marc Vila · alu021', '2n STI A');
  const incompleteBase = buildPractica01IncompleteProject('Carla Puig · alu008', '2n STI B');
  const longObsBase: ProjectDocument = {
    ...refBase,
    observations: LONG_OBSERVATIONS_CA,
    actionLog: [
      ...refBase.actionLog,
      {
        id: 'log-pdf-1',
        timestamp: '2026-12-04T18:10:00.000Z',
        type: 'equipment_added',
        summaryCa: 'Afegida antena UHF Televés 149221 i font de 24 Vcc Televés 549812.',
      },
      {
        id: 'log-pdf-2',
        timestamp: '2026-12-04T18:15:30.000Z',
        type: 'link_created',
        summaryCa: 'Cablejats ponts Z T12 (Televés 5074) i càrregues terminals de 75 Ω.',
      },
      {
        id: 'log-pdf-3',
        timestamp: '2026-12-04T18:22:15.000Z',
        type: 'setting_changed',
        summaryCa: 'Ajustat guany monocanals C22, C28, C35 i C44 per assolir consigna de 96,0 dBµV.',
      },
      {
        id: 'log-pdf-4',
        timestamp: '2026-12-04T18:28:40.000Z',
        type: 'measurement_taken',
        summaryCa: 'Registrada mesura comparada entre antena i sortida RITS.',
      },
      {
        id: 'log-pdf-5',
        timestamp: '2026-12-04T18:30:00.000Z',
        type: 'verification_run',
        summaryCa: 'Executada verificació normativa RD 346/2011 + RD 250/2025: resultat Apte.',
      },
    ],
  };

  const cases: { filename: string; doc: ProjectDocument }[] = [
    { filename: 'practica01-correcte.pdf', doc: refBase },
    { filename: 'practica01-fallit.pdf', doc: failingBase },
    { filename: 'practica01-incomplet.pdf', doc: incompleteBase },
    { filename: 'practica01-observacions-llargues.pdf', doc: longObsBase },
  ];

  for (const item of cases) {
    const bundle = evaluateAndSign(item.doc);
    const pdfBytes = await generateReportPdf({
      project: bundle.project,
      scenario: PRACTICA_01,
      catalogMap: CATALOG_MAP,
      simulation: bundle.simulation,
      verification: bundle.verification,
      fonts,
      generatedAt: '2026-12-04T19:30:00.000Z',
    });
    const outPath = path.join(OUTPUT_DIR, item.filename);
    fs.writeFileSync(outPath, pdfBytes);
    console.log(`Generat ${outPath} (${pdfBytes.byteLength} bytes)`);
  }
}

main().catch((err) => {
  console.error('Error generant PDFs de mostra:', err);
  process.exit(1);
});
