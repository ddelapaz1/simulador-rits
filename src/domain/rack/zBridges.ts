import type { CatalogEquipmentModel, PlacedLink, PlacedNode } from '../../contracts';
import { areMountedAdjacent, zBusOf, zBusRow } from './rackLayout';

type CatalogMap = Record<string, CatalogEquipmentModel>;

export interface ZBridgeFlipResult {
  ok: boolean;
  /** Nodes amb el bus intercanviat després del gir. */
  nodes?: PlacedNode[];
  /** Mòduls afectats (tota la cadena de ponts del mateix bus). */
  affectedNodeIds?: string[];
  bus?: 'in' | 'out';
  errorMessage?: string;
}

/**
 * Gira un pont Z (passa d'una diagonal a l'altra).
 *
 * Els ponts Z de mida fixa d'un mateix bus formen una cadena: si un mòdul té ponts a
 * banda i banda, l'un fa servir el connector superior i l'altre l'inferior, de manera
 * que tots els ponts de la cadena tenen sempre la mateixa orientació. Per això girar-ne
 * un gira tota la cadena: s'intercanvien físicament els connectors A/B del bus de tots
 * els mòduls enllaçats. El sentit lògic del senyal no canvia; els cables o càrregues dels
 * extrems passen a l'altre connector del mòdul.
 */
export function flipZBridgeChain(
  nodes: PlacedNode[],
  links: PlacedLink[],
  linkId: string,
  catalogMap: CatalogMap,
): ZBridgeFlipResult {
  const link = links.find((l) => l.id === linkId);
  if (!link || link.linkType !== 'bridge_z') {
    return { ok: false, errorMessage: 'Només es poden girar els ponts Z.' };
  }
  const bus = zBusOf(link.sourcePortId);
  if (!bus || zBusOf(link.targetPortId) !== bus) {
    return { ok: false, errorMessage: 'El pont Z no uneix dos connectors del mateix bus.' };
  }

  const adj = new Map<string, string[]>();
  const addAdj = (a: string, b: string) => {
    const list = adj.get(a);
    if (list) list.push(b);
    else adj.set(a, [b]);
  };
  for (const l of links) {
    if (l.linkType !== 'bridge_z' || zBusOf(l.sourcePortId) !== bus || zBusOf(l.targetPortId) !== bus) {
      continue;
    }
    addAdj(l.sourceNodeId, l.targetNodeId);
    addAdj(l.targetNodeId, l.sourceNodeId);
  }

  const chain = new Set<string>([link.sourceNodeId, link.targetNodeId]);
  const queue = [link.sourceNodeId, link.targetNodeId];
  let head = 0;
  while (head < queue.length) {
    const current = queue[head++];
    for (const other of adj.get(current) ?? []) {
      if (!chain.has(other)) {
        chain.add(other);
        queue.push(other);
      }
    }
  }

  const key = bus === 'in' ? 'zInSwapped' : 'zOutSwapped';
  const nextNodes = nodes.map((n) => {
    if (!chain.has(n.id) || !catalogMap[n.modelId]) return n;
    const settings = { ...n.settings };
    if (settings[key]) delete settings[key];
    else settings[key] = true;
    return { ...n, settings };
  });
  return { ok: true, nodes: nextNodes, affectedNodeIds: [...chain], bus };
}

/**
 * Orienta automàticament un mòdul encara lliure al bus Z quan s'enllaça a una cadena
 * que ja té el pont Z girat (`zInSwapped` o `zOutSwapped`), evitant que quedi bloquejat
 * per una col·lisió horitzontal en diagonal.
 */
export function alignFreeNodeForZBridge(
  nodes: PlacedNode[],
  links: PlacedLink[],
  candidate: {
    sourceNodeId: string;
    sourcePortId: string;
    targetNodeId: string;
    targetPortId: string;
    linkType: string;
  },
  catalogMap: CatalogMap,
): PlacedNode[] | null {
  if (candidate.linkType !== 'bridge_z') return null;
  const bus = zBusOf(candidate.sourcePortId);
  if (!bus || zBusOf(candidate.targetPortId) !== bus) return null;

  const srcNode = nodes.find((n) => n.id === candidate.sourceNodeId);
  const tgtNode = nodes.find((n) => n.id === candidate.targetNodeId);
  if (!srcNode || !tgtNode || !areMountedAdjacent(srcNode, tgtNode, catalogMap)) return null;

  const srcRow = zBusRow(candidate.sourcePortId, srcNode.settings);
  const dstRow = zBusRow(candidate.targetPortId, tgtNode.settings);
  if (srcRow === null || dstRow === null || srcRow !== dstRow) return null;

  const hasBridgeOnBus = (nodeId: string) =>
    links.some(
      (l) =>
        l.linkType === 'bridge_z' &&
        zBusOf(l.sourcePortId) === bus &&
        zBusOf(l.targetPortId) === bus &&
        (l.sourceNodeId === nodeId || l.targetNodeId === nodeId),
    );
  const hasAnyBusLink = (nodeId: string) =>
    links.some(
      (l) =>
        (l.sourceNodeId === nodeId && zBusOf(l.sourcePortId) === bus) ||
        (l.targetNodeId === nodeId && zBusOf(l.targetPortId) === bus),
    );

  let nodeToFlipId: string | null = null;
  if (hasBridgeOnBus(srcNode.id) && !hasAnyBusLink(tgtNode.id)) {
    nodeToFlipId = tgtNode.id;
  } else if (hasBridgeOnBus(tgtNode.id) && !hasAnyBusLink(srcNode.id)) {
    nodeToFlipId = srcNode.id;
  }

  if (!nodeToFlipId) return null;

  const key = bus === 'in' ? 'zInSwapped' : 'zOutSwapped';
  return nodes.map((n) => {
    if (n.id !== nodeToFlipId || !catalogMap[n.modelId]) return n;
    const settings = { ...n.settings };
    if (settings[key]) delete settings[key];
    else settings[key] = true;
    return { ...n, settings };
  });
}
