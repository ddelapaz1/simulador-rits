import React from 'react';
import {
  BaseEdge,
  EdgeLabelRenderer,
  getSmoothStepPath,
  type Edge,
  type EdgeProps,
} from '@xyflow/react';
import type { LinkType, PlacedLink } from '../contracts';

export interface RitsEdgeData extends Record<string, unknown> {
  placedLink: PlacedLink;
  hasError: boolean;
  errorMessage?: string;
  onRemoveLink: (linkId: string) => void;
}

export type RitsFlowEdge = Edge<RitsEdgeData, 'ritsEdge'>;

function getEdgeStyle(linkType: LinkType, hasError: boolean, selected: boolean) {
  if (hasError) {
    return {
      stroke: '#dc2626',
      strokeWidth: selected ? 4 : 3,
      strokeDasharray: linkType === 'dc_power' ? '6 4' : undefined,
    };
  }
  switch (linkType) {
    case 'bridge_z':
      return {
        stroke: '#1e3a8a',
        strokeWidth: selected ? 5.5 : 4.5,
      };
    case 'direct_f':
      return {
        stroke: '#4338ca',
        strokeWidth: selected ? 3.8 : 2.8,
      };
    case 'dc_power':
      return {
        stroke: '#b45309',
        strokeWidth: selected ? 3.5 : 2.5,
        strokeDasharray: '6 4',
      };
    case 'coax_rg6':
    default:
      return {
        stroke: '#0369a1',
        strokeWidth: selected ? 3.8 : 2.8,
      };
  }
}

function getEdgeLabel(link: PlacedLink): string {
  switch (link.linkType) {
    case 'bridge_z':
      return 'Pont Z';
    case 'direct_f':
      return 'Directe F';
    case 'dc_power':
      return '+24 Vcc';
    case 'coax_rg6':
    default:
      return `RG-6${link.lengthMeters !== undefined ? ` · ${link.lengthMeters} m` : ''}`;
  }
}

export const RitsEdge: React.FC<EdgeProps<RitsFlowEdge>> = ({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  data,
  selected,
}) => {
  const [edgePath, labelX, labelY] = getSmoothStepPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
    borderRadius: 8,
  });

  const link = data?.placedLink;
  if (!link) {
    return <BaseEdge id={id} path={edgePath} />;
  }

  const style = getEdgeStyle(link.linkType, Boolean(data?.hasError), Boolean(selected));
  const labelText = getEdgeLabel(link);

  return (
    <>
      {/* White halo separator for clear schematic crossing vs port junction */}
      <path
        d={edgePath}
        fill="none"
        stroke="#ffffff"
        strokeWidth={(Number(style.strokeWidth) || 3) + 5}
        strokeLinecap="round"
        strokeOpacity={0.92}
        className="react-flow__edge-interaction"
      />
      <BaseEdge
        id={id}
        path={edgePath}
        style={style}
      />
      <EdgeLabelRenderer>
        <div
          style={{
            position: 'absolute',
            transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`,
            pointerEvents: 'all',
          }}
          className={[
            'rits-edge-label',
            `rits-edge-label-${link.linkType}`,
            data?.hasError ? 'rits-edge-label-error' : '',
            selected ? 'rits-edge-label-selected' : '',
          ]
            .filter(Boolean)
            .join(' ')}
          title={data?.errorMessage || labelText}
          data-testid={`edge-label-${link.id}`}
        >
          <span>{labelText}</span>
          {selected && (
            <button
              type="button"
              className="rits-edge-delete-btn"
              onClick={(e) => {
                e.stopPropagation();
                data?.onRemoveLink(link.id);
              }}
              aria-label={`Eliminar ${labelText}`}
              data-testid={`btn-edge-delete-${link.id}`}
            >
              ×
            </button>
          )}
        </div>
      </EdgeLabelRenderer>
    </>
  );
};
