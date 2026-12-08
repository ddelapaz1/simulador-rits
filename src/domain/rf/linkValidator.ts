import type {
  CatalogEquipmentModel,
  LinkInput,
  LinkValidationResult,
  PlacedLink,
  PlacedNode,
  PortDirection,
  PortSpec,
} from '../../contracts';
import { areMountedAdjacent, zBusRow } from '../rack/rackLayout';

export interface ValidateLinkParams {
  candidate: LinkInput;
  nodes: PlacedNode[];
  existingLinks: PlacedLink[];
  catalogMap: Record<string, CatalogEquipmentModel>;
}

const VALID_SIGNAL_SOURCES: ReadonlySet<PortDirection> = new Set(['out', 'loop_out', 'bidirectional']);
const VALID_SIGNAL_TARGETS: ReadonlySet<PortDirection> = new Set(['in', 'mix_in', 'bidirectional']);
const TERMINABLE_DIRECTIONS: ReadonlySet<PortDirection> = new Set([
  'in',
  'loop_out',
  'mix_in',
  'out',
  'bidirectional',
]);

function isLoadModel(model: CatalogEquipmentModel | undefined): boolean {
  return model?.subtype === 'load_75ohm';
}

function areDirectionsCompatible(
  sourcePort: PortSpec,
  targetPort: PortSpec,
  sourceModel: CatalogEquipmentModel,
  targetModel: CatalogEquipmentModel,
  linkType: LinkInput['linkType'],
): boolean {
  if (linkType === 'dc_power') {
    // L'alimentació CC no té sentit de senyal: només es rebutgen dues sortides de font
    // (fonts en paral·lel) o dues entrades pures sense pas.
    const dirs = [sourcePort.direction, targetPort.direction];
    if (dirs.every((d) => d === 'out')) return false;
    if (dirs.every((d) => d === 'in')) return false;
    return dirs.every((d) => d === 'out' || d === 'in' || d === 'bidirectional');
  }

  // 75 Ω terminators use bidirectional ports and can terminate loop_out, mix_in, or unused outputs.
  const srcIsLoad = isLoadModel(sourceModel);
  const dstIsLoad = isLoadModel(targetModel);
  if (srcIsLoad || dstIsLoad) {
    if (srcIsLoad && dstIsLoad) return false;
    const otherPort = srcIsLoad ? targetPort : sourcePort;
    const loadPort = srcIsLoad ? sourcePort : targetPort;
    return loadPort.direction === 'bidirectional' && TERMINABLE_DIRECTIONS.has(otherPort.direction);
  }

  return VALID_SIGNAL_SOURCES.has(sourcePort.direction) && VALID_SIGNAL_TARGETS.has(targetPort.direction);
}

/**
 * Returns internal port-to-port forward edges inside a single equipment node so
 * true RF feedback loops are detected while independent input/output buses remain DAGs.
 */
export function getInternalRfPortEdges(model: CatalogEquipmentModel): [string, string][] {
  if (model.family === 'monocanal') {
    const hasInA = model.ports.some((p) => p.id === 'rf_in_a');
    const hasInB = model.ports.some((p) => p.id === 'rf_in_b');
    const hasOutA = model.ports.some((p) => p.id === 'rf_out_a');
    const hasOutB = model.ports.some((p) => p.id === 'rf_out_b');
    const edges: [string, string][] = [];
    if (hasInA && hasInB) edges.push(['rf_in_a', 'rf_in_b']);
    if (hasInA && hasOutB) edges.push(['rf_in_a', 'rf_out_b']);
    if (hasOutA && hasOutB) edges.push(['rf_out_a', 'rf_out_b']);
    return edges;
  }

  if (model.subtype === 'mixer_matv_sat') {
    const existing = new Set(model.ports.map((p) => p.id));
    const pairs: [string, string][] = [
      ['rf_in_terr', 'rf_out_1'],
      ['rf_in_terr', 'rf_out_2'],
      ['rf_in_sat1', 'rf_out_1'],
      ['rf_in_sat2', 'rf_out_2'],
    ];
    return pairs.filter(([a, b]) => existing.has(a) && existing.has(b));
  }

  const rfInPorts = model.ports.filter((p) => p.role === 'rf' && (p.direction === 'in' || p.direction === 'mix_in'));
  const rfOutPorts = model.ports.filter((p) => p.role === 'rf' && (p.direction === 'out' || p.direction === 'loop_out'));
  const edges: [string, string][] = [];
  for (const inPort of rfInPorts) {
    for (const outPort of rfOutPorts) {
      edges.push([inPort.id, outPort.id]);
    }
  }
  return edges;
}

function portKey(nodeId: string, portId: string): string {
  return `${nodeId}:${portId}`;
}

/**
 * Checks whether adding `candidate` to `existingLinks` creates a directed RF cycle.
 */
export function hasRfCycle(
  nodes: PlacedNode[],
  links: LinkInput[],
  catalogMap: Record<string, CatalogEquipmentModel>,
): boolean {
  const adjacency = new Map<string, string[]>();
  const addEdge = (from: string, to: string) => {
    const list = adjacency.get(from);
    if (list) list.push(to);
    else adjacency.set(from, [to]);
  };

  const nodeMap = new Map(nodes.map((n) => [n.id, n]));

  for (const node of nodes) {
    const model = catalogMap[node.modelId];
    if (!model) continue;
    for (const [fromPort, toPort] of getInternalRfPortEdges(model)) {
      addEdge(portKey(node.id, fromPort), portKey(node.id, toPort));
    }
  }

  for (const link of links) {
    if (link.linkType === 'dc_power') continue;
    const srcNode = nodeMap.get(link.sourceNodeId);
    const dstNode = nodeMap.get(link.targetNodeId);
    const srcModel = srcNode ? catalogMap[srcNode.modelId] : undefined;
    const dstModel = dstNode ? catalogMap[dstNode.modelId] : undefined;
    if (isLoadModel(srcModel) || isLoadModel(dstModel)) continue;
    addEdge(portKey(link.sourceNodeId, link.sourcePortId), portKey(link.targetNodeId, link.targetPortId));
  }

  // Standard 3-color DFS cycle detection (0 = unvisited, 1 = visiting, 2 = visited).
  const state = new Map<string, 0 | 1 | 2>();
  const dfs = (u: string): boolean => {
    state.set(u, 1);
    for (const v of adjacency.get(u) ?? []) {
      const s = state.get(v) ?? 0;
      if (s === 1) return true;
      if (s === 0 && dfs(v)) return true;
    }
    state.set(u, 2);
    return false;
  };

  for (const nodeKey of adjacency.keys()) {
    if ((state.get(nodeKey) ?? 0) === 0 && dfs(nodeKey)) {
      return true;
    }
  }
  return false;
}

/**
 * Validates a proposed connection against physical connector, electrical role,
 * directionality, Z-bridge family, port capacity, and RF cycle rules.
 */
export function validateLink({
  candidate,
  nodes,
  existingLinks,
  catalogMap,
}: ValidateLinkParams): LinkValidationResult {
  if (candidate.sourceNodeId === candidate.targetNodeId) {
    return {
      valid: false,
      errorCode: 'self_loop',
      messageCa: 'No es pot connectar un equip amb si mateix.',
    };
  }

  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  const sourceNode = nodeMap.get(candidate.sourceNodeId);
  const targetNode = nodeMap.get(candidate.targetNodeId);
  if (!sourceNode || !targetNode) {
    return {
      valid: false,
      errorCode: 'incompatible_connector_or_z',
      messageCa: "No s'ha trobat algun dels equips de l'enllaç.",
    };
  }

  const sourceModel = catalogMap[sourceNode.modelId];
  const targetModel = catalogMap[targetNode.modelId];
  if (!sourceModel || !targetModel) {
    return {
      valid: false,
      errorCode: 'incompatible_connector_or_z',
      messageCa: "No s'ha trobat el model de catàleg d'algun equip.",
    };
  }

  const sourcePort = sourceModel.ports.find((p) => p.id === candidate.sourcePortId);
  const targetPort = targetModel.ports.find((p) => p.id === candidate.targetPortId);
  if (!sourcePort || !targetPort) {
    return {
      valid: false,
      errorCode: 'incompatible_connector_or_z',
      messageCa: 'El port seleccionat no existeix en aquest equip.',
    };
  }

  // 1. RF vs DC cross-connection check
  if (
    sourcePort.role !== targetPort.role ||
    (candidate.linkType === 'dc_power' && sourcePort.role !== 'dc_power') ||
    (candidate.linkType !== 'dc_power' && sourcePort.role === 'dc_power')
  ) {
    return {
      valid: false,
      errorCode: 'rf_dc_cross',
      messageCa: "No es pot barrejar un port de senyal RF amb un port d'alimentació CC.",
    };
  }

  // 2. Port direction compatibility
  if (!areDirectionsCompatible(sourcePort, targetPort, sourceModel, targetModel, candidate.linkType)) {
    return {
      valid: false,
      errorCode: 'direction_mismatch',
      messageCa: `Sentit de connexió incompatible (${sourcePort.direction} → ${targetPort.direction}).`,
    };
  }

  // 3. Link type, connector, and Z-bridge family compatibility
  if (
    !sourcePort.acceptedLinkTypes.includes(candidate.linkType) ||
    !targetPort.acceptedLinkTypes.includes(candidate.linkType)
  ) {
    return {
      valid: false,
      errorCode: 'incompatible_connector_or_z',
      messageCa: `El tipus d'enllaç "${candidate.linkType}" no és compatible amb aquests ports.`,
    };
  }

  if (candidate.linkType === 'direct_f') {
    if (sourcePort.connector === 'F_male' && targetPort.connector === 'F_male') {
      return {
        valid: false,
        errorCode: 'incompatible_connector_or_z',
        messageCa: 'Dos connectors F mascle no es poden acoblar directament.',
      };
    }
    const loadPort = isLoadModel(sourceModel) ? sourcePort : isLoadModel(targetModel) ? targetPort : null;
    const hostPort = loadPort === sourcePort ? targetPort : loadPort ? sourcePort : null;
    if (loadPort && hostPort) {
      const iecLoad = loadPort.connector === 'IEC_male';
      const required = iecLoad ? 'IEC_female' : 'F_female';
      if (hostPort.connector !== required) {
        return {
          valid: false,
          errorCode: 'incompatible_connector_or_z',
          messageCa: iecLoad
            ? 'La càrrega de 75 Ω IEC (mascle) només encaixa en un port IEC femella.'
            : hostPort.connector === 'IEC_female'
              ? 'Aquest port és IEC (9,5 mm), no F: cal una càrrega de 75 Ω IEC.'
              : 'La càrrega de 75 Ω (F mascle) requereix un port F femella.',
        };
      }
    } else if (sourcePort.connector.startsWith('IEC') || targetPort.connector.startsWith('IEC')) {
      return {
        valid: false,
        errorCode: 'incompatible_connector_or_z',
        messageCa: 'Un connector IEC no es pot acoblar directament a un connector F.',
      };
    }
  }

  if (candidate.linkType === 'bridge_z') {
    if (!sourcePort.zBridgeFamily || !targetPort.zBridgeFamily) {
      return {
        valid: false,
        errorCode: 'incompatible_connector_or_z',
        messageCa: 'Un dels ports no disposa de família de pont Z compatible.',
      };
    }
    if (sourcePort.zBridgeFamily !== targetPort.zBridgeFamily) {
      return {
        valid: false,
        errorCode: 'incompatible_connector_or_z',
        messageCa: `Pont Z incompatible (${sourcePort.zBridgeFamily} vs ${targetPort.zBridgeFamily}).`,
      };
    }
    if (candidate.catalogModelId) {
      const bridgeModel = catalogMap[candidate.catalogModelId];
      if (
        !bridgeModel ||
        bridgeModel.subtype !== 'bridge_z' ||
        bridgeModel.rfSpecs.zBridgeFamily !== sourcePort.zBridgeFamily
      ) {
        return {
          valid: false,
          errorCode: 'incompatible_connector_or_z',
          messageCa: `El pont Z seleccionat no correspon a la família ${sourcePort.zBridgeFamily}.`,
        };
      }
    }
  }

  // 3b. Encaix mecànic: ponts Z rígids i ponts d'alimentació entre mòduls contigus
  if (candidate.linkType === 'bridge_z') {
    const group = (portId: string) => (portId.startsWith('rf_in') ? 'in' : portId.startsWith('rf_out') ? 'out' : portId);
    if (group(sourcePort.id) !== group(targetPort.id)) {
      return {
        valid: false,
        errorCode: 'incompatible_connector_or_z',
        messageCa:
          "Un pont Z uneix el bus d'entrada amb el bus d'entrada (o la sortida amb la sortida) de mòduls veïns, no l'entrada amb la sortida.",
      };
    }
    if (!areMountedAdjacent(sourceNode, targetNode, catalogMap)) {
      return {
        valid: false,
        errorCode: 'not_adjacent',
        messageCa:
          'El pont Z és rígid i de mida fixa: només encaixa entre dos mòduls muntats un al costat de l’altre al mateix bastidor.',
      };
    }
    const srcRow = zBusRow(sourcePort.id, sourceNode.settings);
    const dstRow = zBusRow(targetPort.id, targetNode.settings);
    if (srcRow !== null && dstRow !== null && srcRow === dstRow) {
      return {
        valid: false,
        errorCode: 'not_adjacent',
        messageCa:
          'El pont Z de mida fixa va en diagonal: ha d’unir el connector superior d’un mòdul amb l’inferior del contigu (o gira el pont amb el botó dret).',
      };
    }
  }

  if (candidate.linkType === 'dc_power') {
    const srcIsPsu = sourceModel.subtype === 'power_supply';
    const dstIsPsu = targetModel.subtype === 'power_supply';
    const bothMounted = Boolean(sourceNode.mount && targetNode.mount);
    if (bothMounted && !areMountedAdjacent(sourceNode, targetNode, catalogMap)) {
      return {
        valid: false,
        errorCode: 'not_adjacent',
        messageCa:
          "El pont d'alimentació només encaixa entre equips contigus del bastidor: l'alimentació passa de mòdul a mòdul.",
      };
    }
    if (!bothMounted && !srcIsPsu && !dstIsPsu) {
      return {
        valid: false,
        errorCode: 'not_adjacent',
        messageCa:
          "Entre dos mòduls l'alimentació es transmet amb un pont d'alimentació, i només si estan muntats l'un al costat de l'altre.",
      };
    }
  }

  // 4. Port occupancy check
  const otherLinks = existingLinks.filter((l) => l.id !== candidate.id);
  const srcCount = otherLinks.filter(
    (l) =>
      (l.sourceNodeId === candidate.sourceNodeId && l.sourcePortId === candidate.sourcePortId) ||
      (l.targetNodeId === candidate.sourceNodeId && l.targetPortId === candidate.sourcePortId),
  ).length;
  if (srcCount >= sourcePort.maxConnections) {
    return {
      valid: false,
      errorCode: 'port_occupied',
      messageCa: `El port d'origen "${sourcePort.labelCa}" ja està ocupat.`,
    };
  }

  const dstCount = otherLinks.filter(
    (l) =>
      (l.sourceNodeId === candidate.targetNodeId && l.sourcePortId === candidate.targetPortId) ||
      (l.targetNodeId === candidate.targetNodeId && l.targetPortId === candidate.targetPortId),
  ).length;
  if (dstCount >= targetPort.maxConnections) {
    return {
      valid: false,
      errorCode: 'port_occupied',
      messageCa: `El port de destinació "${targetPort.labelCa}" ja està ocupat.`,
    };
  }

  // 5. Directed RF cycle check
  if (candidate.linkType !== 'dc_power') {
    const withCandidate: LinkInput[] = [...otherLinks, candidate];
    if (hasRfCycle(nodes, withCandidate, catalogMap)) {
      return {
        valid: false,
        errorCode: 'rf_loop',
        messageCa: "Aquesta connexió crea un bucle tancat d'RF no permès.",
      };
    }
  }

  return { valid: true };
}
