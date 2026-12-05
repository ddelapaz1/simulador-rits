import React, { useId } from 'react';
import type { Node, NodeProps } from '@xyflow/react';
import { useTranslation } from 'react-i18next';
import type { RitsRoomGeometry } from './physical/ritsRoom';

export interface RitsRoomNodeData extends Record<string, unknown> {
  geometry: RitsRoomGeometry;
  /** Origen del node (coordenades absolutes) per passar la geometria a coordenades locals. */
  originX: number;
  originY: number;
  width: number;
  height: number;
}

export type RitsRoomFlowNode = Node<RitsRoomNodeData, 'ritsRoom' | 'ritsConduit'>;

export const RITS_ROOM_NODE_ID = '__rits-room';
export const RITS_CONDUIT_NODE_ID = '__rits-conduit';

/**
 * Recinte del RITS (planta vista de cara): parets de formigó i interior on s'allotgen els
 * equips. Va per sota de tots els equips i no és interactiu.
 */
export const RitsRoomNode: React.FC<NodeProps<RitsRoomFlowNode>> = ({ data }) => {
  const { t } = useTranslation();
  const { geometry: g, originX, originY, width, height } = data;
  const hatch = `rits-wall-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const l = g.left - originX;
  const tp = g.top - originY;
  const w = g.right - g.left;
  const h = g.bottom - g.top;
  const cx = g.conduitX - originX;
  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className="rits-room-svg"
      data-testid="rits-room"
      aria-label={t('ritsRoom.title')}
      role="img"
    >
      <defs>
        <pattern id={hatch} width={8} height={8} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width={8} height={8} fill="#cbd5e1" />
          <line x1={0} y1={0} x2={0} y2={8} stroke="#94a3b8" strokeWidth={2} />
        </pattern>
      </defs>
      {/* exterior (coberta) */}
      <text x={l + w} y={tp - 10} textAnchor="end" fontSize={11} fontWeight={700} fill="#64748b">
        {t('ritsRoom.exterior')}
      </text>
      {/* paret: rectangle exterior ratllat i interior clar */}
      <rect x={l} y={tp} width={w} height={h} fill={`url(#${hatch})`} stroke="#64748b" strokeWidth={1.2} />
      <rect
        x={l + g.wall}
        y={tp + g.wall}
        width={w - 2 * g.wall}
        height={h - 2 * g.wall}
        fill="#f8fafc"
        stroke="#94a3b8"
        strokeWidth={1}
      />
      <text x={l + w - g.wall - 10} y={tp + h - g.wall - 10} textAnchor="end" fontSize={12} fontWeight={800} fill="#0e7490">
        {t('ritsRoom.title')}
      </text>
      {/* forat de la paret superior on va el passamurs */}
      <rect x={cx - g.conduitWidth / 2} y={tp} width={g.conduitWidth} height={g.wall} fill="#f1f5f9" />
    </svg>
  );
};

/**
 * Canalització d'enllaç superior: tub corrugat que baixa des de la coberta fins al
 * passamurs de la paret superior del RITS. Es dibuixa per sobre dels cables (translúcid)
 * perquè es vegi que els cables de les antenes hi passen per dins.
 */
export const RitsConduitNode: React.FC<NodeProps<RitsRoomFlowNode>> = ({ data }) => {
  const { t } = useTranslation();
  const { geometry: g, originX, originY, width, height } = data;
  const tp = g.top - originY;
  const cx = g.conduitX - originX;
  const ct = g.conduitTop - originY;
  const cw = g.conduitWidth;
  const ribs: number[] = [];
  for (let y = ct + 8; y < tp - 8; y += 6) ribs.push(y);
  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className="rits-conduit-svg"
      data-testid="rits-conduit"
      aria-label={t('ritsRoom.conduit')}
      role="img"
    >
      {/* tub corrugat (gris, translúcid) */}
      <rect x={cx - cw / 2} y={ct} width={cw} height={tp - ct} rx={4} fill="rgba(100,116,139,0.30)" stroke="#475569" strokeWidth={1.2} />
      {ribs.map((y) => (
        <path
          key={y}
          d={`M ${cx - cw / 2} ${y} Q ${cx} ${y + 2.6} ${cx + cw / 2} ${y}`}
          stroke="rgba(51,65,85,0.45)"
          strokeWidth={1.4}
          fill="none"
        />
      ))}
      {/* boca superior del tub */}
      <rect x={cx - cw / 2 - 3} y={ct - 3} width={cw + 6} height={8} rx={3} fill="#64748b" stroke="#334155" strokeWidth={0.9} />
      {/* passamurs: brida exterior, beina a través de la paret i brida interior */}
      <rect x={cx - cw / 2 - 10} y={tp - 6} width={cw + 20} height={7} rx={2} fill="#9ca3af" stroke="#374151" strokeWidth={0.9} />
      <rect x={cx - cw / 2 + 2} y={tp} width={cw - 4} height={g.wall} fill="rgba(148,163,184,0.45)" stroke="#475569" strokeWidth={0.9} />
      <rect x={cx - cw / 2 - 10} y={tp + g.wall - 1} width={cw + 20} height={7} rx={2} fill="#9ca3af" stroke="#374151" strokeWidth={0.9} />
      <text x={cx + cw / 2 + 14} y={tp + g.wall + 6} fontSize={10} fontWeight={700} fill="#334155">
        {t('ritsRoom.passThrough')}
      </text>
      <text x={cx + cw / 2 + 10} y={(ct + tp) / 2 + 4} fontSize={10} fontWeight={700} fill="#475569">
        {t('ritsRoom.conduit')}
      </text>
    </svg>
  );
};
