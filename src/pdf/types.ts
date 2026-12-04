import { rgb } from 'pdf-lib';
import type {
  CatalogEquipmentModel,
  PracticeScenario,
  ProjectDocument,
  ProjectVerificationSummary,
  SimulationResult,
} from '../contracts';

export interface PdfFontBuffers {
  regular: Uint8Array;
  bold: Uint8Array;
}

export interface GenerateReportPdfArgs {
  project: ProjectDocument;
  scenario: PracticeScenario;
  catalogMap: Record<string, CatalogEquipmentModel>;
  simulation: SimulationResult;
  verification: ProjectVerificationSummary;
  fonts: PdfFontBuffers;
  generatedAt?: string;
}

export const A4_WIDTH = 595.28;
export const A4_HEIGHT = 841.89;
export const PAGE_MARGIN = 42;
export const CONTENT_WIDTH = A4_WIDTH - PAGE_MARGIN * 2;
export const BODY_TOP_Y = A4_HEIGHT - 58;
export const BODY_BOTTOM_Y = 54;

export const PDF_COLORS = {
  navy: rgb(0.118, 0.227, 0.373),
  navyLight: rgb(0.184, 0.341, 0.541),
  textDark: rgb(0.059, 0.090, 0.165),
  textMuted: rgb(0.329, 0.388, 0.471),
  border: rgb(0.796, 0.835, 0.882),
  borderStrong: rgb(0.580, 0.639, 0.722),
  surface: rgb(0.973, 0.980, 0.988),
  headerTint: rgb(0.925, 0.949, 0.980),
  white: rgb(1, 1, 1),

  green: rgb(0.082, 0.502, 0.239),
  greenBg: rgb(0.863, 0.988, 0.906),
  red: rgb(0.725, 0.110, 0.110),
  redBg: rgb(0.996, 0.886, 0.886),
  amber: rgb(0.706, 0.325, 0.035),
  amberBg: rgb(0.996, 0.953, 0.780),
  grayBg: rgb(0.945, 0.961, 0.976),

  linkCoax: rgb(0.008, 0.518, 0.780),
  linkBridgeZ: rgb(0.918, 0.345, 0.047),
  linkDc: rgb(0.851, 0.467, 0.024),
  linkDirectF: rgb(0.200, 0.255, 0.333),
  spectrumBar: rgb(0.129, 0.439, 0.749),
  spectrumLte: rgb(0.576, 0.200, 0.918),
} as const;
