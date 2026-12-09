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
  /** Aspecte del pont rígid segons el sistema (per defecte, Televés T12). */
  bridgeStyle?: 'televes' | 'fagor_nex' | 'alcad_zg' | 'ikusi_szb';
  /**
   * Vista física: centre exacte del connector (coordenades relatives al node). Si hi és,
   * l'extrem de l'enllaç se situa al centre del connector dibuixat i no a la vora del
   * punt de connexió de React Flow.
   */
  sourceAnchor?: { x: number; y: number; side?: 'left' | 'right' | 'top' | 'bottom'; mount?: 'front' | 'edge'; iec?: boolean };
  targetAnchor?: { x: number; y: number; side?: 'left' | 'right' | 'top' | 'bottom'; mount?: 'front' | 'edge'; iec?: boolean };
  /** Vista física: els cables coaxials es dibuixen com a cable RG-6 real. */
  physical?: boolean;
  /** Cable d'antena que baixa per la canalització d'enllaç superior i el passamurs. */
  conduit?: { x: number; yTop: number; yBottom: number };
  /** L'extrem entra directament al tub corrugat de sortida (sense connector F). */
  bareSource?: boolean;
  bareTarget?: boolean;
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
        bridgeStyle={data.bridgeStyle ?? 'televes'}
        side1={data.sourceAnchor?.side ?? 'top'}
        side2={data.targetAnchor?.side ?? 'top'}
      />
    );
  }

  if (data?.physical && link.linkType === 'coax_rg6') {
    return (
      <CoaxCableEdge
        id={id}
        link={link}
        x1={sourceX}
        y1={sourceY}
        x2={targetX}
        y2={targetY}
        side1={data.sourceAnchor?.side ?? sidefromPosition(sourcePosition)}
        side2={data.targetAnchor?.side ?? sidefromPosition(targetPosition)}
        edge1={data.sourceAnchor?.mount === 'edge'}
        edge2={data.targetAnchor?.mount === 'edge'}
        iec1={Boolean(data.sourceAnchor?.iec)}
        iec2={Boolean(data.targetAnchor?.iec)}
        conduit={data.conduit}
        bare1={Boolean(data.bareSource)}
        bare2={Boolean(data.bareTarget)}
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
  bridgeStyle: 'televes' | 'fagor_nex' | 'alcad_zg' | 'ikusi_szb';
  side1: Side;
  side2: Side;
}> = ({ id, link, sourceX, sourceY, targetX, targetY, hasError, errorMessage, selected, labelText, onRemoveLink, bridgeStyle, side1, side2 }) => {
  const path = `M ${sourceX} ${sourceY} L ${targetX} ${targetY}`;
  const isZ = link.linkType === 'bridge_z';
  const midX = (sourceX + targetX) / 2;
  const midY = (sourceY + targetY) / 2;
  return (
    <>
      <path d={path} fill="none" stroke="transparent" strokeWidth={16} className="react-flow__edge-interaction" />
      {isZ && bridgeStyle === 'ikusi_szb' ? (
        <IkusiPzbBridge
          id={id}
          linkId={link.id}
          x1={sourceX}
          y1={sourceY}
          x2={targetX}
          y2={targetY}
          side1={side1}
          side2={side2}
          hasError={hasError}
          selected={selected}
        />
      ) : !isZ && bridgeStyle === 'ikusi_szb' ? (
        <SzbBaseDcLink linkId={link.id} x1={sourceX} y1={sourceY} x2={targetX} y2={targetY} hasError={hasError} selected={selected} />
      ) : isZ && bridgeStyle !== 'televes' ? (
        <FagorPmdBridge
          id={id}
          linkId={link.id}
          iec={bridgeStyle === 'alcad_zg'}
          bulgeDown={link.sourcePortId.startsWith('rf_out')}
          x1={sourceX}
          y1={sourceY}
          x2={targetX}
          y2={targetY}
          hasError={hasError}
          selected={selected}
        />
      ) : isZ ? (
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
          red={bridgeStyle === 'fagor_nex'}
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
 * Pont de mescla/desmescla Fagor PMD FFN (sistema NEXUM): tub coaxial rígid de 40 mm
 * corbat en arc, amb una femella F a cada extrem roscada als connectors frontals.
 */
const FagorPmdBridge: React.FC<{
  id: string;
  linkId: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  hasError: boolean;
  selected: boolean;
  /** Bus de sortida (part inferior del mòdul): l'arc sobresurt cap avall. */
  bulgeDown?: boolean;
  /** Pont Alcad 905-ZG: clavilles IEC rodones en lloc de femelles F hexagonals. */
  iec?: boolean;
}> = ({ id, linkId, x1, y1, x2, y2, hasError, selected, bulgeDown = false, iec = false }) => {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  // L'arc sobresurt cap enfora del mòdul: amunt al bus d'entrada i avall al de sortida
  // (com a la foto del fabricant).
  let nx = -dy / len;
  let ny = dx / len;
  if (bulgeDown ? ny < 0 : ny > 0) {
    nx = -nx;
    ny = -ny;
  }
  const bulge = Math.min(14, len * 0.22);
  const cx = (x1 + x2) / 2 + nx * bulge;
  const cy = (y1 + y2) / 2 + ny * bulge;
  const d = `M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}`;
  const capId = `pmdcap-${id.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const edge = hasError ? '#b91c1c' : selected ? '#0284c7' : '#3f3f46';
  return (
    <g className="rits-rigid-bridge rits-z-bridge rits-fagor-pmd" data-testid={`rigid-bridge-${linkId}`}>
      <defs>
        <radialGradient id={capId} cx="40%" cy="35%" r="70%">
          <stop offset="0%" stopColor="#fafafa" />
          <stop offset="60%" stopColor="#a1a1aa" />
          <stop offset="100%" stopColor="#3f3f46" />
        </radialGradient>
      </defs>
      <path d={d} fill="none" stroke="rgba(0,0,0,0.3)" strokeWidth={7} strokeLinecap="round" transform="translate(1.5 2.5)" />
      <path d={d} fill="none" stroke={edge} strokeWidth={selected ? 7.4 : 6.6} strokeLinecap="round" strokeDasharray={hasError ? '4 2' : undefined} />
      <path d={d} fill="none" stroke={hasError ? '#fca5a5' : '#a1a1aa'} strokeWidth={4.8} strokeLinecap="round" />
      <path d={d} fill="none" stroke="#f4f4f5" strokeWidth={1.6} strokeLinecap="round" transform="translate(-0.6 -1)" />
      {[
        [x1, y1],
        [x2, y2],
      ].map(([x, y]) => {
        const hex = Array.from({ length: 6 }, (_, i) => {
          const t = (Math.PI / 3) * i;
          return `${x + 7.6 * Math.cos(t)},${y + 7.6 * Math.sin(t)}`;
        }).join(' ');
        return (
          <g key={`${x}-${y}`}>
            {iec ? (
              <circle cx={x} cy={y} r={8.4} fill={`url(#${capId})`} stroke={edge} strokeWidth={selected ? 1.4 : 0.8} />
            ) : (
              <polygon points={hex} fill={`url(#${capId})`} stroke={edge} strokeWidth={selected ? 1.4 : 0.8} />
            )}
            <circle cx={x} cy={y} r={3.6} fill="#a1a1aa" stroke="#52525b" strokeWidth={0.6} />
          </g>
        );
      })}
    </g>
  );
};

/**
 * Pont Z Ikusi PZB-453 (sistema SZB): tub coaxial rígid en forma de U invertida. Els
 * connectors F mascle rectes s'enrosquen en l'eix dels connectors de cantell (entrades a la
 * tapa superior, sortides a la inferior) i el tub fa la volta per fora del mòdul.
 */
const IkusiPzbBridge: React.FC<{
  id: string;
  linkId: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  side1: Side;
  side2: Side;
  hasError: boolean;
  selected: boolean;
}> = ({ id, linkId, x1, y1, x2, y2, side1, side2, hasError, selected }) => {
  const [v1x, v1y] = SIDE_VECTOR[side1];
  const [v2x, v2y] = SIDE_VECTOR[side2];
  const lead = 20;
  const loop = Math.max(10, Math.min(22, Math.hypot(x2 - x1, y2 - y1) * 0.35));
  const a = { x: x1 + v1x * lead, y: y1 + v1y * lead };
  const b = { x: x2 + v2x * lead, y: y2 + v2y * lead };
  const d =
    `M ${x1 + v1x * 12} ${y1 + v1y * 12} L ${a.x} ${a.y} ` +
    `C ${a.x + v1x * loop} ${a.y + v1y * loop} ${b.x + v2x * loop} ${b.y + v2y * loop} ${b.x} ${b.y} ` +
    `L ${x2 + v2x * 12} ${y2 + v2y * 12}`;
  const safeId = id.replace(/[^a-zA-Z0-9_-]/g, '');
  const edge = hasError ? '#b91c1c' : selected ? '#0284c7' : '#52525b';
  return (
    <g className="rits-rigid-bridge rits-z-bridge rits-ikusi-pzb" data-testid={`rigid-bridge-${linkId}`}>
      <defs>
        <linearGradient id={`pzb-${safeId}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#f4f4f5" />
          <stop offset="45%" stopColor="#c4c4c8" />
          <stop offset="100%" stopColor="#8a8a92" />
        </linearGradient>
      </defs>
      <path d={d} fill="none" stroke="rgba(0,0,0,0.25)" strokeWidth={5.6} strokeLinecap="round" transform="translate(1.2 1.8)" />
      <path d={d} fill="none" stroke={edge} strokeWidth={selected ? 5.6 : 4.8} strokeLinecap="round" strokeDasharray={hasError ? '4 2' : undefined} />
      <path d={d} fill="none" stroke={hasError ? '#fca5a5' : '#c4c4c8'} strokeWidth={3.2} strokeLinecap="round" />
      <path d={d} fill="none" stroke="#fafafa" strokeWidth={1} strokeLinecap="round" transform="translate(-0.5 -0.5)" />
      {[
        { x: x1, y: y1, side: side1 },
        { x: x2, y: y2, side: side2 },
      ].map(({ x, y, side }) => {
        const [vx, vy] = SIDE_VECTOR[side];
        const angle = (Math.atan2(vy, vx) * 180) / Math.PI;
        return (
          <g key={`${x}-${y}`} transform={`translate(${x} ${y}) rotate(${angle})`}>
            {/* femella hexagonal (de perfil) i cos del connector F mascle recte */}
            <rect x={-1.5} y={-6.4} width={10.5} height={12.8} rx={0.8} fill={`url(#pzb-${safeId})`} stroke={edge} strokeWidth={0.7} />
            <line x1={-1.5} y1={-2.2} x2={9} y2={-2.2} stroke="#71717a" strokeWidth={0.5} />
            <line x1={-1.5} y1={2.2} x2={9} y2={2.2} stroke="#71717a" strokeWidth={0.5} />
            <rect x={9} y={-3.6} width={4} height={7.2} rx={0.8} fill={`url(#pzb-${safeId})`} stroke={edge} strokeWidth={0.6} />
          </g>
        );
      })}
    </g>
  );
};

/**
 * Alimentació dels mòduls SZB: els +24 V arriben per la base del suport, sense cap cable
 * visible al frontal. Es marca només amb una línia discontínua tènue entre els LED.
 */
const SzbBaseDcLink: React.FC<{
  linkId: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  hasError: boolean;
  selected: boolean;
}> = ({ linkId, x1, y1, x2, y2, hasError, selected }) => (
  <g className="rits-rigid-bridge rits-szb-dc" data-testid={`rigid-bridge-${linkId}`}>
    <path
      d={`M ${x1} ${y1} L ${x2} ${y2}`}
      fill="none"
      stroke={hasError ? '#dc2626' : selected ? '#0284c7' : '#fbbf24'}
      strokeWidth={selected ? 2 : 1.2}
      strokeDasharray="3 3"
      opacity={hasError || selected ? 0.95 : 0.55}
    />
  </g>
);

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
  /** Arnès vermell del sistema Fagor NEXUM. */
  red?: boolean;
}> = ({ linkId, x1, y1, x2, y2, hasError, selected, red = false }) => {
  const wire = hasError ? '#dc2626' : red ? '#e11d2a' : '#0a0a0a';
  const plug = red ? '#d81e2a' : '#111111';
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
          <rect x={x - 5.5} y={y - 9} width={11} height={18} rx={1.6} fill={plug} stroke={selected ? '#38bdf8' : red ? '#7f1d1d' : '#3f3f46'} strokeWidth={0.9} />
          <rect x={x - 3.5} y={y - 6.5} width={7} height={2.2} fill="#27272a" />
          <rect x={x - 3.5} y={y + 4.3} width={7} height={2.2} fill="#27272a" />
        </g>
      ))}
    </g>
  );
};

type Side = 'left' | 'right' | 'top' | 'bottom';

function sidefromPosition(position: string | undefined): Side {
  switch (position) {
    case 'left':
      return 'left';
    case 'right':
      return 'right';
    case 'top':
      return 'top';
    default:
      return 'bottom';
  }
}

const SIDE_VECTOR: Record<Side, [number, number]> = {
  left: [-1, 0],
  right: [1, 0],
  top: [0, -1],
  bottom: [0, 1],
};

/**
 * Cable coaxial RG-6 vist de cara: coberta blanca amb volum, corba natural (el cable
 * surt del connector i penja una mica) i connectors F mascle de compressió roscats als
 * dos extrems, centrats sobre els connectors dels equips.
 */
const CoaxCableEdge: React.FC<{
  id: string;
  link: PlacedLink;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  side1: Side;
  side2: Side;
  conduit?: { x: number; yTop: number; yBottom: number };
  bare1?: boolean;
  bare2?: boolean;
  /** L'extrem va a un connector de cantell: connector F recte, coaxial amb el de l'equip. */
  edge1?: boolean;
  edge2?: boolean;
  /** L'extrem va a una presa IEC: el cable porta una clavilla IEC (rodona) en lloc d'una F. */
  iec1?: boolean;
  iec2?: boolean;
  hasError: boolean;
  errorMessage?: string;
  selected: boolean;
  labelText: string;
  onRemoveLink: (linkId: string) => void;
}> = ({
  id,
  link,
  x1,
  y1,
  x2,
  y2,
  side1,
  side2,
  conduit,
  bare1 = false,
  bare2 = false,
  edge1 = false,
  edge2 = false,
  iec1 = false,
  iec2 = false,
  hasError,
  errorMessage,
  selected,
  labelText,
  onRemoveLink,
}) => {
  const dist = Math.hypot(x2 - x1, y2 - y1);
  const reach = Math.max(30, Math.min(140, dist * 0.4));
  // Direcció de sortida de cada connector acodat: barreja la normal del port, la direcció
  // cap a l'altre extrem i una mica de gravetat. El connector (virolla de la malla) i el
  // primer tram del cable comparteixen exactament aquesta direcció.
  const exitDir = (side: Side, fromX: number, fromY: number, toX: number, toY: number) => {
    const [sx, sy] = SIDE_VECTOR[side];
    const d = Math.hypot(toX - fromX, toY - fromY) || 1;
    const vx = sx + ((toX - fromX) / d) * 0.8;
    const vy = sy + ((toY - fromY) / d) * 0.8 + 0.3;
    const n = Math.hypot(vx, vy) || 1;
    return [vx / n, vy / n] as const;
  };
  // Si passa per la canalització, cada extrem s'orienta cap a la boca del tub corresponent.
  const goingDown = y1 <= y2;
  const via1 = conduit ? { x: conduit.x, y: goingDown ? conduit.yTop : conduit.yBottom } : null;
  const via2 = conduit ? { x: conduit.x, y: goingDown ? conduit.yBottom : conduit.yTop } : null;
  const toward1 = via1 ?? { x: x2, y: y2 };
  const toward2 = via2 ?? { x: x1, y: y1 };
  // Un extrem «nu» entra verticalment dins el tub corrugat de sortida
  // Connector de cantell (vist de perfil): el connector F del cable hi entra recte, en
  // l'eix del connector de l'equip, i el cable en surt en la mateixa direcció.
  const [v1x, v1y] = bare1 ? [0, -1] : edge1 ? SIDE_VECTOR[side1] : exitDir(side1, x1, y1, toward1.x, toward1.y);
  const [v2x, v2y] = bare2 ? [0, -1] : edge2 ? SIDE_VECTOR[side2] : exitDir(side2, x2, y2, toward2.x, toward2.y);
  // Connector F acodat: el cos i la virolla de compressió ocupen ~21 px des del centre.
  // Connector F recte sobre un connector de cantell: ~22 px des de la punta del de l'equip.
  const lead1 = bare1 ? 14 : edge1 ? 22 : 21;
  const lead2 = bare2 ? 14 : edge2 ? 22 : 21;
  const a = { x: x1 + v1x * lead1, y: y1 + v1y * lead1 };
  const b = { x: x2 + v2x * lead2, y: y2 + v2y * lead2 };
  // Punts de control alineats amb la sortida: el cable continua recte des de la virolla
  const c1 = { x: a.x + v1x * reach, y: a.y + v1y * reach };
  const c2 = { x: b.x + v2x * reach, y: b.y + v2y * reach };
  // Els extrems nus s'enfonsen una mica dins la boca del tub
  const end1 = bare1 ? { x: x1, y: y1 + 10 } : { x: x1, y: y1 };
  const end2 = bare2 ? { x: x2, y: y2 + 10 } : { x: x2, y: y2 };
  let path: string;
  let midX: number;
  let midY: number;
  if (via1 && via2) {
    // Tram vertical dins el tub corrugat i el passamurs
    const dirY = goingDown ? 1 : -1;
    const r1 = Math.max(24, Math.min(110, Math.hypot(via1.x - a.x, via1.y - a.y) * 0.45));
    const r2 = Math.max(24, Math.min(110, Math.hypot(via2.x - b.x, via2.y - b.y) * 0.45));
    path =
      `M ${end1.x} ${end1.y} L ${a.x} ${a.y} ` +
      `C ${a.x + v1x * r1} ${a.y + v1y * r1} ${via1.x} ${via1.y - dirY * r1} ${via1.x} ${via1.y} ` +
      `L ${via2.x} ${via2.y} ` +
      `C ${via2.x} ${via2.y + dirY * r2} ${b.x + v2x * r2} ${b.y + v2y * r2} ${b.x} ${b.y} L ${end2.x} ${end2.y}`;
    midX = via2.x;
    midY = (via1.y + via2.y) / 2;
  } else {
    path = `M ${end1.x} ${end1.y} L ${a.x} ${a.y} C ${c1.x} ${c1.y} ${c2.x} ${c2.y} ${b.x} ${b.y} L ${end2.x} ${end2.y}`;
    // Punt mitjà aproximat de la corba (t = 0,5) per a l'etiqueta
    midX = 0.125 * a.x + 0.375 * c1.x + 0.375 * c2.x + 0.125 * b.x;
    midY = 0.125 * a.y + 0.375 * c1.y + 0.375 * c2.y + 0.125 * b.y;
  }
  const jacketEdge = hasError ? '#b91c1c' : selected ? '#0284c7' : '#9ca3af';
  const jacket = hasError ? '#fee2e2' : '#f8fafc';
  const safeId = id.replace(/[^a-zA-Z0-9_-]/g, '');
  return (
    <>
      <path d={path} fill="none" stroke="transparent" strokeWidth={18} className="react-flow__edge-interaction" />
      <g className="rits-coax-cable" data-testid={`coax-cable-${link.id}`}>
        <defs>
          <linearGradient id={`fbody-${safeId}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#f4f4f5" />
            <stop offset="45%" stopColor="#c4c4c8" />
            <stop offset="100%" stopColor="#8a8a92" />
          </linearGradient>
          <radialGradient id={`fnut-${safeId}`} cx="38%" cy="32%" r="75%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="55%" stopColor="#d4d4d8" />
            <stop offset="100%" stopColor="#71717a" />
          </radialGradient>
        </defs>
        {/* ombra, contorn, coberta i reflex */}
        <path d={path} fill="none" stroke="rgba(15,23,42,0.22)" strokeWidth={8.5} strokeLinecap="round" transform="translate(1.5 2.5)" />
        <path d={path} fill="none" stroke={jacketEdge} strokeWidth={selected ? 8.4 : 7.6} strokeLinecap="round" />
        <path
          d={path}
          fill="none"
          stroke={jacket}
          strokeWidth={5.8}
          strokeLinecap="round"
          strokeDasharray={hasError ? '7 4' : undefined}
        />
        <path d={path} fill="none" stroke="#ffffff" strokeWidth={1.6} strokeLinecap="round" opacity={0.9} transform="translate(-0.9 -0.9)" />
        {[
          { x: x1, y: y1, vx: v1x, vy: v1y, bare: bare1, edge: edge1, iec: iec1 },
          { x: x2, y: y2, vx: v2x, vy: v2y, bare: bare2, edge: edge2, iec: iec2 },
        ].filter((end) => !end.bare).map(({ x, y, vx, vy, edge, iec }) => {
          const angle = (Math.atan2(vy, vx) * 180) / Math.PI;
          if (edge) {
            // Connector F mascle recte vist de perfil: la femella hexagonal cobreix la rosca
            // del connector de l'equip i el cos i la virolla de compressió continuen l'eix.
            return (
              <g key={`${x}-${y}`} transform={`translate(${x} ${y}) rotate(${angle})`} data-testid="coax-f-edge">
                <rect x={-8.5} y={-6.8} width={11.5} height={13.6} rx={0.8} fill={`url(#fbody-${safeId})`} stroke="#3f3f46" strokeWidth={0.7} />
                <line x1={-8.5} y1={-2.3} x2={3} y2={-2.3} stroke="#71717a" strokeWidth={0.5} />
                <line x1={-8.5} y1={2.3} x2={3} y2={2.3} stroke="#71717a" strokeWidth={0.5} />
                <rect x={3} y={-4.6} width={8} height={9.2} rx={1} fill={`url(#fbody-${safeId})`} stroke="#52525b" strokeWidth={0.7} />
                <rect x={11} y={-4.2} width={11} height={8.4} rx={1} fill={`url(#fbody-${safeId})`} stroke="#52525b" strokeWidth={0.7} />
                {[13.4, 16.3, 19.2].map((rx) => (
                  <line key={rx} x1={rx} y1={-4.2} x2={rx} y2={4.2} stroke="#71717a" strokeWidth={0.8} />
                ))}
                <line x1={11} y1={-4.2} x2={11} y2={4.2} stroke="#3f3f46" strokeWidth={0.9} />
              </g>
            );
          }
          const hex = Array.from({ length: 6 }, (_, i) => {
            const t = (Math.PI / 3) * i;
            return `${x + 8.6 * Math.cos(t)},${y + 8.6 * Math.sin(t)}`;
          }).join(' ');
          return (
            <g key={`${x}-${y}`}>
              {/* connector F acodat: colze metàl·lic i virolla de compressió sobre la malla,
                  amb les estries perpendiculars a la trajectòria del cable */}
              <g transform={`translate(${x} ${y}) rotate(${angle})`}>
                <rect x={3} y={-5.6} width={9.5} height={11.2} rx={2.4} fill={`url(#fbody-${safeId})`} stroke="#52525b" strokeWidth={0.7} />
                <rect x={11.5} y={-4.5} width={10} height={9} rx={1} fill={`url(#fbody-${safeId})`} stroke="#52525b" strokeWidth={0.7} />
                {[13.6, 16.5, 19.4].map((rx) => (
                  <line key={rx} x1={rx} y1={-4.5} x2={rx} y2={4.5} stroke="#71717a" strokeWidth={0.8} />
                ))}
                <line x1={11.5} y1={-4.5} x2={11.5} y2={4.5} stroke="#3f3f46" strokeWidth={0.9} />
              </g>
              {/* femella F hexagonal roscada al connector de l'equip (o clavilla IEC rodona) */}
              {iec ? (
                <circle cx={x} cy={y} r={8.8} fill={`url(#fnut-${safeId})`} stroke="#3f3f46" strokeWidth={0.8} data-testid="coax-iec-plug" />
              ) : (
                <polygon points={hex} fill={`url(#fnut-${safeId})`} stroke="#3f3f46" strokeWidth={0.8} />
              )}
              <circle cx={x} cy={y} r={3.4} fill="#a1a1aa" stroke="#52525b" strokeWidth={0.6} />
              <circle cx={x} cy={y} r={0.9} fill="#b45309" />
            </g>
          );
        })}
      </g>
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
