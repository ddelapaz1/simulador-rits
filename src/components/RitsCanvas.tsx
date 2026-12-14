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
import { canAttachLoad, getActivePhase1Catalog } from '../catalog';
import type { CatalogEquipmentModel, LinkType, PlacedLink, PlacedNode, PortSpec } from '../contracts';
import { validateLink } from '../domain';
import { useProjectStore } from '../state/useProjectStore';
import {
  RACK_HEIGHT_PX,
  computeSchematicPositions,
  nearestSlot,
  occupiedSlots,
  rackWidthPx,
  schematicToPhysicalPosition,
  slotOffsetPx,
  slotPitchPx,
} from '../domain/rack/rackLayout';
import { alignFreeNodeForZBridge } from '../domain/rack/zBridges';
import { RitsEdge, type RitsFlowEdge } from './RitsEdge';
import { RitsRackNode, type RitsRackFlowNode } from './RitsRackNode';
import {
  RitsEquipmentNode,
  type CanvasViewMode,
  type RitsFlowNode,
} from './RitsEquipmentNode';
import { SymbolLegend } from './SymbolLegend';
import { getPhysicalLayout } from './physical/physicalLayout';
import {
  conduitLaneOffsets,
  getFixedRitsRoomGeometry,
  isAntennaModelFamily,
} from './physical/ritsRoom';
import {
  RITS_CONDUIT_NODE_ID,
  RITS_ROOM_NODE_ID,
  RitsConduitNode,
  RitsRoomNode,
  type RitsRoomFlowNode,
} from './RitsRoomNode';

const nodeTypes = {
  ritsEquipment: RitsEquipmentNode,
  ritsRack: RitsRackNode,
  ritsRoom: RitsRoomNode,
  ritsConduit: RitsConduitNode,
};

type CanvasFlowNode = RitsFlowNode | RitsRackFlowNode | RitsRoomFlowNode;

/** Nodes decoratius (recinte RITS, canalització): no formen part del projecte. */
const isDecorNodeId = (id: string) => id.startsWith('__');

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
  /** Resultat d'afegir un equip arrossegant-lo des del catàleg. */
  onAddEquipmentResult?: (result: { ok: boolean; errorMessage?: string }) => void;
}

/** Tipus MIME de l'arrossegament d'un model des del catàleg cap al llenç. */
export const CATALOG_DRAG_MIME = 'application/x-rits-model';

/** Càrrega de 75 Ω roscada directament en un port F d'un altre equip. */
export interface ScrewedLoad {
  portId: string;
  loadNodeId: string;
  linkId: string;
  /** Acaba de connectar-se: es dibuixa girant (roscant-se) durant ~1 s. */
  screwing?: boolean;
}

/** Durada de l'animació de roscat d'una càrrega sobre un port F (ms). */
export const SCREW_ANIMATION_MS = 1000;

interface ContextMenuState {
  x: number;
  y: number;
  linkId?: string;
  nodeId?: string;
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
    sourcePort.connector === 'IEC_male' ||
    targetPort.connector === 'IEC_male' ||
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

function evaluatePortPair(
  srcNode: PlacedNode,
  srcPort: PortSpec,
  tgtNode: PlacedNode,
  tgtPort: PortSpec,
  nodes: PlacedNode[],
  existingLinks: PlacedLink[],
  catalogMap: Record<string, CatalogEquipmentModel>,
  catalog: CatalogEquipmentModel[],
  preferredLinkModel: CatalogEquipmentModel | null,
): {
  valid: boolean;
  reason?: string;
  reversed: boolean;
  inferred: { linkType: LinkType; catalogModelId?: string; lengthMeters?: number };
} {
  const inferred = inferBestLinkTypeAndModel(srcPort, tgtPort, catalog, preferredLinkModel);
  const validateDir = (
    aNode: PlacedNode,
    aPort: PortSpec,
    bNode: PlacedNode,
    bPort: PortSpec,
  ) => {
    const candidate = {
      id: 'preview',
      sourceNodeId: aNode.id,
      sourcePortId: aPort.id,
      targetNodeId: bNode.id,
      targetPortId: bPort.id,
      linkType: inferred.linkType,
      ...(inferred.catalogModelId ? { catalogModelId: inferred.catalogModelId } : {}),
      ...(inferred.lengthMeters !== undefined ? { lengthMeters: inferred.lengthMeters } : {}),
    };
    const res = validateLink({ candidate, nodes, existingLinks, catalogMap });
    if (res.valid || inferred.linkType !== 'bridge_z') return res;
    const aligned = alignFreeNodeForZBridge(nodes, existingLinks, candidate, catalogMap);
    if (!aligned) return res;
    return validateLink({ candidate, nodes: aligned, existingLinks, catalogMap });
  };

  const forward = validateDir(srcNode, srcPort, tgtNode, tgtPort);
  if (forward.valid) {
    return { valid: true, reversed: false, inferred };
  }
  if (forward.errorCode === 'direction_mismatch') {
    const backward = validateDir(tgtNode, tgtPort, srcNode, srcPort);
    if (backward.valid) {
      return { valid: true, reversed: true, inferred };
    }
    return {
      valid: false,
      reason: backward.messageCa ?? forward.messageCa,
      reversed: false,
      inferred,
    };
  }
  return { valid: false, reason: forward.messageCa, reversed: false, inferred };
}

export const RitsCanvas: React.FC<RitsCanvasProps> = ({
  selectedNodeId,
  selectedEdgeId,
  onSelectNode,
  onSelectEdge,
  pendingWiringSource,
  preferredLinkModel,
  onSetWiringErrorBanner,
  onAddEquipmentResult,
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
    flipZBridge,
    addEquipment,
  } = useProjectStore();
  const { project, simulation } = state;

  const { zoomIn, zoomOut, fitView, screenToFlowPosition } = useReactFlow();
  const areaRef = useRef<HTMLDivElement>(null);
  const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null);
  const catalog = useMemo(() => getActivePhase1Catalog(), []);

  const dragOriginRef = useRef<Record<string, { x: number; y: number }>>({});
  // Posició provisional (relativa al bastidor) d'un mòdul muntat mentre s'arrossega.
  const [mountedDrag, setMountedDrag] = useState<{ id: string; x: number } | null>(null);
  // Posició provisional a la vista esquemàtica mentre s'arrossega un equip lliure.
  const [schematicDrag, setSchematicDrag] = useState<{ id: string; x: number; y: number } | null>(
    null,
  );
  // Mides mesurades per React Flow. En un flux controlat s'han de retornar als nodes
  // (`measured`): si no, cada vegada que es regeneren els nodes (p. ex. en arrossegar)
  // queden sense mides i React Flow els oculta.
  const [measured, setMeasured] = useState<Record<string, { width: number; height: number }>>({});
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
    for (const psu of simulation.powerSummary) {
      if (psu.failedByFault) continue;
      ids.add(psu.psuNodeId);
      for (const fedId of psu.fedNodeIds) {
        ids.add(fedId);
      }
    }
    return ids;
  }, [simulation.powerSummary]);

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
        const evaluated = evaluatePortPair(
          srcNode,
          srcPort,
          tgtNode,
          tgtPort,
          project.nodes,
          project.links,
          catalogMap,
          catalog,
          preferredLinkModel,
        );
        map[key] = { compatible: evaluated.valid, reason: evaluated.reason };
      }
    }
    return map;
  }, [activeSource, project.nodes, project.links, catalogMap, catalog, preferredLinkModel]);

  const selectScrewedLoad = useCallback(
    (loadNodeId: string) => {
      onSelectEdge(null);
      onSelectNode(loadNodeId);
    },
    [onSelectNode, onSelectEdge],
  );

  // Vista física: les càrregues de 75 Ω connectades directament a un port F es dibuixen
  // roscades sobre el connector de l'equip (no com un equip separat).
  const screwed = useMemo(() => {
    const byHost = new Map<string, ScrewedLoad[]>();
    const hiddenNodeIds = new Set<string>();
    const hiddenLinkIds = new Set<string>();
    if (viewMode !== 'physical') return { byHost, hiddenNodeIds, hiddenLinkIds };
    for (const node of project.nodes) {
      const model = catalogMap[node.modelId];
      if (model?.subtype !== 'load_75ohm') continue;
      const links = project.links.filter(
        (l) => l.sourceNodeId === node.id || l.targetNodeId === node.id,
      );
      if (links.length !== 1 || links[0].linkType !== 'direct_f') continue;
      const link = links[0];
      const hostId = link.sourceNodeId === node.id ? link.targetNodeId : link.sourceNodeId;
      const portId = link.sourceNodeId === node.id ? link.targetPortId : link.sourcePortId;
      const host = project.nodes.find((n) => n.id === hostId);
      const hostModel = host ? catalogMap[host.modelId] : undefined;
      if (!host || !hostModel || hostModel.subtype === 'load_75ohm') continue;
      const list = byHost.get(hostId) ?? [];
      list.push({ portId, loadNodeId: node.id, linkId: link.id });
      byHost.set(hostId, list);
      hiddenNodeIds.add(node.id);
      hiddenLinkIds.add(link.id);
    }
    return { byHost, hiddenNodeIds, hiddenLinkIds };
  }, [viewMode, project.nodes, project.links, catalogMap]);

  const roomGeometry = useMemo(
    () => (viewMode === 'physical' ? getFixedRitsRoomGeometry() : null),
    [viewMode],
  );

  // Càrregues que s'acaben de roscar: es detecten els enllaços directes F de càrrega nous
  // (independentment de la vista) i s'animen un segon. Al carregar un projecte no s'anima.
  const loadLinkIds = useMemo(() => {
    const isLoad = (id: string) => {
      const n = project.nodes.find((x) => x.id === id);
      return n ? catalogMap[n.modelId]?.subtype === 'load_75ohm' : false;
    };
    return project.links
      .filter((l) => l.linkType === 'direct_f' && (isLoad(l.sourceNodeId) || isLoad(l.targetNodeId)))
      .map((l) => l.id);
  }, [project.links, project.nodes, catalogMap]);
  const knownLoadLinksRef = useRef<Set<string> | null>(null);
  const [screwingLinkIds, setScrewingLinkIds] = useState<Set<string>>(() => new Set());
  React.useEffect(() => {
    const current = new Set(loadLinkIds);
    const known = knownLoadLinksRef.current;
    knownLoadLinksRef.current = current;
    if (!known) return;
    const added = loadLinkIds.filter((id) => !known.has(id));
    // Un canvi massiu (importar o restaurar un projecte) no és un roscat de l'usuari.
    if (added.length === 0 || added.length > 2) return;
    setScrewingLinkIds((prev) => new Set([...prev, ...added]));
    const timer = window.setTimeout(() => {
      setScrewingLinkIds((prev) => {
        const next = new Set(prev);
        added.forEach((id) => next.delete(id));
        return next;
      });
    }, SCREW_ANIMATION_MS);
    return () => window.clearTimeout(timer);
  }, [loadLinkIds]);

  const flowNodes: CanvasFlowNode[] = useMemo(() => {
    const racks: CanvasFlowNode[] = [];
    const decor: CanvasFlowNode[] = [];
    if (roomGeometry) {
      const g = roomGeometry;
      const originX = Math.min(g.left, g.conduitX - g.conduitWidth / 2 - 20);
      const originY = g.conduitTop - 30;
      const width = Math.max(g.right, g.conduitX + 360) - originX;
      const height = g.bottom - originY;
      const common = {
        position: { x: originX, y: originY },
        width,
        height,
        measured: { width, height },
        draggable: false,
        selectable: false,
        connectable: false,
        focusable: false,
        deletable: false,
        style: { pointerEvents: 'none' as const },
        data: { geometry: g, originX, originY, width, height },
      };
      decor.push({ ...common, id: RITS_ROOM_NODE_ID, type: 'ritsRoom', zIndex: -10 });
      decor.push({ ...common, id: RITS_CONDUIT_NODE_ID, type: 'ritsConduit', zIndex: 1001 });
    }
    const others: CanvasFlowNode[] = [];
    const schematicPositions =
      viewMode === 'schematic' ? computeSchematicPositions(project.nodes, catalogMap) : null;
    const nodeById = new Map(project.nodes.map((n) => [n.id, n]));

    for (const node of project.nodes) {
      const model = catalogMap[node.modelId];
      if (!model || screwed.hiddenNodeIds.has(node.id)) continue;

      if (model.rackSpec) {
        if (viewMode === 'schematic') continue;
        racks.push({
          id: node.id,
          type: 'ritsRack',
          position: node.position,
          selected: node.id === selectedNodeId,
          zIndex: 0,
          ...(measured[node.id] ? { measured: measured[node.id] } : {}),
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
      if (viewMode === 'schematic' && schematicDrag?.id === node.id) {
        position = { x: schematicDrag.x, y: schematicDrag.y };
      } else if (isMountedPhysical && rackModel && node.mount) {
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
        ...(measured[`${viewMode}:${node.id}`] ? { measured: measured[`${viewMode}:${node.id}`] } : {}),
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
          screwedLoads: (screwed.byHost.get(node.id) ?? []).map((load) =>
            screwingLinkIds.has(load.linkId) ? { ...load, screwing: true } : load,
          ),
          onSelectScrewedLoad: selectScrewedLoad,
        },
      });
    }
    // Els bastidors (nodes pare) han d'anar abans que els mòduls que hi ha muntats.
    return [...decor, ...racks, ...others];
  }, [
    roomGeometry,
    screwingLinkIds,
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
    schematicDrag,
    screwed,
    selectScrewedLoad,
    measured,
  ]);

  const isRigidBridge = useCallback(
    (link: { linkType: LinkType; catalogModelId?: string }) =>
      link.linkType === 'bridge_z' ||
      (link.linkType === 'dc_power' &&
        Boolean(link.catalogModelId && catalogMap[link.catalogModelId]?.subtype === 'bridge_dc')),
    [catalogMap],
  );

  const flowEdges: RitsFlowEdge[] = useMemo(() => {
    const nodeById = new Map(project.nodes.map((n) => [n.id, n]));
    const anchorOf = (nodeId: string, portId: string) => {
      if (viewMode !== 'physical') return undefined;
      const node = nodeById.get(nodeId);
      const model = node ? catalogMap[node.modelId] : undefined;
      if (!node || !model || model.rackSpec) return undefined;
      const anchor = getPhysicalLayout(model, node.settings).ports[portId];
      const port = model.ports.find((p) => p.id === portId);
      return anchor
        ? { x: anchor.x, y: anchor.y, side: anchor.side, mount: anchor.mount, iec: port?.connector === 'IEC_female' }
        : undefined;
    };
    // Cables d'antena que passen per la canalització d'enllaç superior i el passamurs
    const conduitRoutes = new Map<string, { x: number; yTop: number; yBottom: number }>();
    if (roomGeometry) {
      const isAntenna = (nodeId: string) => {
        const n = nodeById.get(nodeId);
        return isAntennaModelFamily(n ? catalogMap[n.modelId]?.family : undefined);
      };
      const antennaLinks = project.links
        .filter(
          (l) =>
            l.linkType === 'coax_rg6' &&
            !screwed.hiddenLinkIds.has(l.id) &&
            isAntenna(l.sourceNodeId) !== isAntenna(l.targetNodeId),
        )
        .map((l) => {
          const antId = isAntenna(l.sourceNodeId) ? l.sourceNodeId : l.targetNodeId;
          return { link: l, antX: nodeById.get(antId)?.position.x ?? 0 };
        })
        .sort((a, b) => a.antX - b.antX || a.link.id.localeCompare(b.link.id));
      const offsets = conduitLaneOffsets(antennaLinks.length, roomGeometry.conduitWidth);
      antennaLinks.forEach(({ link }, i) => {
        conduitRoutes.set(link.id, {
          x: roomGeometry.conduitX + offsets[i],
          yTop: roomGeometry.conduitTop,
          yBottom: roomGeometry.passThroughBottom,
        });
      });
    }
    // Ponts i arnès d'alimentació propis de cada sistema (Fagor NEXUM: PMD tubular i PWR
    // vermell; Alcad 905-ZG: ponts en U amb clavilla IEC).
    const zFamilyOf = (nodeId: string) => {
      const n = nodeById.get(nodeId);
      return n ? catalogMap[n.modelId]?.rfSpecs.zBridgeFamily : undefined;
    };
    const isDistributionExit = (nodeId: string) => {
      const n = nodeById.get(nodeId);
      return n ? catalogMap[n.modelId]?.family === 'distribution_exit' : false;
    };
    return project.links.filter((link) => !screwed.hiddenLinkIds.has(link.id)).map((link) => {
      const conduit = conduitRoutes.get(link.id);
      const linkErrors = simulation.wiringErrors.filter((e) => e.linkId === link.id);
      const sourceAnchor = anchorOf(link.sourceNodeId, link.sourcePortId);
      const targetAnchor = anchorOf(link.targetNodeId, link.targetPortId);
      return {
        id: link.id,
        type: 'ritsEdge',
        source: link.sourceNodeId,
        sourceHandle: link.sourcePortId,
        target: link.targetNodeId,
        targetHandle: link.targetPortId,
        selected: link.id === selectedEdgeId,
        // Els ponts (Z i d'alimentació) són peces rígides que queden per sobre dels frontals.
        // Els ponts (rígids) i els cables coaxials queden per davant dels frontals.
        ...(viewMode === 'physical' && (isRigidBridge(link) || link.linkType === 'coax_rg6')
          ? { zIndex: 1000 }
          : {}),
        data: {
          placedLink: link,
          hasError: linkErrors.length > 0,
          errorMessage: linkErrors.map((e) => e.messageCa).join(' · '),
          onRemoveLink: removeLink,
          rigid: viewMode === 'physical' && isRigidBridge(link),
          ...(viewMode === 'physical' && isRigidBridge(link) && zFamilyOf(link.sourceNodeId) === 'FAGOR_NEX'
            ? { bridgeStyle: 'fagor_nex' as const }
            : viewMode === 'physical' && isRigidBridge(link) && zFamilyOf(link.sourceNodeId) === 'ALCAD_ZG'
              ? { bridgeStyle: 'alcad_zg' as const }
              : viewMode === 'physical' && isRigidBridge(link) && (zFamilyOf(link.sourceNodeId) === 'SZB' || zFamilyOf(link.targetNodeId) === 'SZB')
                ? { bridgeStyle: 'ikusi_szb' as const }
                : {}),
          physical: viewMode === 'physical',
          ...(sourceAnchor ? { sourceAnchor } : {}),
          ...(targetAnchor ? { targetAnchor } : {}),
          ...(conduit ? { conduit } : {}),
          ...(viewMode === 'physical' && isDistributionExit(link.sourceNodeId) ? { bareSource: true } : {}),
          ...(viewMode === 'physical' && isDistributionExit(link.targetNodeId) ? { bareTarget: true } : {}),
        },
      };
    });
  }, [
    roomGeometry,
    project.links,
    project.nodes,
    catalogMap,
    selectedEdgeId,
    simulation.wiringErrors,
    removeLink,
    viewMode,
    isRigidBridge,
    screwed,
  ]);

  const handleNodesChange = useCallback(
    (changes: NodeChange<CanvasFlowNode>[]) => {
      const positionUpdates: { id: string; position: { x: number; y: number } }[] = [];
      const dimensionUpdates: Record<string, { width: number; height: number }> = {};
      for (const ch of changes) {
        if ('id' in ch && isDecorNodeId(ch.id)) continue;
        if (ch.type === 'dimensions' && ch.dimensions) {
          const isRack = Boolean(catalogMap[project.nodes.find((n) => n.id === ch.id)?.modelId ?? '']?.rackSpec);
          dimensionUpdates[isRack ? ch.id : `${viewMode}:${ch.id}`] = {
            width: ch.dimensions.width,
            height: ch.dimensions.height,
          };
        } else if (ch.type === 'position' && ch.position) {
          const placed = project.nodes.find((n) => n.id === ch.id);
          if (placed?.mount) {
            // Mòdul muntat: només llisca pel carril; la posició es fixa en deixar-lo anar.
            if (viewMode === 'physical') setMountedDrag({ id: ch.id, x: ch.position.x });
            continue;
          }
          if (viewMode === 'schematic') {
            if (dragOriginRef.current[ch.id]) {
              setSchematicDrag({ id: ch.id, x: ch.position.x, y: ch.position.y });
            } else {
              positionUpdates.push({
                id: ch.id,
                position: schematicToPhysicalPosition(ch.position, project.nodes, catalogMap),
              });
            }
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
      if (Object.keys(dimensionUpdates).length > 0) {
        setMeasured((prev) => {
          const changed = Object.entries(dimensionUpdates).some(
            ([key, d]) => prev[key]?.width !== d.width || prev[key]?.height !== d.height,
          );
          return changed ? { ...prev, ...dimensionUpdates } : prev;
        });
      }
      if (positionUpdates.length > 0) {
        setNodesPositionsLive(positionUpdates);
      }
    },
    [
      onSelectNode,
      onSelectEdge,
      selectedNodeId,
      setNodesPositionsLive,
      project.nodes,
      viewMode,
      catalogMap,
    ],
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

  /** Posició absoluta al llenç (vista física) d'un node, tingui o no bastidor. */
  const absolutePositionOf = useCallback(
    (nodeId: string): { x: number; y: number } | null => {
      const node = project.nodes.find((n) => n.id === nodeId);
      if (!node) return null;
      if (node.mount) {
        const rack = project.nodes.find((n) => n.id === node.mount?.rackNodeId);
        const rackModel = rack ? catalogMap[rack.modelId] : undefined;
        if (rack && rackModel?.rackSpec) {
          const offset = slotOffsetPx(rackModel, node.mount.slot);
          return { x: rack.position.x + offset.x, y: rack.position.y + offset.y };
        }
      }
      return node.position;
    },
    [project.nodes, catalogMap],
  );

  /** Connector femella lliure més proper (radi de 22 px) a un punt del llenç (F o IEC segons la càrrega). */
  const findFreeLoadTarget = useCallback(
    (point: { x: number; y: number }, loadPort: PortSpec) => {
      let best: { nodeId: string; portId: string; dist: number } | null = null;
      for (const node of project.nodes) {
        const model = catalogMap[node.modelId];
        if (!model || model.rackSpec || model.subtype === 'load_75ohm') continue;
        const pos = absolutePositionOf(node.id);
        if (!pos) continue;
        const layout = getPhysicalLayout(model, node.settings);
        for (const port of model.ports) {
          if (!canAttachLoad(loadPort, port)) continue;
          const used = project.links.some(
            (l) =>
              (l.sourceNodeId === node.id && l.sourcePortId === port.id) ||
              (l.targetNodeId === node.id && l.targetPortId === port.id),
          );
          const anchor = layout.ports[port.id];
          if (used || !anchor) continue;
          const dist = Math.hypot(pos.x + anchor.x - point.x, pos.y + anchor.y - point.y);
          if (dist <= 22 && (!best || dist < best.dist)) {
            best = { nodeId: node.id, portId: port.id, dist };
          }
        }
      }
      return best;
    },
    [project.nodes, project.links, catalogMap, absolutePositionOf],
  );

  const handleNodeDragStart: OnNodeDrag<CanvasFlowNode> = useCallback(
    (_event, node) => {
      const placed = project.nodes.find((n) => n.id === node.id);
      dragOriginRef.current[node.id] = placed ? { ...placed.position } : { ...node.position };
    },
    [project.nodes],
  );

  const handleNodeDragStop: OnNodeDrag<CanvasFlowNode> = useCallback(
    (event, node) => {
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
      if (viewMode === 'schematic') {
        setSchematicDrag(null);
      }
      if (origin) {
        const finalPos =
          viewMode === 'schematic'
            ? schematicToPhysicalPosition(node.position, project.nodes, catalogMap)
            : node.position;
        commitNodeMove(node.id, origin, finalPos);
      }
      // Una càrrega de 75 Ω deixada anar sobre un connector F lliure s'hi rosca.
      const model = placed ? catalogMap[placed.modelId] : undefined;
      if (placed && model?.subtype === 'load_75ohm' && viewMode === 'physical') {
        const alreadyLinked = project.links.some(
          (l) => l.sourceNodeId === placed.id || l.targetNodeId === placed.id,
        );
        const loadPort = model.ports[0];
        const loadAnchor = loadPort ? getPhysicalLayout(model).ports[loadPort.id] : undefined;
        if (!alreadyLinked && loadPort && loadAnchor) {
          const pointer = 'changedTouches' in event ? event.changedTouches[0] : event;
          const tip = { x: node.position.x + loadAnchor.x, y: node.position.y + loadAnchor.y };
          let target = findFreeLoadTarget(tip, loadPort);
          if (!target && pointer) {
            const drop = screenToFlowPosition({ x: pointer.clientX, y: pointer.clientY });
            target = findFreeLoadTarget(drop, loadPort);
          }
          if (target) {
            const attempt = (src: [string, string], dst: [string, string]) =>
              addLink({
                sourceNodeId: src[0],
                sourcePortId: src[1],
                targetNodeId: dst[0],
                targetPortId: dst[1],
                linkType: 'direct_f',
              });
            let res = attempt([target.nodeId, target.portId], [placed.id, loadPort.id]);
            if (!res.ok) res = attempt([placed.id, loadPort.id], [target.nodeId, target.portId]);
            onSetWiringErrorBanner(res.ok ? null : (res.errorMessage ?? null));
          }
        }
      }
    },
    [
      commitNodeMove,
      moveToSlot,
      project.nodes,
      project.links,
      catalogMap,
      viewMode,
      findFreeLoadTarget,
      screenToFlowPosition,
      addLink,
      onSetWiringErrorBanner,
    ],
  );

  const handleDragOver = useCallback((event: React.DragEvent) => {
    if (event.dataTransfer.types.includes(CATALOG_DRAG_MIME)) {
      event.preventDefault();
      event.dataTransfer.dropEffect = 'copy';
    }
  }, []);

  const handleDrop = useCallback(
    (event: React.DragEvent) => {
      const modelId = event.dataTransfer.getData(CATALOG_DRAG_MIME);
      const model = modelId ? catalogMap[modelId] : undefined;
      if (!model) return;
      event.preventDefault();
      const p = screenToFlowPosition({ x: event.clientX, y: event.clientY });
      let preferred: { rackNodeId: string; slot: number } | undefined;
      if (model.rackMount) {
        for (const rack of project.nodes) {
          const rackModel = catalogMap[rack.modelId];
          if (rackModel?.rackSpec?.system !== model.rackMount.system) continue;
          const w = rackWidthPx(rackModel);
          const inside =
            p.x >= rack.position.x - 30 &&
            p.x <= rack.position.x + w + 30 &&
            p.y >= rack.position.y - 60 &&
            p.y <= rack.position.y + RACK_HEIGHT_PX + 60;
          if (!inside) continue;
          const halfModule = (model.rackMount.widthSlots * slotPitchPx(rackModel)) / 2;
          preferred = {
            rackNodeId: rack.id,
            slot: Math.max(0, nearestSlot(rackModel, p.x - rack.position.x - halfModule)),
          };
          break;
        }
      }
      const layout = getPhysicalLayout(model);
      const rawPosition = model.rackSpec
        ? { x: Math.round(p.x - 40), y: Math.round(p.y - 40) }
        : { x: Math.round(p.x - layout.width / 2), y: Math.round(p.y - layout.height / 2) };
      const position =
        viewMode === 'schematic' && !model.rackSpec && !preferred
          ? schematicToPhysicalPosition(rawPosition, project.nodes, catalogMap)
          : rawPosition;
      let autoDirectFTarget: { targetNodeId: string; targetPortId: string } | undefined;
      if (model.subtype === 'load_75ohm' && model.ports[0] && viewMode === 'physical') {
        const freeTarget = findFreeLoadTarget(p, model.ports[0]);
        if (freeTarget) {
          autoDirectFTarget = {
            targetNodeId: freeTarget.nodeId,
            targetPortId: freeTarget.portId,
          };
        }
      }
      const result = addEquipment(model.id, position, preferred, autoDirectFTarget);
      onAddEquipmentResult?.(result);
    },
    [
      catalogMap,
      screenToFlowPosition,
      project.nodes,
      addEquipment,
      onAddEquipmentResult,
      viewMode,
      findFreeLoadTarget,
    ],
  );

  const openContextMenu = useCallback(
    (event: React.MouseEvent | MouseEvent, target: { linkId?: string; nodeId?: string }) => {
      event.preventDefault();
      const rect = areaRef.current?.getBoundingClientRect();
      const rawX = event.clientX - (rect?.left ?? 0);
      const rawY = event.clientY - (rect?.top ?? 0);
      const x =
        rect && rect.width > 0
          ? Math.max(8, Math.min(Math.max(8, rect.width - 220), rawX))
          : rawX;
      const y =
        rect && rect.height > 0
          ? Math.max(8, Math.min(Math.max(8, rect.height - 140), rawY))
          : rawY;
      setContextMenu({
        x,
        y,
        ...target,
      });
    },
    [],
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

      if (!srcNode || !tgtNode || !srcPort || !tgtPort) return;

      const evaluated = evaluatePortPair(
        srcNode,
        srcPort,
        tgtNode,
        tgtPort,
        project.nodes,
        project.links,
        catalogMap,
        catalog,
        preferredLinkModel,
      );
      const res = addLink({
        sourceNodeId: evaluated.reversed ? tgtNode.id : srcNode.id,
        sourcePortId: evaluated.reversed ? tgtPort.id : srcPort.id,
        targetNodeId: evaluated.reversed ? srcNode.id : tgtNode.id,
        targetPortId: evaluated.reversed ? srcPort.id : tgtPort.id,
        linkType: evaluated.inferred.linkType,
        catalogModelId: evaluated.inferred.catalogModelId,
        lengthMeters: evaluated.inferred.lengthMeters,
      });

      if (!res.ok) {
        onSetWiringErrorBanner(res.errorMessage ?? 'Enllaç incompatible.');
      } else {
        onSetWiringErrorBanner(null);
      }
    },
    [project.nodes, project.links, catalogMap, catalog, preferredLinkModel, addLink, onSetWiringErrorBanner],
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

      <div
        className="rits-canvas-area"
        ref={areaRef}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        data-testid="rits-canvas-drop-zone"
      >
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
            setContextMenu(null);
          }}
          onEdgeContextMenu={(event, edge) => {
            onSelectEdge(edge.id);
            onSelectNode(null);
            openContextMenu(event, { linkId: edge.id });
          }}
          onNodeContextMenu={(event, node) => {
            if (isDecorNodeId(node.id)) return;
            onSelectNode(node.id);
            onSelectEdge(null);
            openContextMenu(event, { nodeId: node.id });
          }}
          onMoveStart={() => setContextMenu(null)}
          deleteKeyCode={['Delete', 'Backspace']}
          fitView
          fitViewOptions={{ padding: 0.14 }}
          minZoom={0.25}
          maxZoom={1.8}
          proOptions={{ hideAttribution: true }}
        >
          <Background variant={BackgroundVariant.Dots} gap={18} size={1} color="#cbd5e1" />
        </ReactFlow>
        {contextMenu && (
          <CanvasContextMenu
            menu={contextMenu}
            links={project.links}
            onClose={() => setContextMenu(null)}
            onFlipBridge={(linkId) => {
              flipZBridge(linkId);
              setContextMenu(null);
            }}
            onRemoveLink={(linkId) => {
              removeLink(linkId);
              onSelectEdge(null);
              setContextMenu(null);
            }}
            onRemoveNode={(nodeId) => {
              removeEquipment(nodeId);
              onSelectNode(null);
              setContextMenu(null);
            }}
          />
        )}
      </div>
    </div>
  );
};

const CanvasContextMenu: React.FC<{
  menu: ContextMenuState;
  links: { id: string; linkType: LinkType }[];
  onClose: () => void;
  onFlipBridge: (linkId: string) => void;
  onRemoveLink: (linkId: string) => void;
  onRemoveNode: (nodeId: string) => void;
}> = ({ menu, links, onClose, onFlipBridge, onRemoveLink, onRemoveNode }) => {
  const { t } = useTranslation();
  const link = menu.linkId ? links.find((l) => l.id === menu.linkId) : undefined;
  const firstRef = useRef<HTMLButtonElement>(null);
  React.useEffect(() => {
    firstRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div
      className="canvas-context-menu"
      role="menu"
      style={{ left: menu.x, top: menu.y }}
      data-testid="canvas-context-menu"
      onContextMenu={(e) => e.preventDefault()}
    >
      {link?.linkType === 'bridge_z' && (
        <button
          ref={firstRef}
          type="button"
          role="menuitem"
          onClick={() => onFlipBridge(link.id)}
          data-testid="ctx-flip-bridge"
        >
          ⟲ {t('contextMenu.flipBridge')}
        </button>
      )}
      {link && (
        <button
          ref={link.linkType === 'bridge_z' ? undefined : firstRef}
          type="button"
          role="menuitem"
          onClick={() => onRemoveLink(link.id)}
          data-testid="ctx-delete-link"
        >
          {t('contextMenu.removeLink')}
        </button>
      )}
      {menu.nodeId && (
        <button
          ref={firstRef}
          type="button"
          role="menuitem"
          onClick={() => onRemoveNode(menu.nodeId as string)}
          data-testid="ctx-delete-node"
        >
          {t('contextMenu.removeNode')}
        </button>
      )}
      <button type="button" role="menuitem" className="ctx-cancel" onClick={onClose}>
        {t('contextMenu.cancel')}
      </button>
    </div>
  );
};
