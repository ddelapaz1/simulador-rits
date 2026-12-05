import React, { useId } from 'react';
import type { Node, NodeProps } from '@xyflow/react';
import type { CatalogEquipmentModel, PlacedNode } from '../contracts';
import {
  RACK_HEIGHT_PX,
  rackWidthPx,
  slotOffsetPx,
  slotPitchPx,
} from '../domain/rack/rackLayout';

export interface RitsRackNodeData extends Record<string, unknown> {
  placedNode: PlacedNode;
  model: CatalogEquipmentModel;
  occupiedSlots: number[];
}

export type RitsRackFlowNode = Node<RitsRackNodeData, 'ritsRack'>;

/** Alçada i posició vertical del carril (34 mm del suport Televés 5239). */
const RAIL_Y = 128;
const RAIL_H = 51;

/**
 * Suport de paret amb carril: les posicions lliures es veuen numerades i els mòduls
 * (nodes fills) s'hi encaixen l'un al costat de l'altre.
 */
export const RitsRackNode: React.FC<NodeProps<RitsRackFlowNode>> = ({ data, selected }) => {
  const { placedNode, model, occupiedSlots } = data;
  const gradId = `rack-rail-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const width = rackWidthPx(model);
  const pitch = slotPitchPx(model);
  const slots = model.rackSpec?.slots ?? 0;
  const occupied = new Set(occupiedSlots);
  const used = occupiedSlots.length;

  return (
    <div
      className={['rits-rack-node', selected ? 'rits-node-selected' : ''].filter(Boolean).join(' ')}
      style={{ width, height: RACK_HEIGHT_PX }}
      data-testid={`rits-node-${placedNode.id}`}
      aria-label={`${model.nameCa} (${placedNode.id})`}
      title={`${model.nameCa} · ${used}/${slots} posicions ocupades`}
    >
      <div className="rits-rack-caption">
        <span className="rits-node-id">{placedNode.settings.label || placedNode.id}</span>
        <span className="rits-node-chip">
          {model.manufacturer} {model.reference} · {used}/{slots} posicions
        </span>
      </div>
      <svg width={width} height={RACK_HEIGHT_PX} viewBox={`0 0 ${width} ${RACK_HEIGHT_PX}`} aria-hidden="true">
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#e5e7eb" />
            <stop offset="35%" stopColor="#9ca3af" />
            <stop offset="65%" stopColor="#d1d5db" />
            <stop offset="100%" stopColor="#6b7280" />
          </linearGradient>
        </defs>
        {/* Zona de paret on es munten els mòduls */}
        <rect
          x={1}
          y={1}
          width={width - 2}
          height={RACK_HEIGHT_PX - 2}
          rx={6}
          fill="rgba(226, 232, 240, 0.35)"
          stroke="#94a3b8"
          strokeDasharray="6 4"
        />
        {/* Carril metàl·lic */}
        <rect x={2} y={RAIL_Y} width={width - 4} height={RAIL_H} rx={3} fill={`url(#${gradId})`} stroke="#4b5563" />
        <line x1={4} y1={RAIL_Y + 10} x2={width - 4} y2={RAIL_Y + 10} stroke="#6b7280" strokeWidth={1} />
        <line x1={4} y1={RAIL_Y + RAIL_H - 10} x2={width - 4} y2={RAIL_Y + RAIL_H - 10} stroke="#6b7280" strokeWidth={1} />
        {/* Forats de fixació a paret */}
        {[10, width - 10].map((x) => (
          <ellipse key={x} cx={x} cy={RAIL_Y + RAIL_H / 2} rx={3.5} ry={6} fill="#374151" />
        ))}
        {/* Posicions numerades */}
        {Array.from({ length: slots }, (_, slot) => {
          const { x } = slotOffsetPx(model, slot);
          const free = !occupied.has(slot);
          return (
            <g key={slot}>
              <line x1={x} y1={RAIL_Y + 2} x2={x} y2={RAIL_Y + RAIL_H - 2} stroke="#4b5563" strokeWidth={0.8} />
              {free && (
                <>
                  <rect
                    x={x + 3}
                    y={18}
                    width={pitch - 6}
                    height={RACK_HEIGHT_PX - 36}
                    rx={3}
                    fill="none"
                    stroke="#cbd5e1"
                    strokeDasharray="3 3"
                  />
                  <text
                    x={x + pitch / 2}
                    y={RAIL_Y + RAIL_H / 2 + 4}
                    textAnchor="middle"
                    fontSize={11}
                    fontWeight={700}
                    fill="#1f2937"
                  >
                    {slot + 1}
                  </text>
                </>
              )}
            </g>
          );
        })}
        <line
          x1={slotOffsetPx(model, slots).x}
          y1={RAIL_Y + 2}
          x2={slotOffsetPx(model, slots).x}
          y2={RAIL_Y + RAIL_H - 2}
          stroke="#4b5563"
          strokeWidth={0.8}
        />
      </svg>
    </div>
  );
};
