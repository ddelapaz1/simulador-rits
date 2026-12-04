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
import { RitsEdge, type RitsFlowEdge } from './RitsEdge';
import { RitsEquipmentNode, type RitsFlowNode } from './RitsEquipmentNode';
import { SymbolLegend } from './SymbolLegend';

const nodeTypes = {
  ritsEquipment: RitsEquipmentNode,
};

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
  } = useProjectStore();
  const { project, simulation } = state;

  const { zoomIn, zoomOut, fitView } = useReactFlow();
  const catalog = useMemo(() => getActivePhase1Catalog(), []);

  const dragOriginRef = useRef<Record<string, { x: number; y: number }>>({});
  const [dragSourcePort, setDragSourcePort] = useState<{
    nodeId: string;
    portId: string;
  } | null>(null);

  const activeSource = dragSourcePort ?? pendingWiringSource;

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

  const flowNodes: RitsFlowNode[] = useMemo(() => {
    const result: RitsFlowNode[] = [];
    for (const node of project.nodes) {
      const model = catalogMap[node.modelId];
      if (!model) continue;
      result.push({
        id: node.id,
        type: 'ritsEquipment',
        position: node.position,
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
        },
      });
    }
    return result;
  }, [
    project.nodes,
    catalogMap,
    selectedNodeId,
    simulation.equipmentDiagnostics,
    simulation.wiringErrors,
    portCompatibility,
    activeSource,
  ]);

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
        data: {
          placedLink: link,
          hasError: linkErrors.length > 0,
          errorMessage: linkErrors.map((e) => e.messageCa).join(' · '),
          onRemoveLink: removeLink,
        },
      };
    });
  }, [project.links, selectedEdgeId, simulation.wiringErrors, removeLink]);

  const handleNodesChange = useCallback(
    (changes: NodeChange<RitsFlowNode>[]) => {
      const positionUpdates: { id: string; position: { x: number; y: number } }[] = [];
      for (const ch of changes) {
        if (ch.type === 'position' && ch.position) {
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
    [onSelectNode, onSelectEdge, selectedNodeId, setNodesPositionsLive],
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

  const handleNodeDragStart: OnNodeDrag<RitsFlowNode> = useCallback((_event, node) => {
    dragOriginRef.current[node.id] = { ...node.position };
  }, []);

  const handleNodeDragStop: OnNodeDrag<RitsFlowNode> = useCallback(
    (_event, node) => {
      const origin = dragOriginRef.current[node.id];
      delete dragOriginRef.current[node.id];
      if (origin) {
        commitNodeMove(node.id, origin, node.position);
      }
    },
    [commitNodeMove],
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
      nodes: RitsFlowNode[];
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
