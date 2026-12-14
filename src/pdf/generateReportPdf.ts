import { PDFDocument } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import {
  channelCenterFreqMhz,
  type CatalogEquipmentModel,
  type ChannelSample,
  type EvaluatedRule,
  type MeasurementPointResult,
  type PracticeScenario,
  type ProjectDocument,
  type ProjectVerificationSummary,
  type RuleStatus,
  type SimulationResult,
} from '../contracts';
import { M0237_CRITERIA_MAP } from '../curriculum/m0237';
import { resolveScenarioMuxes } from '../domain/seed/studentVariant';
import { PdfLayout } from './pdfLayout';
import { renderNormalizedSchematic } from './schematicRenderer';
import { renderSpectrumCharts } from './spectrumRenderer';
import {
  actionLogTypeLabelCa,
  evaluationLayerLabelCa,
  formatCurrencyEur,
  formatDateTimeCa,
  formatNumberCa,
  formatSignedDbCa,
  linkTypeLabelCa,
  overloadFlagLabelCa,
  ruleStatusLabelCa,
  sanitizePdfText,
  truncateToWidth,
  wrapTextToLines,
} from './textWrap';
import {
  CONTENT_WIDTH,
  PAGE_MARGIN,
  PDF_COLORS,
  type GenerateReportPdfArgs,
} from './types';

export type { GenerateReportPdfArgs, PdfFontBuffers } from './types';

type GlobalOutcome = 'Apte' | 'No apte' | 'Muntatge incomplet';

function resolveGlobalOutcome(verification: ProjectVerificationSummary): GlobalOutcome {
  if (verification.hasIncompleteMontage) return 'Muntatge incomplet';
  if (verification.globalApplicablePass) return 'Apte';
  return 'No apte';
}

function getStatusColor(status: RuleStatus) {
  switch (status) {
    case 'compleix':
      return PDF_COLORS.green;
    case 'no_compleix':
      return PDF_COLORS.red;
    case 'no_avaluable':
      return PDF_COLORS.amber;
    case 'no_aplica':
      return PDF_COLORS.textMuted;
  }
}

function extractPoints(simulation: SimulationResult): {
  antennaPoint?: MeasurementPointResult;
  headendInputPoint?: MeasurementPointResult;
  headendOutputPoint?: MeasurementPointResult;
} {
  const points = Object.values(simulation.measurementPoints);
  const antennaPoint = points.find((p) => p.kind === 'antenna_out');

  const headendOutputPoint =
    (simulation.headendOutputPointId
      ? simulation.measurementPoints[simulation.headendOutputPointId]
      : undefined) ?? points.find((p) => p.kind === 'headend_output');

  const headendInputPoint =
    points.find((p) => p.kind === 'after_attenuator') ??
    points.find((p) => p.kind === 'before_attenuator') ??
    points.find(
      (p) =>
        p.kind === 'equipment_port' &&
        (p.portId === 'rf_in_a' || p.portId === 'rf_in' || /entrada/i.test(p.labelCa)),
    ) ??
    points.find((p) => p.kind === 'equipment_port');

  return { antennaPoint, headendInputPoint, headendOutputPoint };
}

function findSampleForMux(
  point: MeasurementPointResult | undefined,
  muxId: string,
  channel: number,
): ChannelSample | undefined {
  if (!point) return undefined;
  return (
    point.channels.find((c) => c.muxId === muxId) ??
    point.channels.find((c) => c.channel === channel)
  );
}

function formatOutletsRange(
  simulation: SimulationResult,
  muxId: string,
  channel: number,
): { text: string; unreliable: boolean } {
  if (simulation.outletEstimates.length === 0) {
    return { text: 'No avaluable', unreliable: false };
  }

  const levels: number[] = [];
  let unreliable = false;
  for (const outlet of simulation.outletEstimates) {
    const sample =
      outlet.channels.find((c) => c.muxId === muxId) ??
      outlet.channels.find((c) => c.channel === channel);
    if (sample) {
      if (!sample.reliable || sample.overloadFlags.length > 0) {
        unreliable = true;
      }
      if (sample.levelDbuv !== null) {
        levels.push(sample.levelDbuv);
      }
    }
  }

  if (levels.length === 0) {
    return { text: 'No avaluable', unreliable };
  }
  const minVal = Math.min(...levels);
  const maxVal = Math.max(...levels);
  if (Math.abs(maxVal - minVal) < 0.05) {
    return { text: formatNumberCa(minVal, 1, 'dBµV'), unreliable };
  }
  return {
    text: `${minVal.toFixed(1).replace('.', ',')}–${maxVal.toFixed(1).replace('.', ',')} dBµV`,
    unreliable,
  };
}

function renderTitleAndSection1(
  layout: PdfLayout,
  args: GenerateReportPdfArgs,
  generatedTimestamp: string,
): void {
  const { project, scenario, verification } = args;
  const outcome = resolveGlobalOutcome(verification);

  // Title banner
  const bannerH = 44;
  layout.ensureSpace(bannerH + 16);
  const bannerTop = layout.cursorY;
  const bannerBottom = bannerTop - bannerH;

  layout.page.drawRectangle({
    x: PAGE_MARGIN,
    y: bannerBottom,
    width: CONTENT_WIDTH,
    height: bannerH,
    color: PDF_COLORS.navy,
  });

  // Outcome badge on right of banner (sized dynamically to fit "MUNTATGE INCOMPLET" cleanly)
  const outcomeText = sanitizePdfText(`ESTAT: ${outcome.toUpperCase()}`, layout.bold);
  const outcomeFontSize = 7.4;
  const outcomeW = layout.bold.widthOfTextAtSize(outcomeText, outcomeFontSize);
  const badgeW = Math.max(106, outcomeW + 18);
  const badgeH = 26;
  const badgeX = PAGE_MARGIN + CONTENT_WIDTH - badgeW - 10;
  const badgeY = bannerBottom + (bannerH - badgeH) / 2;
  const titleMaxW = CONTENT_WIDTH - badgeW - 32;

  layout.page.drawText(
    truncateToWidth(
      'INFORME TÈCNIC DE CAPÇALERA RITS (M0237)',
      layout.bold,
      11.5,
      titleMaxW,
    ),
    {
      x: PAGE_MARGIN + 12,
      y: bannerTop - 18,
      size: 11.5,
      font: layout.bold,
      color: PDF_COLORS.white,
    },
  );

  layout.page.drawText(
    truncateToWidth(
      `${scenario.id.toUpperCase()} · ${scenario.titleCa}`,
      layout.regular,
      7.5,
      titleMaxW,
    ),
    {
      x: PAGE_MARGIN + 12,
      y: bannerTop - 32,
      size: 7.5,
      font: layout.regular,
      color: PDF_COLORS.headerTint,
    },
  );

  const badgeBg =
    outcome === 'Apte'
      ? PDF_COLORS.greenBg
      : outcome === 'No apte'
        ? PDF_COLORS.redBg
        : PDF_COLORS.amberBg;
  const badgeFg =
    outcome === 'Apte'
      ? PDF_COLORS.green
      : outcome === 'No apte'
        ? PDF_COLORS.red
        : PDF_COLORS.amber;

  layout.page.drawRectangle({
    x: badgeX,
    y: badgeY,
    width: badgeW,
    height: badgeH,
    color: badgeBg,
    borderColor: badgeFg,
    borderWidth: 1,
  });
  layout.page.drawText(outcomeText, {
    x: badgeX + (badgeW - outcomeW) / 2,
    y: badgeY + 9.8,
    size: outcomeFontSize,
    font: layout.bold,
    color: badgeFg,
  });

  layout.cursorY = bannerBottom - 12;

  // Section 1
  layout.drawSectionTitle('1', 'Fitxa del projecte i estat global', 100);

  const metaRows: { label: string; value: string }[] = [
    {
      label: 'Alumne / Grup',
      value: `${project.student.nameOrId || 'Sense identificar'} · Grup: ${project.student.group || 'Sense grup'}`,
    },
    {
      label: 'Pràctica i data',
      value: `${scenario.id} — ${scenario.titleCa} (enunciat: ${project.statementDate} · informe: ${formatDateTimeCa(generatedTimestamp)})`,
    },
    {
      label: 'Estat global',
      value: `${outcome} (Compleix: ${verification.counts.compleix} · No compleix: ${verification.counts.no_compleix} · No avaluable: ${verification.counts.no_avaluable} · No aplica: ${verification.counts.no_aplica})`,
    },
    {
      label: 'Llavor efectiva',
      value: project.effectiveSeed,
    },
    ...(scenario.statementCode
      ? [
          {
            label: "Codi d'enunciat",
            value: scenario.statementCode,
          },
        ]
      : []),
    {
      label: 'Empremta SHA-256 completa',
      value: project.fingerprintSha256,
    },
    {
      label: 'Versions congelades',
      value: `Esquema v${project.schemaVersion} · Escenari v${project.scenarioVersion} · Catàleg v${project.catalogVersion} · Perfil ICT ${project.ictProfileId} (${verification.profileVersion})`,
    },
  ];

  layout.drawTable({
    columns: [
      { header: 'Camp', width: 136, bold: true, getValue: (r) => r.label },
      {
        header: 'Valor verificat',
        width: CONTENT_WIDTH - 136,
        getValue: (r) => r.value,
        getColor: (r) => (r.label === 'Estat global' ? badgeFg : PDF_COLORS.textDark),
        getBold: (r) => r.label === 'Estat global' || r.label === 'Llavor efectiva',
      },
    ],
    rows: metaRows,
    fontSize: 7.7,
    cellPadY: 4,
  });

  layout.drawCalloutBox(
    "Els càlculs de nivells, traces, espectre simulat i pressupost [D] d'aquest informe corresponen a un model formatiu. Alguns paràmetres absents de fitxes comercials utilitzen valors d'estimació didàctica documentats explícitament.",
    {
      boldPrefix: 'Avís didàctic:',
      bgColor: PDF_COLORS.amberBg,
      borderColor: PDF_COLORS.amber,
      textColor: PDF_COLORS.textDark,
      fontSize: 7.6,
    },
  );
}

function renderSection2Curriculum(layout: PdfLayout, scenario: PracticeScenario): void {
  layout.drawSectionTitle('2', "Criteris d'avaluació M0237 treballats");

  const rows = scenario.curriculumCriteriaIds.map((id) => {
    const criterion = M0237_CRITERIA_MAP[id];
    return {
      ra: criterion ? criterion.raId : '—',
      code: id,
      text: criterion
        ? criterion.textCa
        : `Criteri ${id} (referència no trobada al mapa curricular M0237)`,
    };
  });

  layout.drawTable({
    columns: [
      { header: 'RA', width: 42, align: 'center', bold: true, getValue: (r) => r.ra },
      { header: 'Codi', width: 42, align: 'center', bold: true, getValue: (r) => r.code },
      { header: "Text literal del criteri d'avaluació (M0237)", width: CONTENT_WIDTH - 84, getValue: (r) => r.text },
    ],
    rows,
    emptyMessage: "No s'han especificat criteris curriculars en aquest escenari.",
  });

  if (scenario.objectivesCa.length > 0) {
    layout.drawSubheading("Objectius específics de l'enunciat", 28);
    const bulletText = scenario.objectivesCa.map((obj, idx) => `${idx + 1}. ${obj}`).join('\n');
    layout.drawParagraphBlock(bulletText, {
      fontSize: 7.9,
      lineHeight: 11.4,
      backgroundColor: PDF_COLORS.white,
      leftBarColor: PDF_COLORS.navy,
      paddingY: 5,
    });
  }
}

interface InventoryRow {
  manufacturer: string;
  reference: string;
  modelName: string;
  character: string;
  quantity: string;
  isDidactic: boolean;
}

function renderSection4Inventory(
  layout: PdfLayout,
  project: ProjectDocument,
  catalogMap: Record<string, CatalogEquipmentModel>,
): void {
  layout.drawSectionTitle('4', "Inventari d'equips i materials");

  const nodeCounts = new Map<string, number>();
  for (const node of project.nodes) {
    nodeCounts.set(node.modelId, (nodeCounts.get(node.modelId) ?? 0) + 1);
  }

  const rows: InventoryRow[] = [];
  for (const [modelId, count] of nodeCounts.entries()) {
    const model = catalogMap[modelId];
    rows.push({
      manufacturer: model?.manufacturer ?? 'Desconegut',
      reference: model?.reference ?? modelId,
      modelName: model?.nameCa ?? modelId,
      character: model ? (model.isDidactic ? 'Didàctic' : 'Comercial') : 'Didàctic',
      quantity: `${count} u.`,
      isDidactic: model?.isDidactic ?? true,
    });
  }

  // Include link accessories/cables referenced in catalogMap
  const linkUnitCounts = new Map<string, number>();
  const linkMeters = new Map<string, { meters: number; segments: number }>();
  for (const link of project.links) {
    if (!link.catalogModelId) continue;
    const model = catalogMap[link.catalogModelId];
    if (model?.subtype === 'coax_rg6' || link.linkType === 'coax_rg6') {
      const prev = linkMeters.get(link.catalogModelId) ?? { meters: 0, segments: 0 };
      prev.meters += link.lengthMeters ?? 0;
      prev.segments += 1;
      linkMeters.set(link.catalogModelId, prev);
    } else {
      linkUnitCounts.set(link.catalogModelId, (linkUnitCounts.get(link.catalogModelId) ?? 0) + 1);
    }
  }

  for (const [modelId, count] of linkUnitCounts.entries()) {
    const model = catalogMap[modelId];
    rows.push({
      manufacturer: model?.manufacturer ?? 'Desconegut',
      reference: model?.reference ?? modelId,
      modelName: model?.nameCa ?? modelId,
      character: model ? (model.isDidactic ? 'Didàctic' : 'Comercial') : 'Didàctic',
      quantity: `${count} u.`,
      isDidactic: model?.isDidactic ?? true,
    });
  }

  for (const [modelId, info] of linkMeters.entries()) {
    const model = catalogMap[modelId];
    rows.push({
      manufacturer: model?.manufacturer ?? 'Desconegut',
      reference: model?.reference ?? modelId,
      modelName: model?.nameCa ?? modelId,
      character: model ? (model.isDidactic ? 'Didàctic' : 'Comercial') : 'Didàctic',
      quantity: `${info.meters.toFixed(1).replace('.', ',')} m (${info.segments} trams)`,
      isDidactic: model?.isDidactic ?? true,
    });
  }

  layout.drawTable({
    columns: [
      { header: 'Fabricant', width: 84, getValue: (r) => r.manufacturer },
      { header: 'Referència', width: 88, bold: true, getValue: (r) => r.reference },
      { header: 'Model', width: 205.28, getValue: (r) => r.modelName },
      {
        header: 'Caràcter',
        width: 68,
        align: 'center',
        getValue: (r) => r.character,
        getColor: (r) => (r.isDidactic ? PDF_COLORS.amber : PDF_COLORS.green),
        getBold: () => true,
      },
      { header: 'Quantitat', width: 66, align: 'right', bold: true, getValue: (r) => r.quantity },
    ],
    rows,
    emptyMessage: "Cap equip col·locat a l'inventari.",
  });
}

function formatPortDisplay(
  nodeId: string,
  portId: string,
  project: ProjectDocument,
  catalogMap: Record<string, CatalogEquipmentModel>,
): string {
  const node = project.nodes.find((n) => n.id === nodeId);
  const model = node ? catalogMap[node.modelId] : undefined;
  const port = model?.ports.find((p) => p.id === portId);
  return port ? `${port.labelCa} (${portId})` : portId;
}

function formatNodeShort(
  nodeId: string,
  project: ProjectDocument,
  catalogMap: Record<string, CatalogEquipmentModel>,
): string {
  const node = project.nodes.find((n) => n.id === nodeId);
  if (!node) return nodeId;
  const model = catalogMap[node.modelId];
  const ref = model?.reference ?? node.modelId;
  const ch = node.settings.channel !== undefined ? ` [C${node.settings.channel}]` : '';
  return `${node.id} (${ref})${ch}`;
}

function renderSection5Wiring(
  layout: PdfLayout,
  project: ProjectDocument,
  catalogMap: Record<string, CatalogEquipmentModel>,
): void {
  layout.drawSectionTitle('5', 'Taula de cablejat');

  layout.drawTable({
    columns: [
      {
        header: 'Origen',
        width: 92,
        bold: true,
        getValue: (l) => formatNodeShort(l.sourceNodeId, project, catalogMap),
      },
      {
        header: 'Port',
        width: 82,
        getValue: (l) => formatPortDisplay(l.sourceNodeId, l.sourcePortId, project, catalogMap),
      },
      {
        header: 'Destí',
        width: 92,
        bold: true,
        getValue: (l) => formatNodeShort(l.targetNodeId, project, catalogMap),
      },
      {
        header: 'Port',
        width: 82,
        getValue: (l) => formatPortDisplay(l.targetNodeId, l.targetPortId, project, catalogMap),
      },
      {
        header: "Tipus d'enllaç",
        width: 109.28,
        getValue: (l) => linkTypeLabelCa(l.linkType),
      },
      {
        header: 'Longitud',
        width: 54,
        align: 'right',
        getValue: (l) =>
          l.lengthMeters !== undefined ? `${l.lengthMeters.toFixed(1).replace('.', ',')} m` : '—',
      },
    ],
    rows: project.links,
    fontSize: 7.2,
    emptyMessage: 'No hi ha connexions cablejades al projecte.',
  });
}

function renderSection6Settings(
  layout: PdfLayout,
  project: ProjectDocument,
  catalogMap: Record<string, CatalogEquipmentModel>,
): void {
  layout.drawSectionTitle('6', 'Ajustos configurats per equip');

  const uniqueUnknownModels = new Map<string, CatalogEquipmentModel>();

  const rows = project.nodes.map((node) => {
    const model = catalogMap[node.modelId];
    const channelStr =
      node.settings.channel !== undefined
        ? `C${node.settings.channel} (${channelCenterFreqMhz(node.settings.channel)} MHz)`
        : '—';

    const gainParts: string[] = [];
    if (node.settings.gainDb !== undefined) {
      gainParts.push(`Guany: ${formatNumberCa(node.settings.gainDb, 1, 'dB')}`);
    }
    if (node.settings.attenuationDb !== undefined) {
      gainParts.push(`Atenuació: ${formatNumberCa(node.settings.attenuationDb, 1, 'dB')}`);
    }
    if (gainParts.length === 0 && model) {
      if (model.rfSpecs.gainDbi !== undefined) {
        gainParts.push(`Guany antena: ${formatNumberCa(model.rfSpecs.gainDbi, 1, 'dBi')}`);
      } else if (model.rfSpecs.fixedAttenuationDb !== undefined) {
        gainParts.push(`Atenuació fixa: ${formatNumberCa(model.rfSpecs.fixedAttenuationDb, 1, 'dB')}`);
      } else if (model.rfSpecs.insertionLossDb !== undefined) {
        gainParts.push(`Pèrdua inserció: ${formatNumberCa(model.rfSpecs.insertionLossDb, 1, 'dB')}`);
      } else if (model.powerSpecs?.maxOutputCurrentMa !== undefined) {
        gainParts.push(`${model.powerSpecs.supplyVoltageVdc ?? 24} Vcc / màx. ${model.powerSpecs.maxOutputCurrentMa} mA`);
      }
    }

    const notices: string[] = [];
    if (model?.isDidactic) {
      notices.push('Equip didàctic (paràmetres modelitzats)');
    }
    if (model && model.unknownFields.length > 0) {
      uniqueUnknownModels.set(model.id, model);
      notices.push(
        `${model.unknownFields.length} camp(s) amb estimació didàctica: ${model.unknownFields.map((u) => u.field).join(', ')}`,
      );
    }

    return {
      equip: `${node.id} · ${model ? `${model.manufacturer} ${model.reference}` : node.modelId}`,
      channel: channelStr,
      gainOrAtt: gainParts.length > 0 ? gainParts.join(' · ') : '—',
      notices: notices.length > 0 ? notices.join(' · ') : 'Fitxa comercial completa',
      hasNotice: notices.length > 0,
    };
  });

  layout.drawTable({
    columns: [
      { header: 'Equip', width: 128, bold: true, getValue: (r) => r.equip },
      { header: 'Canal', width: 78, getValue: (r) => r.channel },
      { header: 'Guany / Atenuació', width: 96, getValue: (r) => r.gainOrAtt },
      {
        header: 'Camps didàctics o absents de fitxa',
        width: CONTENT_WIDTH - 302,
        getValue: (r) => r.notices,
        getColor: (r) => (r.hasNotice ? PDF_COLORS.amber : PDF_COLORS.green),
      },
    ],
    rows,
    fontSize: 7.3,
    emptyMessage: 'No hi ha equips col·locats per configurar.',
  });

  if (uniqueUnknownModels.size > 0) {
    const unknownRows: { model: string; field: string; value: string; reason: string }[] = [];
    for (const model of uniqueUnknownModels.values()) {
      for (const uf of model.unknownFields) {
        unknownRows.push({
          model: `${model.manufacturer} ${model.reference}`,
          field: uf.field,
          value: `${uf.didacticFallbackValue} ${uf.unit}`,
          reason: uf.reasonCa,
        });
      }
    }
    layout.drawSubheading('Detall de camps absents de fitxa comercial (Estimació didàctica)', 62);
    layout.drawTable({
      columns: [
        { header: 'Model', width: 94, bold: true, getValue: (r) => r.model },
        { header: 'Paràmetre', width: 96, getValue: (r) => r.field },
        { header: 'Valor didàctic', width: 64, align: 'right', bold: true, getValue: (r) => r.value },
        { header: 'Justificació', width: CONTENT_WIDTH - 254, getValue: (r) => r.reason },
      ],
      rows: unknownRows,
      fontSize: 7.2,
      cellPadY: 3.8,
    });
  }
}

interface TraceRow {
  muxLabel: string;
  stage: string;
  delta: string;
  levelAfter: string;
  note: string;
  isDidactic: boolean;
}

function formatMuxDisplay(mux: { muxId: string; label: string; channel: number }): string {
  if (mux.label.includes(`C${mux.channel}`)) {
    return mux.label;
  }
  return `${mux.label} (C${mux.channel} · ${channelCenterFreqMhz(mux.channel)} MHz)`;
}

function renderSection7LevelsAndTraces(
  layout: PdfLayout,
  scenario: PracticeScenario,
  simulation: SimulationResult,
  points: {
    antennaPoint?: MeasurementPointResult;
    headendInputPoint?: MeasurementPointResult;
    headendOutputPoint?: MeasurementPointResult;
  },
): void {
  layout.drawSectionTitle('7', 'Nivells simulats i traces pas a pas');

  const muxRows = scenario.muxes.map((mux) => {
    const antSample = findSampleForMux(points.antennaPoint, mux.muxId, mux.channel);
    const inSample = findSampleForMux(points.headendInputPoint, mux.muxId, mux.channel);
    const outSample = findSampleForMux(points.headendOutputPoint, mux.muxId, mux.channel);
    const outletsInfo = formatOutletsRange(simulation, mux.muxId, mux.channel);

    const flags = new Set<string>();
    for (const s of [antSample, inSample, outSample]) {
      if (!s) continue;
      for (const f of s.overloadFlags) {
        flags.add(overloadFlagLabelCa(f));
      }
    }

    const reliable =
      Boolean(outSample?.reliable) &&
      flags.size === 0 &&
      outSample?.levelDbuv !== null &&
      !outletsInfo.unreliable;

    let statusText = 'No avaluable';
    let statusColor = PDF_COLORS.amber;
    if (outSample && outSample.levelDbuv !== null) {
      if (reliable) {
        statusText = 'Fiable';
        statusColor = PDF_COLORS.green;
      } else {
        statusText =
          flags.size > 0
            ? `No fiable (${Array.from(flags).join(', ')})`
            : 'No fiable';
        statusColor = PDF_COLORS.red;
      }
    } else if (outSample?.absentReason) {
      statusText = `No avaluable (${outSample.absentReason})`;
      statusColor = PDF_COLORS.amber;
    }

    const targetFormatted = `${mux.targetHeadendOutputDbuv.toFixed(1).replace('.', ',')} ±${mux.toleranceDb.toFixed(1).replace('.', ',')}`;
    const outStr =
      outSample?.levelDbuv !== null && outSample?.levelDbuv !== undefined
        ? `${formatNumberCa(outSample.levelDbuv, 1, 'dBµV')}\n(consigna ${targetFormatted})`
        : 'No avaluable';

    return {
      mux: formatMuxDisplay(mux),
      antenna: formatNumberCa(antSample?.levelDbuv, 1, 'dBµV'),
      headendIn: formatNumberCa(inSample?.levelDbuv, 1, 'dBµV'),
      headendOut: outStr,
      outlets: outletsInfo.text,
      status: statusText,
      statusColor,
    };
  });

  layout.drawTable({
    columns: [
      { header: 'MUX / Canal', width: 92, bold: true, getValue: (r) => r.mux },
      { header: 'Antena', width: 58, align: 'right', getValue: (r) => r.antenna },
      { header: 'Entrada capç.', width: 64, align: 'right', getValue: (r) => r.headendIn },
      { header: 'Sortida capçalera', width: 96, align: 'right', getValue: (r) => r.headendOut },
      { header: 'Preses est.', width: 72, align: 'right', getValue: (r) => r.outlets },
      {
        header: 'Fiabilitat / Estat',
        width: CONTENT_WIDTH - 382,
        bold: true,
        getValue: (r) => r.status,
        getColor: (r) => r.statusColor,
      },
    ],
    rows: muxRows,
    fontSize: 7.3,
    emptyMessage: 'No hi ha múltiplexs definits en aquest escenari.',
  });

  // Power summary if available
  if (simulation.powerSummary.length > 0) {
    layout.drawSubheading("Resum d'alimentació CC (+24 Vcc)", 56);
    layout.drawTable({
      columns: [
        { header: 'Font CC', width: 100, bold: true, getValue: (p) => `${p.psuNodeId} (${p.psuModelId})` },
        {
          header: 'Consum / Màx.',
          width: 110,
          align: 'right',
          getValue: (p) => `${p.totalLoadMa} / ${p.maxOutputCurrentMa} mA`,
        },
        {
          header: 'Mòduls alimentats',
          width: 175.28,
          getValue: (p) => (p.fedNodeIds.length > 0 ? p.fedNodeIds.join(', ') : 'Cap'),
        },
        {
          header: 'Estat',
          width: 126,
          bold: true,
          getValue: (p) =>
            p.failedByFault
              ? 'Avaria a la font'
              : p.overloaded
                ? 'Sobreconsum (sobrecàrrega)'
                : 'Alimentació correcta',
          getColor: (p) => (p.failedByFault || p.overloaded ? PDF_COLORS.red : PDF_COLORS.green),
        },
      ],
      rows: simulation.powerSummary,
      fontSize: 7.3,
    });
  }

  // Step-by-step traces per multiplex
  layout.drawSubheading('Traces pas a pas per múltiplex', 58);
  const traceRows: TraceRow[] = [];

  for (const mux of scenario.muxes) {
    const outSample = findSampleForMux(points.headendOutputPoint, mux.muxId, mux.channel);
    const outletSample =
      simulation.outletEstimates.length > 0
        ? findSampleForMux(
            {
              pointId: simulation.outletEstimates[0].outletId,
              kind: 'outlet_estimate',
              labelCa: simulation.outletEstimates[0].labelCa,
              channels: simulation.outletEstimates[0].channels,
              aggregatePowerDbuv: null,
            },
            mux.muxId,
            mux.channel,
          )
        : undefined;
    const inSample = findSampleForMux(points.headendInputPoint, mux.muxId, mux.channel);
    const antSample = findSampleForMux(points.antennaPoint, mux.muxId, mux.channel);

    const bestSample = [outSample, outletSample, inSample, antSample].find(
      (s) => s && s.trace.length > 0,
    );

    if (!bestSample || bestSample.trace.length === 0) {
      traceRows.push({
        muxLabel: `${mux.muxId} (C${mux.channel})`,
        stage: 'Camí de senyal incomplet o sense traça',
        delta: '—',
        levelAfter: 'No avaluable',
        note: outSample?.absentReason ?? 'Sense continuïtat fins a sortida RITS',
        isDidactic: false,
      });
      continue;
    }

    bestSample.trace.forEach((step, idx) => {
      const notes: string[] = [];
      if (step.isDidacticEstimate) notes.push('[Estimació didàctica]');
      if (step.note) notes.push(step.note);
      if (idx === bestSample.trace.length - 1) {
        notes.push(bestSample.reliable ? 'Traça fiable' : 'Traça no fiable');
      }
      traceRows.push({
        muxLabel: idx === 0 ? `${mux.muxId} (C${mux.channel})` : `↳ C${mux.channel}`,
        stage: step.stageLabel,
        delta: formatSignedDbCa(step.deltaDb),
        levelAfter: formatNumberCa(step.levelAfterDbuv, 1, 'dBµV'),
        note: notes.join(' · ') || '—',
        isDidactic: Boolean(step.isDidacticEstimate),
      });
    });
  }

  layout.drawTable({
    columns: [
      { header: 'MUX', width: 68, bold: true, getValue: (r) => r.muxLabel },
      { header: 'Etapa de la cadena RF', width: 174, getValue: (r) => r.stage },
      { header: 'Variació', width: 62, align: 'right', getValue: (r) => r.delta },
      { header: 'Nivell', width: 68, align: 'right', bold: true, getValue: (r) => r.levelAfter },
      {
        header: 'Fiabilitat / Nota',
        width: CONTENT_WIDTH - 372,
        getValue: (r) => r.note,
        getColor: (r) => (r.isDidactic ? PDF_COLORS.amber : PDF_COLORS.textMuted),
      },
    ],
    rows: traceRows,
    fontSize: 7.2,
    cellPadY: 3.8,
    emptyMessage: 'No hi ha traces disponibles.',
  });
}

function renderSection9Rules(
  layout: PdfLayout,
  verification: ProjectVerificationSummary,
): void {
  layout.drawSectionTitle('9', 'Verificació de regles i límits');

  const formatRuleDescription = (rule: EvaluatedRule): string => {
    const parts = [rule.titleCa];
    const hasChannel = rule.channel !== undefined && rule.titleCa.includes(`C${rule.channel}`);
    const hasMux = rule.muxId !== undefined && rule.titleCa.includes(rule.muxId);
    if ((rule.channel !== undefined && !hasChannel) || (rule.muxId && !hasMux)) {
      const ctx = [
        rule.muxId && !hasMux ? `MUX ${rule.muxId}` : null,
        rule.channel !== undefined && !hasChannel ? `C${rule.channel}` : null,
      ]
        .filter(Boolean)
        .join(' · ');
      if (ctx) {
        parts[0] = `${rule.titleCa} (${ctx})`;
      }
    }
    if (rule.isDidacticEstimate) {
      parts.push('[Estimació didàctica]');
    }
    if (rule.causeCa) {
      parts.push(`Causa: ${rule.causeCa}`);
    }
    return parts.join('\n');
  };

  layout.drawTable({
    columns: [
      {
        header: 'Capa',
        width: 58,
        getValue: (r) => evaluationLayerLabelCa(r.layer),
      },
      {
        header: 'Regla / Criteri',
        width: 137.28,
        getValue: formatRuleDescription,
      },
      {
        header: 'Valor',
        width: 50,
        align: 'right',
        bold: true,
        getValue: (r) =>
          r.roundedValue !== null
            ? `${r.roundedValue.toFixed(1).replace('.', ',')} ${r.unit}`
            : '—',
      },
      {
        header: 'Límit',
        width: 62,
        getValue: (r) => r.limitDisplay,
      },
      {
        header: 'Punt',
        width: 60,
        getValue: (r) => r.evaluationPointCa,
      },
      {
        header: 'Estat',
        width: 58,
        align: 'center',
        bold: true,
        getValue: (r) => ruleStatusLabelCa(r.status),
        getColor: (r) => getStatusColor(r.status),
      },
      {
        header: 'Font',
        width: 86,
        getValue: (r) => r.sourceCitation,
      },
    ],
    rows: verification.rules,
    fontSize: 7.0,
    cellPadX: 4,
    cellPadY: 4,
    emptyMessage: "No s'han avaluat regles en aquest projecte.",
  });

  if (verification.unevaluatedQualityParamsCa.length > 0) {
    layout.drawCalloutBox(verification.unevaluatedQualityParamsCa.join(' · '), {
      boldPrefix: 'Paràmetres ICT no avaluats en Fase 1:',
      bgColor: PDF_COLORS.surface,
      borderColor: PDF_COLORS.borderStrong,
      textColor: PDF_COLORS.textMuted,
      fontSize: 7.5,
    });
  }
}

interface BudgetRow {
  item: string;
  qtyLabel: string;
  sourceLabel: string;
  unitPriceLabel: string;
  subtotalLabel: string;
  isDidactic: boolean;
}

function renderSection10Budget(
  layout: PdfLayout,
  project: ProjectDocument,
  catalogMap: Record<string, CatalogEquipmentModel>,
): void {
  layout.drawSectionTitle('10', 'Pressupost estimat de material [D]');

  const rows: BudgetRow[] = [];
  let totalEur = 0;

  // Node models
  const nodeCounts = new Map<string, number>();
  for (const node of project.nodes) {
    nodeCounts.set(node.modelId, (nodeCounts.get(node.modelId) ?? 0) + 1);
  }

  for (const [modelId, qty] of nodeCounts.entries()) {
    const model = catalogMap[modelId];
    if (!model) continue;
    // Logical exit node without price or 0€ can still be omitted only if no price, or shown explicitly
    if (!model.price) {
      if (model.family === 'distribution_exit') continue;
      rows.push({
        item: `${model.manufacturer} ${model.reference} · ${model.nameCa}`,
        qtyLabel: `${qty} u.`,
        sourceLabel: 'Sense preu declarat',
        unitPriceLabel: '—',
        subtotalLabel: '—',
        isDidactic: model.isDidactic,
      });
      continue;
    }
    const subtotal = qty * model.price.amountEur;
    totalEur += subtotal;
    rows.push({
      item: `${model.manufacturer} ${model.reference} · ${model.nameCa}`,
      qtyLabel: `${qty} u.`,
      sourceLabel: `${model.price.isDidactic ? 'Didàctic [D]' : 'Comercial'} (${model.price.source}, ${model.price.date})`,
      unitPriceLabel: formatCurrencyEur(model.price.amountEur),
      subtotalLabel: formatCurrencyEur(subtotal),
      isDidactic: model.price.isDidactic,
    });
  }

  // Link materials (bridges and coaxial cables)
  const linkUnitCounts = new Map<string, number>();
  const linkMeters = new Map<string, number>();
  for (const link of project.links) {
    if (!link.catalogModelId) continue;
    const model = catalogMap[link.catalogModelId];
    if (model?.subtype === 'coax_rg6' || link.linkType === 'coax_rg6') {
      linkMeters.set(
        link.catalogModelId,
        (linkMeters.get(link.catalogModelId) ?? 0) + (link.lengthMeters ?? 0),
      );
    } else {
      linkUnitCounts.set(link.catalogModelId, (linkUnitCounts.get(link.catalogModelId) ?? 0) + 1);
    }
  }

  for (const [modelId, qty] of linkUnitCounts.entries()) {
    const model = catalogMap[modelId];
    if (!model?.price) continue;
    const subtotal = qty * model.price.amountEur;
    totalEur += subtotal;
    rows.push({
      item: `${model.manufacturer} ${model.reference} · ${model.nameCa}`,
      qtyLabel: `${qty} u.`,
      sourceLabel: `${model.price.isDidactic ? 'Didàctic [D]' : 'Comercial'} (${model.price.source}, ${model.price.date})`,
      unitPriceLabel: formatCurrencyEur(model.price.amountEur),
      subtotalLabel: formatCurrencyEur(subtotal),
      isDidactic: model.price.isDidactic,
    });
  }

  for (const [modelId, meters] of linkMeters.entries()) {
    const model = catalogMap[modelId];
    if (!model?.price) continue;
    const isRoll = /100\s*m|bobina|rotllo/i.test(`${model.nameCa} ${model.price.source}`);
    const rolls = Math.max(1, Math.ceil(meters / 100));
    const billableQty = isRoll ? rolls : meters;
    const qtyLabel = isRoll
      ? `${rolls} ${rolls === 1 ? 'rotllo' : 'rotllos'} (${meters.toFixed(1).replace('.', ',')} m)`
      : `${meters.toFixed(1).replace('.', ',')} m`;
    const subtotal = billableQty * model.price.amountEur;
    totalEur += subtotal;
    rows.push({
      item: `${model.manufacturer} ${model.reference} · ${model.nameCa}`,
      qtyLabel,
      sourceLabel: `${model.price.isDidactic ? 'Didàctic [D]' : 'Comercial'} (${model.price.source}, ${model.price.date})`,
      unitPriceLabel: formatCurrencyEur(model.price.amountEur),
      subtotalLabel: formatCurrencyEur(subtotal),
      isDidactic: model.price.isDidactic,
    });
  }

  layout.drawTable({
    columns: [
      { header: 'Material / Referència', width: 174.28, bold: true, getValue: (r) => r.item },
      { header: 'Quantitat', width: 58, align: 'right', getValue: (r) => r.qtyLabel },
      {
        header: 'Tipus / Font del preu',
        width: 146,
        getValue: (r) => r.sourceLabel,
        getColor: (r) => (r.isDidactic ? PDF_COLORS.amber : PDF_COLORS.green),
      },
      { header: 'Preu unit.', width: 65, align: 'right', getValue: (r) => r.unitPriceLabel },
      { header: 'Subtotal', width: 68, align: 'right', bold: true, getValue: (r) => r.subtotalLabel },
    ],
    rows,
    fontSize: 7.3,
    emptyMessage: 'Cap material valorat al projecte.',
  });

  // Total strip
  const stripH = 22;
  layout.ensureSpace(stripH + 10);
  const topY = layout.cursorY + 4;
  const bottomY = topY - stripH;

  layout.page.drawRectangle({
    x: PAGE_MARGIN,
    y: bottomY,
    width: CONTENT_WIDTH,
    height: stripH,
    color: PDF_COLORS.headerTint,
    borderColor: PDF_COLORS.navy,
    borderWidth: 0.75,
  });

  layout.page.drawText(
    sanitizePdfText('TOTAL ESTIMAT DE MATERIAL [D] (sense mà d’obra ni xarxa de distribució)', layout.bold),
    {
      x: PAGE_MARGIN + 8,
      y: bottomY + 7.5,
      size: 8.0,
      font: layout.bold,
      color: PDF_COLORS.navy,
    },
  );

  const totalText = sanitizePdfText(formatCurrencyEur(totalEur), layout.bold);
  const totalW = layout.bold.widthOfTextAtSize(totalText, 9.5);
  layout.page.drawText(totalText, {
    x: PAGE_MARGIN + CONTENT_WIDTH - totalW - 8,
    y: bottomY + 7,
    size: 9.5,
    font: layout.bold,
    color: PDF_COLORS.navy,
  });

  layout.cursorY = bottomY - 12;
}

interface IncidentRow {
  category: string;
  severity: string;
  code: string;
  message: string;
  isError: boolean;
}

function renderSection11IncidentsLogObservations(
  layout: PdfLayout,
  project: ProjectDocument,
  simulation: SimulationResult,
): void {
  layout.drawSectionTitle('11', "Incidències, registre d'accions i observacions de l'alumne");

  // 11.1 Incidents
  layout.drawSubheading('11.1 Incidències i diagnòstics detectats', 30);
  const incidents: IncidentRow[] = [
    ...simulation.wiringErrors.map((w) => ({
      category: 'Cablejat',
      severity: w.severity === 'error' ? 'Error' : 'Avís',
      code: w.code,
      message: w.messageCa,
      isError: w.severity === 'error',
    })),
    ...simulation.equipmentDiagnostics.map((d) => ({
      category: 'Equipament',
      severity: d.severity === 'error' ? 'Error' : 'Avís',
      code: d.code,
      message: `${d.nodeId}: ${d.messageCa}`,
      isError: d.severity === 'error',
    })),
  ];

  if (incidents.length === 0) {
    layout.drawCalloutBox("Cap incidència de cablejat ni d'equipament detectada.", {
      bgColor: PDF_COLORS.greenBg,
      borderColor: PDF_COLORS.green,
      textColor: PDF_COLORS.green,
      fontSize: 8.0,
    });
  } else {
    layout.drawTable({
      columns: [
        { header: 'Àmbit', width: 64, bold: true, getValue: (r) => r.category },
        {
          header: 'Gravetat',
          width: 54,
          align: 'center',
          bold: true,
          getValue: (r) => r.severity,
          getColor: (r) => (r.isError ? PDF_COLORS.red : PDF_COLORS.amber),
        },
        { header: 'Codi', width: 108, getValue: (r) => r.code },
        { header: 'Descripció', width: CONTENT_WIDTH - 226, getValue: (r) => r.message },
      ],
      rows: incidents,
      fontSize: 7.3,
    });
  }

  if (project.faultReport) {
    const faultText =
      `Símptomes: ${project.faultReport.symptoms}\n` +
      `Hipòtesi: ${project.faultReport.hypothesis}\n` +
      `Element localitzat: ${project.faultReport.locatedElementId}`;
    layout.drawCalloutBox(faultText, {
      boldPrefix: 'Informe de diagnosi:',
      bgColor: PDF_COLORS.surface,
      borderColor: PDF_COLORS.navy,
      fontSize: 7.8,
    });
  }

  // 11.2 Action log
  layout.drawSubheading("11.2 Registre cronològic d'accions", 56);
  const sortedLog = [...project.actionLog].sort((a, b) =>
    a.timestamp.localeCompare(b.timestamp),
  );

  layout.drawTable({
    columns: [
      { header: 'Data / Hora', width: 108, getValue: (e) => formatDateTimeCa(e.timestamp) },
      { header: "Tipus d'acció", width: 112, bold: true, getValue: (e) => actionLogTypeLabelCa(e.type) },
      { header: 'Resum', width: CONTENT_WIDTH - 220, getValue: (e) => e.summaryCa },
    ],
    rows: sortedLog,
    fontSize: 7.3,
    emptyMessage: "Sense accions registrades al registre d'activitat.",
  });

  // 11.3 Observations (multi-page robust word wrap)
  layout.drawSubheading("11.3 Observacions de l'alumne", 36);
  const obsText =
    project.observations && project.observations.trim().length > 0
      ? project.observations
      : "Sense observacions enregistrades per l'alumne.";

  layout.drawParagraphBlock(obsText, {
    fontSize: 8.5,
    lineHeight: 12.4,
    continuationTitle: "11.3 Observacions de l'alumne (continuació)",
  });
}

// Keep wrapTextToLines referenced if needed by callers, and suppress unused import warning
export { wrapTextToLines };

export async function generateReportPdf(args: GenerateReportPdfArgs): Promise<Uint8Array> {
  const { project, scenario, catalogMap, simulation, verification, fonts, generatedAt } = args;

  const pdfDoc = await PDFDocument.create();
  pdfDoc.registerFontkit(fontkit as unknown as Parameters<PDFDocument['registerFontkit']>[0]);

  const regular = await pdfDoc.embedFont(fonts.regular, { subset: false });
  const bold = await pdfDoc.embedFont(fonts.bold, { subset: false });

  const timestamp = generatedAt ?? project.updatedAt ?? new Date().toISOString();
  const headerRight = `${scenario.id.toUpperCase()} · ${project.student.nameOrId || 'Alumne'} · ${project.statementDate}`;

  pdfDoc.setTitle(`Informe RITS - ${scenario.id} - ${project.student.nameOrId || 'Alumne'}`);
  pdfDoc.setSubject('Informe tècnic de muntatge i verificació de capçalera RITS (M0237)');
  pdfDoc.setCreator('Simulador RITS');
  pdfDoc.setProducer('Simulador RITS (pdf-lib)');

  const layout = new PdfLayout(pdfDoc, regular, bold, headerRight);

  const points = extractPoints(simulation);
  const resolvedScenario: PracticeScenario = {
    ...scenario,
    muxes: resolveScenarioMuxes(scenario, project.effectiveSeed || scenario.baseSeed),
  };

  // Sections 1 to 11 (Apartado 10)
  renderTitleAndSection1(layout, args, timestamp);
  renderSection2Curriculum(layout, scenario);

  layout.drawSectionTitle('3', 'Esquema vectorial normalitzat (UNE-EN 60617)', 240);
  renderNormalizedSchematic(layout, project, catalogMap);

  renderSection4Inventory(layout, project, catalogMap);
  renderSection5Wiring(layout, project, catalogMap);
  renderSection6Settings(layout, project, catalogMap);
  renderSection7LevelsAndTraces(layout, resolvedScenario, simulation, points);

  layout.drawSectionTitle('8', "Gràfics vectorials d'espectre simulat", 190);
  renderSpectrumCharts(layout, resolvedScenario, points.antennaPoint, points.headendOutputPoint);

  renderSection9Rules(layout, verification);
  renderSection10Budget(layout, project, catalogMap);
  renderSection11IncidentsLogObservations(layout, project, simulation);

  layout.finalizeFooters(project.fingerprintSha256);

  return await pdfDoc.save();
}
