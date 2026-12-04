import React from 'react';
import { useTranslation } from 'react-i18next';
import type { ChannelSample, MeasurementPointResult } from '../contracts';

export interface SpectrumSvgProps {
  pointA: MeasurementPointResult;
  pointB?: MeasurementPointResult | null;
}

const CHART_WIDTH = 780;
const CHART_HEIGHT = 270;
const PAD_LEFT = 54;
const PAD_RIGHT = 24;
const PAD_TOP = 38;
const PAD_BOTTOM = 50;

export const SpectrumSvg: React.FC<SpectrumSvgProps> = ({ pointA, pointB }) => {
  const { t } = useTranslation();

  const allSamples = [...pointA.channels, ...(pointB ? pointB.channels : [])];
  const numericLevels = allSamples
    .map((c) => c.levelDbuv)
    .filter((v): v is number => typeof v === 'number' && Number.isFinite(v));

  const yMin = 20;
  const maxObserved = numericLevels.length > 0 ? Math.max(...numericLevels) : 110;
  const yMax = Math.max(120, Math.ceil((maxObserved + 8) / 10) * 10);

  const plotW = CHART_WIDTH - PAD_LEFT - PAD_RIGHT;
  const plotH = CHART_HEIGHT - PAD_TOP - PAD_BOTTOM;

  const yToPx = (dbuv: number): number => {
    const clamped = Math.max(yMin, Math.min(yMax, dbuv));
    const ratio = (clamped - yMin) / (yMax - yMin);
    return PAD_TOP + plotH * (1 - ratio);
  };

  // Build ordered unique channels (sorted by channel number)
  const channelMapA = new Map<number, ChannelSample>();
  pointA.channels.forEach((c) => channelMapA.set(c.channel, c));
  const channelMapB = new Map<number, ChannelSample>();
  pointB?.channels.forEach((c) => channelMapB.set(c.channel, c));

  const channels = Array.from(new Set([...channelMapA.keys(), ...channelMapB.keys()])).sort(
    (a, b) => a - b,
  );

  // Horizontal grid lines every 10 dB
  const gridTicks: number[] = [];
  for (let v = yMin; v <= yMax; v += 10) {
    gridTicks.push(v);
  }

  // Optional ICT 47–70 dBµV zone overlay when viewing user outlets
  const showOutletBand =
    pointA.kind === 'outlet_estimate' && (!pointB || pointB.kind === 'outlet_estimate');

  const slotWidth = channels.length > 0 ? plotW / channels.length : plotW;

  return (
    <div className="spectrum-card" data-testid="spectrum-chart-container">
      <div className="spectrum-header">
        <div>
          <strong className="spectrum-title" data-testid="spectrum-didactic-label">
            {t('meter.spectrumTitle')}
          </strong>
          <div className="caption-muted">{t('meter.spectrumSubtitle')}</div>
        </div>
        <div className="spectrum-legend">
          <span className="legend-chip">
            <span className="legend-swatch swatch-a" /> A: {pointA.labelCa}
          </span>
          {pointB && (
            <span className="legend-chip">
              <span className="legend-swatch swatch-b" /> B: {pointB.labelCa}
            </span>
          )}
        </div>
      </div>

      <svg
        viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
        className="spectrum-svg"
        role="img"
        aria-label={`${t('meter.spectrumTitle')} — ${pointA.labelCa}`}
        data-testid="spectrum-svg"
      >
        <defs>
          <pattern
            id="unreliable-hatch"
            width="6"
            height="6"
            patternTransform="rotate(45 0 0)"
            patternUnits="userSpaceOnUse"
          >
            <line x1="0" y1="0" x2="0" y2="6" stroke="#dc2626" strokeWidth="2" strokeOpacity="0.45" />
          </pattern>
        </defs>

        {/* Chart background */}
        <rect
          x={PAD_LEFT}
          y={PAD_TOP}
          width={plotW}
          height={plotH}
          fill="#f8fafc"
          stroke="#cbd5e1"
          strokeWidth="1"
        />

        {/* Optional ICT 47..70 dBµV outlet range */}
        {showOutletBand && (
          <rect
            x={PAD_LEFT}
            y={yToPx(70)}
            width={plotW}
            height={yToPx(47) - yToPx(70)}
            fill="#dcfce7"
            opacity={0.55}
          />
        )}

        {/* Horizontal gridlines & Y ticks */}
        {gridTicks.map((tick) => {
          const y = yToPx(tick);
          return (
            <g key={tick}>
              <line
                x1={PAD_LEFT}
                y1={y}
                x2={CHART_WIDTH - PAD_RIGHT}
                y2={y}
                stroke="#e2e8f0"
                strokeWidth="1"
              />
              <text
                x={PAD_LEFT - 8}
                y={y + 3.5}
                textAnchor="end"
                fontSize="10"
                fill="#475569"
                fontFamily="var(--font-mono)"
              >
                {tick}
              </text>
            </g>
          );
        })}

        {/* Y axis unit label */}
        <text x={14} y={PAD_TOP - 12} fontSize="10" fontWeight="700" fill="#334155">
          dBµV
        </text>
        <text
          x={CHART_WIDTH - PAD_RIGHT}
          y={PAD_TOP - 12}
          textAnchor="end"
          fontSize="10"
          fontWeight="600"
          fill="#64748b"
        >
          {t('meter.spectrumTitle')}
        </text>

        {/* Channels & Bars */}
        {channels.map((ch, idx) => {
          const sampleA = channelMapA.get(ch);
          const sampleB = channelMapB.get(ch);
          const centerX = PAD_LEFT + slotWidth * (idx + 0.5);
          const freq = sampleA?.frequencyMhz ?? sampleB?.frequencyMhz ?? 474 + 8 * (ch - 21);

          const barWidth = pointB ? Math.min(34, slotWidth * 0.28) : Math.min(48, slotWidth * 0.42);
          const gap = pointB ? 4 : 0;

          const renderBar = (
            sample: ChannelSample | undefined,
            xPos: number,
            fillColor: string,
            tag: string,
          ) => {
            if (!sample) return null;
            if (sample.levelDbuv === null) {
              return (
                <g key={tag}>
                  <rect
                    x={xPos}
                    y={PAD_TOP + plotH - 18}
                    width={barWidth}
                    height={18}
                    fill="none"
                    stroke="#94a3b8"
                    strokeDasharray="3 2"
                    strokeWidth="1.2"
                  />
                  <text
                    x={xPos + barWidth / 2}
                    y={PAD_TOP + plotH - 23}
                    textAnchor="middle"
                    fontSize="9.5"
                    fontWeight="700"
                    fill="#64748b"
                  >
                    ×
                  </text>
                </g>
              );
            }

            const topY = yToPx(sample.levelDbuv);
            const bottomY = yToPx(yMin);
            const barH = Math.max(2, bottomY - topY);
            const isWarn = !sample.reliable || sample.overloadFlags.length > 0;

            return (
              <g key={tag}>
                <rect
                  x={xPos}
                  y={topY}
                  width={barWidth}
                  height={barH}
                  rx="2"
                  fill={fillColor}
                  stroke={isWarn ? '#dc2626' : fillColor}
                  strokeWidth={isWarn ? '2' : '1'}
                />
                {isWarn && (
                  <rect
                    x={xPos}
                    y={topY}
                    width={barWidth}
                    height={barH}
                    rx="2"
                    fill="url(#unreliable-hatch)"
                  />
                )}
                <text
                  x={xPos + barWidth / 2}
                  y={Math.max(PAD_TOP + 10, topY - 5)}
                  textAnchor="middle"
                  fontSize="10"
                  fontWeight="700"
                  fill={isWarn ? '#b91c1c' : '#0f172a'}
                  fontFamily="var(--font-mono)"
                >
                  {sample.levelDbuv.toFixed(1)}
                  {isWarn ? '!' : ''}
                </text>
              </g>
            );
          };

          return (
            <g key={ch}>
              {pointB ? (
                <>
                  {renderBar(sampleA, centerX - barWidth - gap / 2, '#0284c7', 'A')}
                  {renderBar(sampleB, centerX + gap / 2, '#d97706', 'B')}
                </>
              ) : (
                renderBar(sampleA, centerX - barWidth / 2, '#0284c7', 'A')
              )}

              {/* X-axis label */}
              <text
                x={centerX}
                y={CHART_HEIGHT - PAD_BOTTOM + 16}
                textAnchor="middle"
                fontSize="11"
                fontWeight="700"
                fill="#0f172a"
              >
                C{ch}
              </text>
              <text
                x={centerX}
                y={CHART_HEIGHT - PAD_BOTTOM + 30}
                textAnchor="middle"
                fontSize="9.5"
                fill="#64748b"
                fontFamily="var(--font-mono)"
              >
                {freq} MHz
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};
