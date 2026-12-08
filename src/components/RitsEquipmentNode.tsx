import React from 'react';
import { Handle, Position, type Node, type NodeProps } from '@xyflow/react';
import type {
  CatalogEquipmentModel,
  EquipmentDiagnostic,
  PlacedNode,
  PortSpec,
  WiringDiagnostic,
} from '../contracts';
import { NormalizedSymbolSvg } from './NormalizedSymbolSvg';
import { PhysicalFaceplate } from './physical/PhysicalFaceplate';
import { getPhysicalLayout, SIDE_ANGLE, type AnchorSide } from './physical/physicalLayout';

export type CanvasViewMode = 'physical' | 'schematic';

export interface RitsNodeData extends Record<string, unknown> {
  placedNode: PlacedNode;
  model: CatalogEquipmentModel;
  equipmentDiagnostics: EquipmentDiagnostic[];
  wiringDiagnostics: WiringDiagnostic[];
  portCompatibility: Record<string, { compatible: boolean; reason?: string }>;
  pendingSourcePortKey: string | null;
  viewMode?: CanvasViewMode;
  powered?: boolean;
  /** Càrregues de 75 Ω roscades directament als connectors F d'aquest equip. */
  screwedLoads?: { portId: string; loadNodeId: string; linkId: string; screwing?: boolean }[];
  onSelectScrewedLoad?: (loadNodeId: string) => void;
}

export type RitsFlowNode = Node<RitsNodeData, 'ritsEquipment'>;

interface PortPlacement {
  position: Position;
  offsetPct: number;
  shortTag: string;
}

function getShortPortTag(port: PortSpec, hasSecondIn = false): string {
  switch (port.id) {
    case 'rf_in_a':
      return 'IN A';
    case 'rf_in_b':
      return 'IN B';
    case 'rf_out_a':
      return 'OUT A';
    case 'rf_out_b':
      return 'OUT B';
    case 'rf_in':
      return hasSecondIn ? 'IN 1' : 'IN';
    case 'rf_in_2':
      return 'IN 2';
    case 'rf_in_terr':
      return 'MATV';
    case 'rf_in_sat':
      return 'SAT';
    case 'rf_in_sat1':
      return 'SAT 1';
    case 'rf_in_sat2':
      return 'SAT 2';
    case 'rf_in_fm':
      return 'FM';
    case 'rf_in_vhf':
      return 'VHF';
    case 'rf_in_uhf':
      return 'UHF';
    case 'rf_in_uhf1':
    case 'rf_in_uhf2':
    case 'rf_in_uhf3':
    case 'rf_in_uhf4':
      return `UHF ${port.id.slice('rf_in_uhf'.length)}`;
    case 'rf_out':
      return 'OUT';
    case 'rf_out_1':
      return 'OUT 1';
    case 'rf_out_2':
      return 'OUT 2';
    case 'rf_term':
      return '75 Ω';
    case 'dc_in':
      return '24V';
    case 'dc_out':
      return '+24V';
    default:
      return port.labelCa.slice(0, 6).toUpperCase();
  }
}

function computePortPlacements(model: CatalogEquipmentModel): Record<string, PortPlacement> {
  const placements: Record<string, PortPlacement> = {};
  const hasSecondIn = model.ports.some((p) => p.id === 'rf_in_2');

  if (model.family === 'monocanal') {
    for (const port of model.ports) {
      if (port.id === 'rf_in_a') {
        placements[port.id] = { position: Position.Left, offsetPct: 30, shortTag: 'IN A' };
      } else if (port.id === 'rf_in_b') {
        placements[port.id] = { position: Position.Right, offsetPct: 30, shortTag: 'IN B' };
      } else if (port.id === 'rf_out_a') {
        placements[port.id] = { position: Position.Left, offsetPct: 72, shortTag: 'OUT A' };
      } else if (port.id === 'rf_out_b') {
        placements[port.id] = { position: Position.Right, offsetPct: 72, shortTag: 'OUT B' };
      } else if (port.role === 'dc_power') {
        placements[port.id] = { position: Position.Bottom, offsetPct: 50, shortTag: '24V' };
      }
    }
    return placements;
  }

  if (model.family === 'accessory_power' || model.subtype === 'power_supply') {
    model.ports.forEach((port, idx) => {
      placements[port.id] = {
        position: Position.Top,
        offsetPct: model.ports.length === 1 ? 50 : 25 + idx * 50,
        shortTag: getShortPortTag(port, hasSecondIn),
      };
    });
    return placements;
  }

  if (model.subtype === 'load_75ohm') {
    model.ports.forEach((port) => {
      placements[port.id] = {
        position: Position.Left,
        offsetPct: 50,
        shortTag: '75 Ω',
      };
    });
    return placements;
  }

  const leftPorts = model.ports.filter(
    (p) => p.role === 'rf' && (p.direction === 'in' || p.direction === 'mix_in'),
  );
  const rightPorts = model.ports.filter(
    (p) =>
      p.role === 'rf' &&
      (p.direction === 'out' || p.direction === 'loop_out' || p.direction === 'bidirectional'),
  );
  const dcPorts = model.ports.filter((p) => p.role === 'dc_power');

  leftPorts.forEach((p, idx) => {
    const step = 100 / (leftPorts.length + 1);
    placements[p.id] = {
      position: Position.Left,
      offsetPct: Math.round(step * (idx + 1)),
      shortTag: getShortPortTag(p, hasSecondIn),
    };
  });

  rightPorts.forEach((p, idx) => {
    const step = 100 / (rightPorts.length + 1);
    placements[p.id] = {
      position: Position.Right,
      offsetPct: Math.round(step * (idx + 1)),
      shortTag: getShortPortTag(p, hasSecondIn),
    };
  });

  dcPorts.forEach((p, idx) => {
    const step = 100 / (dcPorts.length + 1);
    placements[p.id] = {
      position: p.direction === 'out' ? Position.Top : Position.Bottom,
      offsetPct: Math.round(step * (idx + 1)),
      shortTag: getShortPortTag(p, hasSecondIn),
    };
  });

  return placements;
}

function getHandleStyle(placement: PortPlacement): React.CSSProperties {
  if (placement.position === Position.Left || placement.position === Position.Right) {
    return { top: `${placement.offsetPct}%` };
  }
  return { left: `${placement.offsetPct}%` };
}

const SERVICE_BAND_BADGE: Record<string, string> = {
  FM: 'FM',
  FM_DAB: 'FM/DAB',
  BIII_DAB: 'DAB',
  SAT_FI: 'FI SAT',
};

function getPortBadgeText(placedNode: PlacedNode, model: CatalogEquipmentModel): string | null {
  if (model.family === 'broadband' && model.rfSpecs.serviceBand === 'SAT_FI') {
    const gain = placedNode.settings.gainDb ?? model.rfSpecs.nominalGainDb;
    return gain !== undefined ? `FI SAT · ${gain.toFixed(0)} dB` : 'FI SAT';
  }
  if (model.family === 'broadband') {
    const gain = placedNode.settings.gainDb ?? model.rfSpecs.nominalGainDb;
    return gain !== undefined ? `UHF · ${gain.toFixed(1)} dB` : null;
  }
  if (model.family === 'programmable') {
    if (placedNode.settings.targetOutputDbuv !== undefined) {
      return `CAG · ${placedNode.settings.targetOutputDbuv.toFixed(1)} dBµV`;
    }
    const gain = placedNode.settings.gainDb ?? model.rfSpecs.nominalGainDb;
    return gain !== undefined ? `${gain.toFixed(1)} dB` : null;
  }
  if (model.rfSpecs.serviceBand) {
    const band = SERVICE_BAND_BADGE[model.rfSpecs.serviceBand] ?? null;
    if (model.family === 'antenna' && model.rfSpecs.gainDbi !== undefined) {
      return `${band} · ${String(model.rfSpecs.gainDbi).replace('.', ',')} dBi`;
    }
    return band;
  }
  if (model.family === 'monocanal') {
    const ch = placedNode.settings.channel !== undefined ? `C${placedNode.settings.channel}` : 'C--';
    const gain =
      placedNode.settings.gainDb !== undefined ? `${placedNode.settings.gainDb.toFixed(1)} dB` : '';
    return gain ? `${ch} · ${gain}` : ch;
  }
  if (model.subtype === 'attenuator_variable') {
    const att = placedNode.settings.attenuationDb ?? model.rfSpecs.variableAttenuationRangeDb?.[0] ?? 0;
    return `-${att.toFixed(1)} dB`;
  }
  if (model.subtype === 'attenuator_fixed' && model.rfSpecs.fixedAttenuationDb !== undefined) {
    return `-${model.rfSpecs.fixedAttenuationDb} dB`;
  }
  if (model.family === 'antenna' && model.rfSpecs.gainDbi !== undefined) {
    return `${model.rfSpecs.gainDbi} dBi`;
  }
  if (model.subtype === 'power_supply' && model.powerSpecs?.maxOutputCurrentMa !== undefined) {
    return `24V · ${model.powerSpecs.maxOutputCurrentMa} mA`;
  }
  return null;
}

const SIDE_TO_POSITION: Record<AnchorSide, Position> = {
  left: Position.Left,
  right: Position.Right,
  top: Position.Top,
  bottom: Position.Bottom,
};

function getCompatClass(
  portKey: string,
  pendingSourcePortKey: string | null,
  portCompatibility: Record<string, { compatible: boolean; reason?: string }>,
): string {
  if (pendingSourcePortKey === portKey) return 'rits-handle-active-source';
  const compat = portCompatibility[portKey];
  if (!compat) return '';
  return compat.compatible ? 'rits-handle-compatible' : 'rits-handle-incompatible';
}

function getPortTitle(
  port: PortSpec,
  compat: { compatible: boolean; reason?: string } | undefined,
): string {
  return [
    `${port.labelCa} (${port.role === 'dc_power' ? '+24 Vcc' : 'RF 75 Ω'})`,
    port.zBridgeFamily ? `Família Z: ${port.zBridgeFamily}` : null,
    compat && !compat.compatible && compat.reason ? `Incompatible: ${compat.reason}` : null,
  ]
    .filter(Boolean)
    .join(' · ');
}

const PhysicalEquipmentNode: React.FC<{ data: RitsNodeData; selected: boolean }> = ({
  data,
  selected,
}) => {
  const {
    placedNode,
    model,
    equipmentDiagnostics,
    wiringDiagnostics,
    portCompatibility,
    pendingSourcePortKey,
    powered = true,
    screwedLoads = [],
    onSelectScrewedLoad,
  } = data;
  const layout = getPhysicalLayout(model, placedNode.settings);
  const tagPlacements = computePortPlacements(model);
  const fullBadge = getPortBadgeText(placedNode, model);
  // Els mòduls muntats són estrets i contigus: només el canal (la resta, al tooltip).
  const badgeText =
    placedNode.mount && model.family === 'monocanal' && !model.rfSpecs.serviceBand
      ? placedNode.settings.channel !== undefined
        ? `C${placedNode.settings.channel}`
        : 'C--'
      : fullBadge;
  const diagnostics = [...equipmentDiagnostics, ...wiringDiagnostics];
  const hasError = diagnostics.some((d) => d.severity === 'error');
  const hasWarning = !hasError && diagnostics.length > 0;

  return (
    <div
      className={[
        'rits-node-physical',
        selected ? 'rits-node-selected' : '',
        hasError ? 'rits-node-error' : hasWarning ? 'rits-node-warning' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      style={{ width: layout.width, height: layout.height }}
      data-testid={`rits-node-${placedNode.id}`}
      aria-label={`${model.nameCa} (${placedNode.id})`}
      title={`${model.nameCa} · ${model.manufacturer} ${model.reference}${fullBadge ? ` · ${fullBadge}` : ''}`}
    >
      <div className="rits-physical-caption">
        <span className="rits-node-id">{placedNode.settings.label || placedNode.id}</span>
        {badgeText && <span className="rits-node-chip">{badgeText}</span>}
      </div>

      <PhysicalFaceplate model={model} settings={placedNode.settings} powered={powered} />

      {diagnostics.length > 0 && (
        <div
          className={`rits-physical-alert ${hasError ? 'status-error' : 'status-warning'}`}
          title={diagnostics.map((d) => d.messageCa).join(' | ')}
          aria-label={diagnostics[0]?.messageCa}
        >
          !
        </div>
      )}

      {screwedLoads.map((load) => {
        const anchor = layout.ports[load.portId];
        if (!anchor) return null;
        const onEdge = anchor.mount === 'edge';
        const [ox, oy] = SIDE_OUTWARD[anchor.side];
        return (
          <button
            key={load.loadNodeId}
            type="button"
            className={`rits-screwed-load nodrag nopan${onEdge ? ' rits-screwed-load-edge' : ''}${load.screwing ? ' is-screwing' : ''}`}
            style={
              {
                left: anchor.x,
                top: anchor.y,
                // Direcció cap enfora: l'animació de roscat la fa avançar per l'eix del connector.
                '--screw-dx': `${ox * 10}px`,
                '--screw-dy': `${oy * 10}px`,
              } as React.CSSProperties
            }
            title={`Càrrega de 75 Ω (${load.loadNodeId}) roscada al port ${load.portId}. Clica per seleccionar-la.`}
            aria-label={`Càrrega de 75 Ω ${load.loadNodeId} roscada al port ${load.portId}`}
            data-testid={`screwed-load-${load.loadNodeId}`}
            data-screwing={load.screwing ? 'true' : undefined}
            onClick={(e) => {
              e.stopPropagation();
              onSelectScrewedLoad?.(load.loadNodeId);
            }}
          >
            {onEdge ? (
              <ScrewedLoadSide angle={SIDE_ANGLE[anchor.side]} />
            ) : (
              <ScrewedLoadCap iec={model.ports.find((p) => p.id === load.portId)?.connector === 'IEC_female'} />
            )}
          </button>
        );
      })}

      {model.ports.map((port) => {
        const anchor = layout.ports[port.id];
        if (!anchor) return null;
        const portKey = `${placedNode.id}:${port.id}`;
        const compat = portCompatibility[portKey];
        const position = SIDE_TO_POSITION[anchor.side];
        const shortTag =
          tagPlacements[port.id]?.shortTag ??
          getShortPortTag(port, model.ports.some((p) => p.id === 'rf_in_2'));
        return (
          <Handle
            key={port.id}
            id={port.id}
            type="source"
            position={position}
            style={{
              left: anchor.x,
              top: anchor.y,
              right: 'auto',
              bottom: 'auto',
              transform: 'translate(-50%, -50%)',
            }}
            className={[
              'rits-handle',
              'rits-handle-physical',
              port.role === 'dc_power' ? 'rits-handle-dc' : 'rits-handle-rf',
              getCompatClass(portKey, pendingSourcePortKey, portCompatibility),
            ]
              .filter(Boolean)
              .join(' ')}
            title={getPortTitle(port, compat)}
            data-testid={`port-handle-${placedNode.id}-${port.id}`}
          >
            <span className={`port-tag port-tag-${position.toLowerCase()}`}>{shortTag}</span>
          </Handle>
        );
      })}
    </div>
  );
};

const SIDE_OUTWARD: Record<'left' | 'right' | 'top' | 'bottom', [number, number]> = {
  left: [-1, 0],
  right: [1, 0],
  top: [0, -1],
  bottom: [0, 1],
};

/**
 * Càrrega F de 75 Ω vista de perfil, roscada a un connector de cantell: femella hexagonal
 * sobre la rosca de l'equip i tap negre que continua l'eix del connector cap enfora.
 */
const ScrewedLoadSide: React.FC<{ angle: number }> = ({ angle }) => (
  <svg width={48} height={48} viewBox="-24 -24 48 48" aria-hidden="true">
    <defs>
      <linearGradient id="rits-load-side-chrome" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#64748b" />
        <stop offset="35%" stopColor="#f8fafc" />
        <stop offset="100%" stopColor="#475569" />
      </linearGradient>
    </defs>
    {/* marc local: punta del connector de l'equip a (0, 0), enfora cap a −y */}
    <g transform={`rotate(${angle})`}>
      <rect x={-6.8} y={-3} width={13.6} height={11.5} rx={0.8} fill="url(#rits-load-side-chrome)" stroke="#334155" strokeWidth={0.7} />
      <line x1={-2.3} y1={-3} x2={-2.3} y2={8.5} stroke="#64748b" strokeWidth={0.5} />
      <line x1={2.3} y1={-3} x2={2.3} y2={8.5} stroke="#64748b" strokeWidth={0.5} />
      <rect x={-5.4} y={-18} width={10.8} height={15} rx={2.4} fill="#111827" stroke="#0b0b0c" strokeWidth={0.6} />
      <text x={0} y={-8.6} textAnchor="middle" fontSize={4.6} fontWeight={800} fill="#f8fafc" transform={`rotate(${-angle} 0 -10.5)`}>
        75
      </text>
    </g>
  </svg>
);

/** Càrrega F de 75 Ω vista de cara: femella hexagonal cromada i tap negre. */
const ScrewedLoadCap: React.FC<{ iec?: boolean }> = ({ iec = false }) => {
  const hex = Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 3) * i + Math.PI / 6;
    return `${10 + 9.6 * Math.cos(a)},${10 + 9.6 * Math.sin(a)}`;
  }).join(' ');
  return (
    <svg width={20} height={20} viewBox="0 0 20 20" aria-hidden="true">
      <defs>
        <radialGradient id="rits-load-chrome" cx="38%" cy="32%" r="75%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="55%" stopColor="#cbd5e1" />
          <stop offset="100%" stopColor="#64748b" />
        </radialGradient>
      </defs>
      {iec ? (
        <circle cx={10} cy={10} r={9.4} fill="url(#rits-load-chrome)" stroke="#334155" strokeWidth={0.8} />
      ) : (
        <polygon points={hex} fill="url(#rits-load-chrome)" stroke="#334155" strokeWidth={0.8} />
      )}
      <circle cx={10} cy={10} r={5.6} fill="#111827" stroke="#475569" strokeWidth={0.6} />
      <text x={10} y={11.9} textAnchor="middle" fontSize={4.6} fontWeight={800} fill="#f8fafc">
        75
      </text>
    </svg>
  );
};

export const RitsEquipmentNode: React.FC<NodeProps<RitsFlowNode>> = ({ data, selected }) => {
  if (data.viewMode !== 'schematic') {
    return <PhysicalEquipmentNode data={data} selected={Boolean(selected)} />;
  }
  return <SchematicEquipmentNode data={data} selected={Boolean(selected)} />;
};

const SchematicEquipmentNode: React.FC<{ data: RitsNodeData; selected: boolean }> = ({
  data,
  selected,
}) => {
  const {
    placedNode,
    model,
    equipmentDiagnostics,
    wiringDiagnostics,
    portCompatibility,
    pendingSourcePortKey,
  } = data;

  const placements = computePortPlacements(model);
  const badgeText = getPortBadgeText(placedNode, model);

  const hasError =
    equipmentDiagnostics.some((d) => d.severity === 'error') ||
    wiringDiagnostics.some((d) => d.severity === 'error');
  const hasWarning =
    !hasError && (equipmentDiagnostics.length > 0 || wiringDiagnostics.length > 0);

  const zFamily = model.ports.find((p) => p.zBridgeFamily)?.zBridgeFamily;
  const isCompactNode = model.subtype === 'load_75ohm';

  return (
    <div
      className={[
        'rits-node',
        isCompactNode ? 'rits-node-compact' : '',
        selected ? 'rits-node-selected' : '',
        hasError ? 'rits-node-error' : hasWarning ? 'rits-node-warning' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      data-testid={`rits-node-${placedNode.id}`}
      aria-label={`${model.nameCa} (${placedNode.id})`}
    >
      <div className="rits-node-header">
        <span className="rits-node-id">{placedNode.settings.label || placedNode.id}</span>
        <span className="rits-node-ref">{model.reference}</span>
      </div>

      <div className="rits-node-body">
        <NormalizedSymbolSvg
          family={model.family}
          subtype={model.subtype}
          width={isCompactNode ? 44 : 56}
          height={isCompactNode ? 34 : 42}
        />
        <div className="rits-node-title">{model.nameCa}</div>
        {(badgeText || zFamily) && (
          <div className="rits-node-chips">
            {badgeText && <span className="rits-node-chip">{badgeText}</span>}
            {zFamily && <span className="rits-node-chip rits-node-chip-z">Z:{zFamily}</span>}
          </div>
        )}
      </div>

      {(equipmentDiagnostics.length > 0 || wiringDiagnostics.length > 0) && (
        <div
          className={`rits-node-status ${hasError ? 'status-error' : 'status-warning'}`}
          title={[...equipmentDiagnostics, ...wiringDiagnostics].map((d) => d.messageCa).join(' | ')}
        >
          {equipmentDiagnostics[0]?.messageCa ?? wiringDiagnostics[0]?.messageCa}
        </div>
      )}

      {model.ports.map((port) => {
        const placement = placements[port.id] ?? {
          position: Position.Left,
          offsetPct: 50,
          shortTag: port.id,
        };
        const portKey = `${placedNode.id}:${port.id}`;
        const isSourceActive = pendingSourcePortKey === portKey;
        const compat = portCompatibility[portKey];
        const compatClass = isSourceActive
          ? 'rits-handle-active-source'
          : compat
            ? compat.compatible
              ? 'rits-handle-compatible'
              : 'rits-handle-incompatible'
            : '';

        const titleParts = [
          `${port.labelCa} (${port.role === 'dc_power' ? '+24 Vcc' : 'RF 75 Ω'})`,
          port.zBridgeFamily ? `Família Z: ${port.zBridgeFamily}` : null,
          compat && !compat.compatible && compat.reason ? `Incompatible: ${compat.reason}` : null,
        ].filter(Boolean);

        return (
          <Handle
            key={port.id}
            id={port.id}
            type="source"
            position={placement.position}
            style={getHandleStyle(placement)}
            className={[
              'rits-handle',
              port.role === 'dc_power' ? 'rits-handle-dc' : 'rits-handle-rf',
              compatClass,
            ]
              .filter(Boolean)
              .join(' ')}
            title={titleParts.join(' · ')}
            data-testid={`port-handle-${placedNode.id}-${port.id}`}
          >
            <span className={`port-tag port-tag-${placement.position.toLowerCase()}`}>
              {placement.shortTag}
            </span>
          </Handle>
        );
      })}
    </div>
  );
};
