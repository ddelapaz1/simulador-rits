import type { CatalogEquipmentModel, PlacedLink, PlacedNode } from '../../contracts';
import { zBusOf } from './rackLayout';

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

  const chain = new Set<string>([link.sourceNodeId, link.targetNodeId]);
  const queue = [link.sourceNodeId, link.targetNodeId];
  while (queue.length > 0) {
    const current = queue.shift() as string;
    for (const l of links) {
      if (l.linkType !== 'bridge_z' || zBusOf(l.sourcePortId) !== bus || zBusOf(l.targetPortId) !== bus) {
        continue;
      }
      const other =
        l.sourceNodeId === current ? l.targetNodeId : l.targetNodeId === current ? l.sourceNodeId : null;
      if (other && !chain.has(other)) {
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
