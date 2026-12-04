import {
  channelCenterFreqMhz,
  type ChannelSample,
  type MeasurementPointResult,
  type PracticeScenario,
} from '../contracts';
import type { PdfLayout } from './pdfLayout';
import { CONTENT_WIDTH, PAGE_MARGIN, PDF_COLORS } from './types';
import { formatNumberCa, sanitizePdfText, truncateToWidth } from './textWrap';

interface SpectrumBarDatum {
  channel: number;
  freqMhz: number;
  label: string;
  sample?: ChannelSample;
}

function buildBarSeries(
  scenario: PracticeScenario,
  point: MeasurementPointResult | undefined,
): SpectrumBarDatum[] {
  const byChannel = new Map<number, SpectrumBarDatum>();

  for (const mux of scenario.muxes) {
    byChannel.set(mux.channel, {
      channel: mux.channel,
      freqMhz: channelCenterFreqMhz(mux.channel),
      label: `C${mux.channel}`,
    });
  }

  if (point) {
    for (const sample of point.channels) {
      const existing = byChannel.get(sample.channel);
      byChannel.set(sample.channel, {
        channel: sample.channel,
        freqMhz: sample.frequencyMhz,
        label: existing?.label ?? `C${sample.channel}`,
        sample,
      });
    }
  }

  return Array.from(byChannel.values()).sort((a, b) => a.channel - b.channel);
}

function drawSingleSpectrumPanel(
  layout: PdfLayout,
  x: number,
  topY: number,
  width: number,
  height: number,
  title: string,
  point: MeasurementPointResult | undefined,
  scenario: PracticeScenario,
): void {
  const bottomY = topY - height;
  const page = layout.page;

  // Outer card frame
  page.drawRectangle({
    x,
    y: bottomY,
    width,
    height,
    color: PDF_COLORS.white,
    borderColor: PDF_COLORS.borderStrong,
    borderWidth: 0.7,
  });

  // Header strip
  page.drawRectangle({
    x,
    y: topY - 22,
    width,
    height: 22,
    color: PDF_COLORS.headerTint,
    borderColor: PDF_COLORS.border,
    borderWidth: 0.5,
  });

  page.drawText(truncateToWidth(title, layout.bold, 7.8, width - 12), {
    x: x + 7,
    y: topY - 10,
    size: 7.8,
    font: layout.bold,
    color: PDF_COLORS.navy,
  });

  const aggText = point?.aggregatePowerDbuv !== null && point?.aggregatePowerDbuv !== undefined
    ? `Potència agregada: ${formatNumberCa(point.aggregatePowerDbuv, 1, 'dBµV')}`
    : 'Potència agregada: No avaluable';
  page.drawText(sanitizePdfText(aggText, layout.regular), {
    x: x + 7,
    y: topY - 19,
    size: 6.5,
    font: layout.regular,
    color: PDF_COLORS.textMuted,
  });

  // Plot area
  const plotLeft = x + 32;
  const plotRight = x + width - 10;
  const plotTop = topY - 32;
  const plotBottom = bottomY + 34;
  const plotW = plotRight - plotLeft;
  const plotH = plotTop - plotBottom;

  const yMin = 20;
  const yMax = 125;
  const mapValY = (dbuv: number): number => {
    const clamped = Math.max(yMin, Math.min(yMax, dbuv));
    return plotBottom + ((clamped - yMin) / (yMax - yMin)) * plotH;
  };

  // Horizontal grid lines & Y axis ticks
  const ticks = [20, 40, 60, 80, 100, 120];
  for (const tick of ticks) {
    const ty = mapValY(tick);
    page.drawLine({
      start: { x: plotLeft, y: ty },
      end: { x: plotRight, y: ty },
      thickness: 0.4,
      color: PDF_COLORS.border,
    });
    const tickLabel = String(tick);
    const lw = layout.regular.widthOfTextAtSize(tickLabel, 6.2);
    page.drawText(tickLabel, {
      x: plotLeft - lw - 4,
      y: ty - 2,
      size: 6.2,
      font: layout.regular,
      color: PDF_COLORS.textMuted,
    });
  }

  // Y axis unit label
  page.drawText(sanitizePdfText('dBµV', layout.bold), {
    x: x + 6,
    y: plotTop + 2,
    size: 6.0,
    font: layout.bold,
    color: PDF_COLORS.textMuted,
  });

  // Axes
  page.drawLine({
    start: { x: plotLeft, y: plotBottom },
    end: { x: plotLeft, y: plotTop },
    thickness: 0.75,
    color: PDF_COLORS.textDark,
  });
  page.drawLine({
    start: { x: plotLeft, y: plotBottom },
    end: { x: plotRight, y: plotBottom },
    thickness: 0.75,
    color: PDF_COLORS.textDark,
  });

  // ICT Limit line at 113 dBµV
  const limitY = mapValY(113);
  page.drawLine({
    start: { x: plotLeft, y: limitY },
    end: { x: plotRight, y: limitY },
    thickness: 1.0,
    color: PDF_COLORS.red,
    dashArray: [3.5, 2],
  });
  const limitLbl = sanitizePdfText('Límit ICT 113 dBµV', layout.bold);
  const limitLblW = layout.bold.widthOfTextAtSize(limitLbl, 6.0);
  page.drawText(limitLbl, {
    x: plotRight - limitLblW - 2,
    y: limitY + 2.5,
    size: 6.0,
    font: layout.bold,
    color: PDF_COLORS.red,
  });

  // Bars
  const series = buildBarSeries(scenario, point);
  if (series.length === 0) {
    const emptyTxt = sanitizePdfText('Sense canals disponibles', layout.regular);
    const ew = layout.regular.widthOfTextAtSize(emptyTxt, 7.5);
    page.drawText(emptyTxt, {
      x: plotLeft + (plotW - ew) / 2,
      y: plotBottom + plotH / 2,
      size: 7.5,
      font: layout.regular,
      color: PDF_COLORS.textMuted,
    });
  } else {
    const slotW = plotW / series.length;
    const barW = Math.min(24, Math.max(10, slotW * 0.54));

    for (let i = 0; i < series.length; i++) {
      const datum = series[i];
      const barCenterX = plotLeft + slotW * (i + 0.5);
      const barX = barCenterX - barW / 2;

      const sample = datum.sample;
      if (sample && sample.levelDbuv !== null) {
        const barTopY = mapValY(sample.levelDbuv);
        const barH = Math.max(2, barTopY - plotBottom);
        const hasIssue = !sample.reliable || sample.overloadFlags.length > 0;
        const barColor = hasIssue
          ? PDF_COLORS.red
          : sample.nature === 'LTE-SYNTHETIC'
            ? PDF_COLORS.spectrumLte
            : PDF_COLORS.spectrumBar;

        page.drawRectangle({
          x: barX,
          y: plotBottom,
          width: barW,
          height: barH,
          color: barColor,
        });

        const valStr = sample.levelDbuv.toFixed(1).replace('.', ',') + (hasIssue ? '*' : '');
        const valW = layout.bold.widthOfTextAtSize(valStr, 6.2);
        const valY = Math.min(plotTop - 6, barTopY + 3);
        page.drawText(valStr, {
          x: barCenterX - valW / 2,
          y: valY,
          size: 6.2,
          font: layout.bold,
          color: hasIssue ? PDF_COLORS.red : PDF_COLORS.textDark,
        });
      } else {
        // Missing / absent channel placeholder
        page.drawRectangle({
          x: barX,
          y: plotBottom,
          width: barW,
          height: 8,
          borderColor: PDF_COLORS.borderStrong,
          borderWidth: 0.6,
          borderDashArray: [2, 2],
        });
        const naW = layout.regular.widthOfTextAtSize('N/A', 6.0);
        page.drawText('N/A', {
          x: barCenterX - naW / 2,
          y: plotBottom + 11,
          size: 6.0,
          font: layout.regular,
          color: PDF_COLORS.textMuted,
        });
      }

      // X-axis labels (channel + MHz)
      const chW = layout.bold.widthOfTextAtSize(datum.label, 6.6);
      page.drawText(datum.label, {
        x: barCenterX - chW / 2,
        y: plotBottom - 9,
        size: 6.6,
        font: layout.bold,
        color: PDF_COLORS.textDark,
      });

      const freqLabel = `${datum.freqMhz}`;
      const fw = layout.regular.widthOfTextAtSize(freqLabel, 5.6);
      page.drawText(freqLabel, {
        x: barCenterX - fw / 2,
        y: plotBottom - 16.5,
        size: 5.6,
        font: layout.regular,
        color: PDF_COLORS.textMuted,
      });
    }
  }

  // Explicit didactic footer inside chart box
  const tagText = sanitizePdfText('Espectre simulat — Estimació didàctica', layout.bold);
  const tagW = layout.bold.widthOfTextAtSize(tagText, 6.4);
  page.drawText(tagText, {
    x: x + (width - tagW) / 2,
    y: bottomY + 5.5,
    size: 6.4,
    font: layout.bold,
    color: PDF_COLORS.navyLight,
  });
}

export function renderSpectrumCharts(
  layout: PdfLayout,
  scenario: PracticeScenario,
  antennaPoint: MeasurementPointResult | undefined,
  headendOutputPoint: MeasurementPointResult | undefined,
): void {
  const chartH = 178;
  const legendH = 18;
  layout.ensureSpace(chartH + legendH + 14);

  const gap = 13;
  const panelW = (CONTENT_WIDTH - gap) / 2;
  const topY = layout.cursorY;

  drawSingleSpectrumPanel(
    layout,
    PAGE_MARGIN,
    topY,
    panelW,
    chartH,
    'Entrada (sortida antena de captació)',
    antennaPoint,
    scenario,
  );

  drawSingleSpectrumPanel(
    layout,
    PAGE_MARGIN + panelW + gap,
    topY,
    panelW,
    chartH,
    'Sortida de capçalera (cap a xarxa RITS)',
    headendOutputPoint,
    scenario,
  );

  layout.cursorY = topY - chartH - 4;

  // Compact color legend strip
  const stripY = layout.cursorY - 12;
  layout.page.drawRectangle({
    x: PAGE_MARGIN,
    y: stripY,
    width: CONTENT_WIDTH,
    height: 14,
    color: PDF_COLORS.surface,
    borderColor: PDF_COLORS.border,
    borderWidth: 0.4,
  });

  const items = [
    { color: PDF_COLORS.spectrumBar, label: 'COFDM-TV fiable' },
    { color: PDF_COLORS.red, label: '* Canal no fiable / sobrecàrrega' },
    { color: PDF_COLORS.spectrumLte, label: 'LTE sintètic (>694 MHz)' },
  ];
  let cx = PAGE_MARGIN + 8;
  for (const item of items) {
    layout.page.drawRectangle({
      x: cx,
      y: stripY + 4.5,
      width: 7,
      height: 5,
      color: item.color,
    });
    const txt = sanitizePdfText(item.label, layout.regular);
    layout.page.drawText(txt, {
      x: cx + 10,
      y: stripY + 4.5,
      size: 6.5,
      font: layout.regular,
      color: PDF_COLORS.textDark,
    });
    cx += 18 + layout.regular.widthOfTextAtSize(txt, 6.5) + 14;
  }

  layout.cursorY = stripY - 10;
}
