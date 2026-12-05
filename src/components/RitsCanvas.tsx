import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  Background,
  BackgroundVariant,
  ConnectionMode,
  ReactFlow,
  useReactFlow,
  type Connection,
  type EdgeChange,
  type NodeChange,
  type OnConnectStartParams,
  type OnNodeDrag,
} from '@xyflow/react';
import { useTranslation } from 'react-i18next';
import { getActivePhase1Catalog } from '../catalog';
import type { CatalogEquipmentModel, LinkType, PortSpec } from '../contracts';
import { validateLink } from '../domain';
import { useProjectStore } from '../state/useProjectStore';
import {
  computeSchematicPositions,
  nearestSlot,
  occupiedSlots,
  slotOffsetPx,
} from '../domain/rack/rackLayout';
import { RitsEdge, type RitsFlowEdge } from './RitsEdge';
import { RitsRackNode, type RitsRackFlowNode } from './RitsRackNode';
import {
  RitsEquipmentNode,
  type CanvasViewMode,
  type RitsFlowNode,
} from './RitsEquipmentNode';
import { SymbolLegend } from './SymbolLegend';

const nodeTypes = {
  ritsEquipment: RitsEquipmentNode,
  ritsRack: RitsRackNode,
};

type CanvasFlowNode = RitsFlowNode | RitsRackFlowNode;

const VIEW_MODE_STORAGE_KEY = 'rits.canvasViewMode';

function readStoredViewMode(): CanvasViewMode {
  try {
    const stored = window.localStorage.getItem(VIEW_MODE_STORAGE_KEY);
    return stored === 'schematic' ? 'schematic' : 'physical';
  } catch {
    return 'physical';
  }
}

const edgeTypes = {
  ritsEdge: RitsEdge,
};

export interface RitsCanvasProps {
  selectedNodeId: string | null;
  selectedEdgeId: string | null;
  onSelectNode: (nodeId: string | null) => void;
  onSelectEdge: (edgeId: string | null) => void;
  pendingWiringSource: { nodeId: string; portId: string } | null;
  preferredLinkModel: CatalogEquipmentModel | null;
  onSetWiringErrorBanner: (msg: string | null) => void;
}

function inferBestLinkTypeAndModel(
  sourcePort: PortSpec,
  targetPort: PortSpec,
  catalog: CatalogEquipmentModel[],
  preferredModel: CatalogEquipmentModel | null,
): { linkType: LinkType; catalogModelId?: string; lengthMeters?: number } {
  if (sourcePort.role === 'dc_power' || targetPort.role === 'dc_power') {
    return { linkType: 'dc_power' };
  }
  if (
    sourcePort.acceptedLinkTypes.includes('bridge_z') &&
    targetPort.acceptedLinkTypes.includes('bridge_z') &&
    sourcePort.zBridgeFamily &&
    sourcePort.zBridgeFamily === targetPort.zBridgeFamily
  ) {
    const preferredBridge =
      preferredModel?.subtype === 'bridge_z' &&
      preferredModel.rfSpecs.zBridgeFamily === sourcePort.zBridgeFamily
        ? preferredModel
        : catalog.find(
            (m) =>
              m.subtype === 'bridge_z' &&
              m.rfSpecs.zBridgeFamily === sourcePort.zBridgeFamily,
          );
    return { linkType: 'bridge_z', catalogModelId: preferredBridge?.id };
  }
  if (
    sourcePort.connector === 'F_male' ||
    targetPort.connector === 'F_male' ||
    (!sourcePort.acceptedLinkTypes.includes('coax_rg6') &&
      sourcePort.acceptedLinkTypes.includes('direct_f')) ||
    (!targetPort.acceptedLinkTypes.includes('coax_rg6') &&
      targetPort.acceptedLinkTypes.includes('direct_f'))
  ) {
    return { linkType: 'direct_f' };
  }
  const coax =
    preferredModel?.subtype === 'coax_rg6'
      ? preferredModel
      : catalog.find((m) => m.subtype === 'coax_rg6');
  return { linkType: 'coax_rg6', catalogModelId: coax?.id, lengthMeters: 5 };
}

export const RitsCanvas: React.FC<RitsCanvasProps> = ({
  selectedNodeId,
  selectedEdgeId,
  onSelectNode,
  onSelectEdge,
  pendingWiringSource,
  preferredLinkModel,
  onSetWiringErrorBanner,
}) => {
  const { t } = useTranslation();
  const {
    state,
    catalogMap,
    setNodesPositionsLive,
    commitNodeMove,
    removeEquipment,
    addLink,
    removeLink,
    moveToSlot,
  } = useProjectStore();
  const { project, simulation } = state;

  const { zoomIn, zoomOut, fitView } = useReactFlow();
  const catalog = useMemo(() => getActivePhase1Catalog(), []);

  const dragOriginRef = useRef<Record<string, { x: number; y: number }>>({});
  // Posició provisional (relativa al bastidor) d'un mòdul muntat mentre s'arrossega.
  const [mountedDrag, setMountedDrag] = useState<{ id: string; x: number } | null>(null);
  const [dragSourcePort, setDragSourcePort] = useState<{
    nodeId: string;
    portId: string;
  } | null>(null);

  const activeSource = dragSourcePort ?? pendingWiringSource;

  const [viewMode, setViewModeState] = useState<CanvasViewMode>(readStoredViewMode);
  const setViewMode = useCallback(
    (mode: CanvasViewMode) => {
      setViewModeState(mode);
      try {
        window.localStorage.setItem(VIEW_MODE_STORAGE_KEY, mode);
      } catch {
        // Preferència només de comoditat: si l'emmagatzematge falla, s'ignora.
      }
      window.setTimeout(() => fitView({ padding: 0.16, duration: 200 }), 60);
    },
    [fitView],
  );

  const poweredNodeIds = useMemo(() => {
    const ids = new Set<string>();
    for (const link of project.links) {
      if (link.linkType === 'dc_power') {
        ids.add(link.sourceNodeId);
        ids.add(link.targetNodeId);
      }
    }
    return ids;
  }, [project.links]);

  // Compute inline compatibility for every port when a source port is active
  const portCompatibility = useMemo(() => {
    const map: Record<string, { compatible: boolean; reason?: string }> = {};
    if (!activeSource) return map;

    const srcNode = project.nodes.find((n) => n.id === activeSource.nodeId);
    const srcModel = srcNode ? catalogMap[srcNode.modelId] : undefined;
    const srcPort = srcModel?.ports.find((p) => p.id === activeSource.portId);
    if (!srcNode || !srcPort) return map;

    for (const tgtNode of project.nodes) {
      const tgtModel = catalogMap[tgtNode.modelId];
      if (!tgtModel) continue;
      for (const tgtPort of tgtModel.ports) {
        const key = `${tgtNode.id}:${tgtPort.id}`;
        if (tgtNode.id === srcNode.id && tgtPort.id === srcPort.id) continue;
        const inferred = inferBestLinkTypeAndModel(srcPort, tgtPort, catalog, preferredLinkModel);
        const result = validateLink({
          candidate: {
            id: 'preview',
            sourceNodeId: srcNode.id,
            sourcePortId: srcPort.id,
            targetNodeId: tgtNode.id,
            targetPortId: tgtPort.id,
            linkType: inferred.linkType,
            ...(inferred.catalogModelId ? { catalogModelId: inferred.catalogModelId } : {}),
            ...(inferred.lengthMeters !== undefined ? { lengthMeters: inferred.lengthMeters } : {}),
          },
          nodes: project.nodes,
          existingLinks: project.links,
          catalogMap,
        });
        map[key] = { compatible: result.valid, reason: result.messageCa };
      }
    }
    return map;
  }, [activeSource, project.nodes, project.links, catalogMap, catalog, preferredLinkModel]);

  const flowNodes: CanvasFlowNode[] = useMemo(() => {
    const racks: CanvasFlowNode[] = [];
    const others: CanvasFlowNode[] = [];
    const schematicPositions =
      viewMode === 'schematic' ? computeSchematicPositions(project.nodes, catalogMap) : null;
    const nodeById = new Map(project.nodes.map((n) => [n.id, n]));

    for (const node of project.nodes) {
      const model = catalogMap[node.modelId];
      if (!model) continue;

      if (model.rackSpec) {
        if (viewMode === 'schematic') continue;
        racks.push({
          id: node.id,
          type: 'ritsRack',
          position: node.position,
          selected: node.id === selectedNodeId,
          zIndex: 0,
          data: {
            placedNode: node,
            model,
            occupiedSlots: Array.from(occupiedSlots(node.id, project.nodes, catalogMap).keys()),
          },
        });
        continue;
      }

      const rackNode = node.mount ? nodeById.get(node.mount.rackNodeId) : undefined;
      const rackModel = rackNode ? catalogMap[rackNode.modelId] : undefined;
      const isMountedPhysical = viewMode === 'physical' && Boolean(rackNode && rackModel?.rackSpec);

      let position = schematicPositions?.get(node.id) ?? node.position;
      if (isMountedPhysical && rackModel && node.mount) {
        const offset = slotOffsetPx(rackModel, node.mount.slot);
        position =
          mountedDrag?.id === node.id ? { x: mountedDrag.x, y: offset.y } : offset;
      }

      others.push({
        id: node.id,
        type: 'ritsEquipment',
        position,
        ...(isMountedPhysical && rackNode ? { parentId: rackNode.id } : {}),
        draggable: viewMode === 'schematic' ? !node.mount : true,
        selected: node.id === selectedNodeId,
        data: {
          placedNode: node,
          model,
          equipmentDiagnostics: simulation.equipmentDiagnostics.filter(
            (d) => d.nodeId === node.id,
          ),
          wiringDiagnostics: simulation.wiringErrors.filter((d) => d.nodeId === node.id),
          portCompatibility,
          pendingSourcePortKey: activeSource
            ? `${activeSource.nodeId}:${activeSource.portId}`
            : null,
          viewMode,
          powered: poweredNodeIds.has(node.id),
        },
      });
    }
    // Els bastidors (nodes pare) han d'anar abans que els mòduls que hi ha muntats.
    return [...racks, ...others];
  }, [
    project.nodes,
    catalogMap,
    selectedNodeId,
    simulation.equipmentDiagnostics,
    simulation.wiringErrors,
    portCompatibility,
    activeSource,
    viewMode,
    poweredNodeIds,
    mountedDrag,
  ]);

  const isRigidBridge = useCallback(
    (link: { linkType: LinkType; catalogModelId?: string }) =>
      link.linkType === 'bridge_z' ||
      (link.linkType === 'dc_power' &&
        Boolean(link.catalogModelId && catalogMap[link.catalogModelId]?.subtype === 'bridge_dc')),
    [catalogMap],
  );

  const flowEdges: RitsFlowEdge[] = useMemo(() => {
    return project.links.map((link) => {
      const linkErrors = simulation.wiringErrors.filter((e) => e.linkId === link.id);
      return {
        id: link.id,
        type: 'ritsEdge',
        source: link.sourceNodeId,
        sourceHandle: link.sourcePortId,
        target: link.targetNodeId,
        targetHandle: link.targetPortId,
        selected: link.id === selectedEdgeId,
        // Els ponts (Z i d'alimentació) són peces rígides que queden per sobre dels frontals.
        ...(viewMode === 'physical' && isRigidBridge(link) ? { zIndex: 1000 } : {}),
        data: {
          placedLink: link,
          hasError: linkErrors.length > 0,
          errorMessage: linkErrors.map((e) => e.messageCa).join(' · '),
          onRemoveLink: removeLink,
          rigid: viewMode === 'physical' && isRigidBridge(link),
        },
      };
    });
  }, [project.links, selectedEdgeId, simulation.wiringErrors, removeLink, viewMode, isRigidBridge]);

  const handleNodesChange = useCallback(
    (changes: NodeChange<CanvasFlowNode>[]) => {
      const positionUpdates: { id: string; position: { x: number; y: number } }[] = [];
      for (const ch of changes) {
        if (ch.type === 'position' && ch.position) {
          const placed = project.nodes.find((n) => n.id === ch.id);
          if (placed?.mount) {
            // Mòdul muntat: només llisca pel carril; la posició es fixa en deixar-lo anar.
            if (viewMode === 'physical') setMountedDrag({ id: ch.id, x: ch.position.x });
            continue;
          }
          positionUpdates.push({ id: ch.id, position: ch.position });
        } else if (ch.type === 'select') {
          if (ch.selected) {
            onSelectNode(ch.id);
            onSelectEdge(null);
          } else if (ch.id === selectedNodeId) {
            onSelectNode(null);
          }
        }
      }
      if (positionUpdates.length > 0) {
        setNodesPositionsLive(positionUpdates);
      }
    },
    [onSelectNode, onSelectEdge, selectedNodeId, setNodesPositionsLive, project.nodes, viewMode],
  );

  const handleEdgesChange = useCallback(
    (changes: EdgeChange<RitsFlowEdge>[]) => {
      for (const ch of changes) {
        if (ch.type === 'select') {
          if (ch.selected) {
            onSelectEdge(ch.id);
            onSelectNode(null);
          } else if (ch.id === selectedEdgeId) {
            onSelectEdge(null);
          }
        }
      }
    },
    [onSelectEdge, onSelectNode, selectedEdgeId],
  );

  const handleNodeDragStart: OnNodeDrag<CanvasFlowNode> = useCallback((_event, node) => {
    dragOriginRef.current[node.id] = { ...node.position };
  }, []);

  const handleNodeDragStop: OnNodeDrag<CanvasFlowNode> = useCallback(
    (_event, node) => {
      const origin = dragOriginRef.current[node.id];
      delete dragOriginRef.current[node.id];
      const placed = project.nodes.find((n) => n.id === node.id);
      if (placed?.mount) {
        const rackNode = project.nodes.find((n) => n.id === placed.mount?.rackNodeId);
        const rackModel = rackNode ? catalogMap[rackNode.modelId] : undefined;
        if (rackModel) {
          const slot = nearestSlot(rackModel, node.position.x);
          if (slot !== placed.mount.slot) moveToSlot(placed.id, slot);
        }
        setMountedDrag(null);
        return;
      }
      if (origin) {
        commitNodeMove(node.id, origin, node.position);
      }
    },
    [commitNodeMove, moveToSlot, project.nodes, catalogMap],
  );

  const handleConnectStart = useCallback(
    (_event: MouseEvent | TouchEvent, params: OnConnectStartParams) => {
      if (params.nodeId && params.handleId) {
        setDragSourcePort({ nodeId: params.nodeId, portId: params.handleId });
      }
    },
    [],
  );

  const handleConnectEnd = useCallback(() => {
    setDragSourcePort(null);
  }, []);

  const handleConnect = useCallback(
    (connection: Connection) => {
      setDragSourcePort(null);
      if (
        !connection.source ||
        !connection.sourceHandle ||
        !connection.target ||
        !connection.targetHandle
      ) {
        return;
      }

      const srcNode = project.nodes.find((n) => n.id === connection.source);
      const tgtNode = project.nodes.find((n) => n.id === connection.target);
      const srcPort = srcNode
        ? catalogMap[srcNode.modelId]?.ports.find((p) => p.id === connection.sourceHandle)
        : undefined;
      const tgtPort = tgtNode
        ? catalogMap[tgtNode.modelId]?.ports.find((p) => p.id === connection.targetHandle)
        : undefined;

      if (!srcPort || !tgtPort) return;

      const inferred = inferBestLinkTypeAndModel(srcPort, tgtPort, catalog, preferredLinkModel);
      const res = addLink({
        sourceNodeId: connection.source,
        sourcePortId: connection.sourceHandle,
        targetNodeId: connection.target,
        targetPortId: connection.targetHandle,
        linkType: inferred.linkType,
        catalogModelId: inferred.catalogModelId,
        lengthMeters: inferred.lengthMeters,
      });

      if (!res.ok) {
        onSetWiringErrorBanner(res.errorMessage ?? 'Enllaç incompatible.');
      } else {
        onSetWiringErrorBanner(null);
      }
    },
    [project.nodes, catalogMap, catalog, preferredLinkModel, addLink, onSetWiringErrorBanner],
  );

  const handleBeforeDelete = useCallback(
    async ({
      nodes: delNodes,
      edges: delEdges,
    }: {
      nodes: CanvasFlowNode[];
      edges: RitsFlowEdge[];
    }) => {
      const removedNodeIds = new Set(delNodes.map((n) => n.id));
      delNodes.forEach((n) => {
        removeEquipment(n.id);
        if (selectedNodeId === n.id) onSelectNode(null);
      });
      delEdges
        .filter((e) => !removedNodeIds.has(e.source) && !removedNodeIds.has(e.target))
        .forEach((e) => {
          removeLink(e.id);
          if (selectedEdgeId === e.id) onSelectEdge(null);
        });
      return false;
    },
    [removeEquipment, removeLink, selectedNodeId, selectedEdgeId, onSelectNode, onSelectEdge],
  );

  return (
    <div className="rits-canvas-shell" data-testid="rits-canvas-shell">
      <div className="canvas-toolbar">
        <div className="canvas-toolbar-left">
          <SymbolLegend />
        </div>
        <div className="canvas-toolbar-right">
          <div className="segmented" role="group" aria-label="Mode de visualització del llenç">
            <button
              type="button"
              className={`btn btn-xs ${viewMode === 'physical' ? 'btn-primary' : 'btn-secondary'}`}
              aria-pressed={viewMode === 'physical'}
              onClick={() => setViewMode('physical')}
              data-testid="btn-view-physical"
            >
              {t('actions.viewPhysical')}
            </button>
            <button
              type="button"
              className={`btn btn-xs ${viewMode === 'schematic' ? 'btn-primary' : 'btn-secondary'}`}
              aria-pressed={viewMode === 'schematic'}
              onClick={() => setViewMode('schematic')}
              data-testid="btn-view-schematic"
            >
              {t('actions.viewSchematic')}
            </button>
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-xs"
            onClick={() => zoomOut({ duration: 150 })}
            data-testid="btn-zoom-out"
            aria-label={t('actions.zoomOut')}
          >
            −
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-xs"
            onClick={() => zoomIn({ duration: 150 })}
            data-testid="btn-zoom-in"
            aria-label={t('actions.zoomIn')}
          >
            +
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-xs"
            onClick={() => fitView({ padding: 0.16, duration: 200 })}
            data-testid="btn-fit-view"
          >
            {t('actions.fitView')}
          </button>
        </div>
      </div>

      <div className="rits-canvas-area">
        {project.nodes.length === 0 && (
          <div className="canvas-empty-overlay" data-testid="canvas-empty-state">
            <strong>{t('workspace.emptyCanvasTitle')}</strong>
            <p>{t('workspace.emptyCanvasDesc')}</p>
          </div>
        )}

        <ReactFlow
          nodes={flowNodes}
          edges={flowEdges}
          nodeTypes={nodeTypes}
          edgeTypes={edgeTypes}
          connectionMode={ConnectionMode.Loose}
          onNodesChange={handleNodesChange}
          onEdgesChange={handleEdgesChange}
          onNodeDragStart={handleNodeDragStart}
          onNodeDragStop={handleNodeDragStop}
          onConnectStart={handleConnectStart}
          onConnectEnd={handleConnectEnd}
          onConnect={handleConnect}
          onBeforeDelete={handleBeforeDelete}
          onPaneClick={() => {
            onSelectNode(null);
            onSelectEdge(null);
          }}
          deleteKeyCode={['Delete', 'Backspace']}
          fitView
          fitViewOptions={{ padding: 0.18 }}
          minZoom={0.35}
          maxZoom={1.8}
          proOptions={{ hideAttribution: true }}
        >
          <Background variant={BackgroundVariant.Dots} gap={18} size={1} color="#cbd5e1" />
        </ReactFlow>
      </div>
    </div>
  );
};
