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
  /** Pont rígid (Z o d'alimentació) dibuixat com a peça recta per sobre dels frontals. */
  rigid?: boolean;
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
      return link.catalogModelId === 'did-pont-pwr' ? "Pont d'alimentació" : '+24 Vcc';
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

  if (data?.rigid) {
    return (
      <RigidBridgeEdge
        id={id}
        link={link}
        sourceX={sourceX}
        sourceY={sourceY}
        targetX={targetX}
        targetY={targetY}
        hasError={Boolean(data.hasError)}
        errorMessage={data.errorMessage}
        selected={Boolean(selected)}
        labelText={labelText}
        onRemoveLink={data.onRemoveLink}
      />
    );
  }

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

const RigidBridgeEdge: React.FC<{
  id: string;
  link: PlacedLink;
  sourceX: number;
  sourceY: number;
  targetX: number;
  targetY: number;
  hasError: boolean;
  errorMessage?: string;
  selected: boolean;
  labelText: string;
  onRemoveLink: (linkId: string) => void;
}> = ({ id, link, sourceX, sourceY, targetX, targetY, hasError, errorMessage, selected, labelText, onRemoveLink }) => {
  const path = `M ${sourceX} ${sourceY} L ${targetX} ${targetY}`;
  const isZ = link.linkType === 'bridge_z';
  const midX = (sourceX + targetX) / 2;
  const midY = (sourceY + targetY) / 2;
  const outline = hasError ? '#b91c1c' : selected ? '#0369a1' : '#374151';
  return (
    <>
      <path d={path} fill="none" stroke="transparent" strokeWidth={16} className="react-flow__edge-interaction" />
      {isZ ? (
        <g className="rits-rigid-bridge" data-testid={`rigid-bridge-${link.id}`}>
          <path d={path} stroke={outline} strokeWidth={11} strokeLinecap="round" fill="none" />
          <path
            d={path}
            stroke={hasError ? '#fecaca' : '#d1d5db'}
            strokeWidth={8}
            strokeLinecap="round"
            fill="none"
            strokeDasharray={hasError ? '5 3' : undefined}
          />
          <path d={path} stroke="#f9fafb" strokeWidth={2} strokeLinecap="round" fill="none" opacity={0.8} />
          {[
            [sourceX, sourceY],
            [targetX, targetY],
          ].map(([x, y]) => (
            <g key={`${x}-${y}`}>
              <circle cx={x} cy={y} r={7.5} fill="#9ca3af" stroke={outline} strokeWidth={1.2} />
              <circle cx={x} cy={y} r={3.5} fill="#e5e7eb" stroke="#6b7280" strokeWidth={0.8} />
            </g>
          ))}
        </g>
      ) : (
        <g className="rits-rigid-bridge" data-testid={`rigid-bridge-${link.id}`}>
          <path d={path} stroke={hasError ? '#dc2626' : '#111827'} strokeWidth={4} strokeLinecap="round" fill="none" />
          <path d={path} stroke={hasError ? '#fca5a5' : '#dc2626'} strokeWidth={1.2} fill="none" />
          {[
            [sourceX, sourceY],
            [targetX, targetY],
          ].map(([x, y]) => (
            <rect key={`${x}-${y}`} x={x - 5} y={y - 6} width={10} height={12} rx={1.5} fill="#1f2937" stroke="#f59e0b" strokeWidth={1} />
          ))}
        </g>
      )}
      <BaseEdge id={id} path={path} style={{ stroke: 'transparent', strokeWidth: 1 }} />
      {(selected || hasError) && (
        <EdgeLabelRenderer>
          <div
            style={{
              position: 'absolute',
              transform: `translate(-50%, -50%) translate(${midX}px,${midY - 16}px)`,
              pointerEvents: 'all',
            }}
            className={[
              'rits-edge-label',
              `rits-edge-label-${link.linkType}`,
              hasError ? 'rits-edge-label-error' : '',
              selected ? 'rits-edge-label-selected' : '',
            ]
              .filter(Boolean)
              .join(' ')}
            title={errorMessage || labelText}
            data-testid={`edge-label-${link.id}`}
          >
            <span>{labelText}</span>
            {selected && (
              <button
                type="button"
                className="rits-edge-delete-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  onRemoveLink(link.id);
                }}
                aria-label={`Eliminar ${labelText}`}
                data-testid={`btn-edge-delete-${link.id}`}
              >
                ×
              </button>
            )}
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
};
