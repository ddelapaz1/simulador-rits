import React from 'react';
import type { EquipmentFamily, EquipmentSubtype } from '../contracts';
import {
  IEC60617_SYMBOLS,
  resolveSymbolKind,
  type NormalizedSymbolKind,
  type SymbolPrimitive,
} from '../symbols/iec60617';

export interface NormalizedSymbolSvgProps {
  kind?: NormalizedSymbolKind;
  family?: EquipmentFamily;
  subtype?: EquipmentSubtype;
  width?: number;
  height?: number;
  className?: string;
  title?: string;
}

function resolveFill(fill: 'none' | 'surface' | 'accent' | undefined): string {
  if (fill === 'surface') return 'var(--symbol-surface, #f8fafc)';
  if (fill === 'accent') return 'var(--symbol-accent, #0369a1)';
  return 'none';
}

function renderPrimitive(primitive: SymbolPrimitive, index: number): React.ReactNode {
  switch (primitive.kind) {
    case 'line':
      return (
        <line
          key={index}
          x1={primitive.x1}
          y1={primitive.y1}
          x2={primitive.x2}
          y2={primitive.y2}
          stroke="currentColor"
          strokeWidth={primitive.strokeWidth ?? 1.6}
          strokeLinecap="round"
          strokeDasharray={primitive.dashed ? '3 2.5' : undefined}
        />
      );
    case 'rect':
      return (
        <rect
          key={index}
          x={primitive.x}
          y={primitive.y}
          width={primitive.width}
          height={primitive.height}
          rx={primitive.rx ?? 0}
          fill={resolveFill(primitive.fill)}
          stroke="currentColor"
          strokeWidth={1.6}
        />
      );
    case 'polygon':
      return (
        <polygon
          key={index}
          points={primitive.points.map(([x, y]) => `${x},${y}`).join(' ')}
          fill={resolveFill(primitive.fill)}
          stroke="currentColor"
          strokeWidth={1.6}
          strokeLinejoin="round"
        />
      );
    case 'circle':
      return (
        <circle
          key={index}
          cx={primitive.cx}
          cy={primitive.cy}
          r={primitive.r}
          fill={resolveFill(primitive.fill)}
          stroke="currentColor"
          strokeWidth={1.5}
        />
      );
    case 'path':
      return (
        <path
          key={index}
          d={primitive.d}
          fill="none"
          stroke="currentColor"
          strokeWidth={1.6}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      );
    case 'text':
      return (
        <text
          key={index}
          x={primitive.x}
          y={primitive.y}
          fontSize={primitive.fontSize}
          fontWeight={700}
          textAnchor="middle"
          fill="currentColor"
          fontFamily="var(--font-mono)"
        >
          {primitive.text}
        </text>
      );
  }
}

export const NormalizedSymbolSvg: React.FC<NormalizedSymbolSvgProps> = ({
  kind,
  family,
  subtype,
  width = 64,
  height = 48,
  className,
  title,
}) => {
  const resolvedKind = kind ?? resolveSymbolKind(family ?? 'passive', subtype);
  const symbol = IEC60617_SYMBOLS[resolvedKind];
  const [vx, vy, vw, vh] = symbol.viewBox;

  return (
    <svg
      viewBox={`${vx} ${vy} ${vw} ${vh}`}
      width={width}
      height={height}
      className={className}
      role="img"
      aria-label={title ?? symbol.labelCa}
    >
      <title>{title ?? symbol.labelCa}</title>
      {symbol.primitives.map((primitive, idx) => renderPrimitive(primitive, idx))}
    </svg>
  );
};
