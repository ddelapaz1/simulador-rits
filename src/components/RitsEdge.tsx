import React from 'react';
import {
  BaseEdge,
  EdgeLabelRenderer,
  getSmoothStepPath,
  useInternalNode,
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
  /**
   * Vista física: centre exacte del connector (coordenades relatives al node). Si hi és,
   * l'extrem de l'enllaç se situa al centre del connector dibuixat i no a la vora del
   * punt de connexió de React Flow.
   */
  sourceAnchor?: { x: number; y: number };
  targetAnchor?: { x: number; y: number };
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
  source,
  target,
  sourceX: rawSourceX,
  sourceY: rawSourceY,
  targetX: rawTargetX,
  targetY: rawTargetY,
  sourcePosition,
  targetPosition,
  data,
  selected,
}) => {
  const sourceNode = useInternalNode(source);
  const targetNode = useInternalNode(target);
  let sourceX = rawSourceX;
  let sourceY = rawSourceY;
  let targetX = rawTargetX;
  let targetY = rawTargetY;
  if (data?.sourceAnchor && sourceNode) {
    sourceX = sourceNode.internals.positionAbsolute.x + data.sourceAnchor.x;
    sourceY = sourceNode.internals.positionAbsolute.y + data.sourceAnchor.y;
  }
  if (data?.targetAnchor && targetNode) {
    targetX = targetNode.internals.positionAbsolute.x + data.targetAnchor.x;
    targetY = targetNode.internals.positionAbsolute.y + data.targetAnchor.y;
  }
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
  return (
    <>
      <path d={path} fill="none" stroke="transparent" strokeWidth={16} className="react-flow__edge-interaction" />
      {isZ ? (
        <TelevesZBridge
          id={id}
          linkId={link.id}
          x1={sourceX}
          y1={sourceY}
          x2={targetX}
          y2={targetY}
          hasError={hasError}
          selected={selected}
        />
      ) : (
        <PowerHarness
          linkId={link.id}
          x1={sourceX}
          y1={sourceY}
          x2={targetX}
          y2={targetY}
          hasError={hasError}
          selected={selected}
        />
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

/**
 * Pont Z rígid de Televés (mida fixa): dos caps cilíndrics que s'enrosquen als
 * connectors F i una barra plana que els uneix. Els centres dels caps coincideixen
 * exactament amb els centres dels connectors dels mòduls contigus.
 */
const TelevesZBridge: React.FC<{
  id: string;
  linkId: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  hasError: boolean;
  selected: boolean;
}> = ({ id, linkId, x1, y1, x2, y2, hasError, selected }) => {
  const length = Math.hypot(x2 - x1, y2 - y1);
  const angle = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
  const gradId = `zbar-${id.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const capId = `zcap-${id.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const edge = hasError ? '#b91c1c' : selected ? '#0284c7' : '#3f3f46';
  const capR = 9.2;
  const barH = 12.5;
  return (
    <g
      className="rits-rigid-bridge rits-z-bridge"
      data-testid={`rigid-bridge-${linkId}`}
      transform={`translate(${x1} ${y1}) rotate(${angle})`}
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={hasError ? '#fecaca' : '#f4f4f5'} />
          <stop offset="45%" stopColor={hasError ? '#f87171' : '#a1a1aa'} />
          <stop offset="100%" stopColor={hasError ? '#991b1b' : '#52525b'} />
        </linearGradient>
        <radialGradient id={capId} cx="40%" cy="35%" r="70%">
          <stop offset="0%" stopColor={hasError ? '#fee2e2' : '#fafafa'} />
          <stop offset="60%" stopColor={hasError ? '#f87171' : '#a1a1aa'} />
          <stop offset="100%" stopColor={hasError ? '#7f1d1d' : '#3f3f46'} />
        </radialGradient>
      </defs>
      {/* ombra */}
      <rect x={0} y={-barH / 2 + 2} width={length} height={barH} rx={barH / 2} fill="rgba(0,0,0,0.35)" />
      {/* barra */}
      <rect
        x={0}
        y={-barH / 2}
        width={length}
        height={barH}
        rx={barH / 2}
        fill={`url(#${gradId})`}
        stroke={edge}
        strokeWidth={selected ? 1.6 : 0.9}
        strokeDasharray={hasError ? '4 2' : undefined}
      />
      <line x1={capR} y1={-barH / 2 + 2.2} x2={length - capR} y2={-barH / 2 + 2.2} stroke="rgba(255,255,255,0.75)" strokeWidth={1.1} />
      {/* caps roscats sobre els connectors F */}
      {[0, length].map((cx) => (
        <g key={cx}>
          <circle cx={cx} cy={0} r={capR} fill={`url(#${capId})`} stroke={edge} strokeWidth={selected ? 1.6 : 1} />
          <circle cx={cx} cy={0} r={capR - 3.2} fill="none" stroke="rgba(255,255,255,0.55)" strokeWidth={0.8} />
        </g>
      ))}
    </g>
  );
};

/**
 * Pont d'alimentació (arnès pla negre) que passa de mòdul a mòdul: endolls negres
 * sobre els connectors PWR i un feix de fils entre ells.
 */
const PowerHarness: React.FC<{
  linkId: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  hasError: boolean;
  selected: boolean;
}> = ({ linkId, x1, y1, x2, y2, hasError, selected }) => {
  const wire = hasError ? '#dc2626' : '#0a0a0a';
  const highlight = selected ? '#38bdf8' : hasError ? '#fca5a5' : '#52525b';
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const sag = Math.min(10, len * 0.12);
  const wires = [-1.6, 0, 1.6].map((o) => {
    const ax = x1 + nx * o;
    const ay = y1 + ny * o;
    const bx = x2 + nx * o;
    const by = y2 + ny * o;
    const cx = (ax + bx) / 2;
    const cy = (ay + by) / 2 + sag;
    return `M ${ax} ${ay} Q ${cx} ${cy} ${bx} ${by}`;
  });
  return (
    <g className="rits-rigid-bridge rits-power-harness" data-testid={`rigid-bridge-${linkId}`}>
      {wires.map((d, i) => (
        <path key={i} d={d} stroke={wire} strokeWidth={1.7} fill="none" strokeLinecap="round" />
      ))}
      <path d={wires[1]} stroke={highlight} strokeWidth={0.5} fill="none" opacity={0.8} />
      {[
        [x1, y1],
        [x2, y2],
      ].map(([x, y]) => (
        <g key={`${x}-${y}`}>
          <rect x={x - 5.5} y={y - 9} width={11} height={18} rx={1.6} fill="#111111" stroke={selected ? '#38bdf8' : '#3f3f46'} strokeWidth={0.9} />
          <rect x={x - 3.5} y={y - 6.5} width={7} height={2.2} fill="#27272a" />
          <rect x={x - 3.5} y={y + 4.3} width={7} height={2.2} fill="#27272a" />
        </g>
      ))}
    </g>
  );
};
