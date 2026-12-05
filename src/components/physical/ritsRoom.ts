import type { CatalogEquipmentModel, PlacedNode } from '../../contracts';
import { RACK_HEIGHT_PX, rackWidthPx } from '../../domain/rack/rackLayout';
import { getPhysicalLayout } from './physicalLayout';

type CatalogMap = Record<string, CatalogEquipmentModel>;

/**
 * Geometria del recinte RITS a la vista física (coordenades absolutes del llenç).
 *
 * El recinte s'ajusta automàticament al voltant dels equips de capçalera. Les antenes
 * queden fora, a l'exterior (coberta), i els seus cables hi entren per la canalització
 * d'enllaç superior: un tub corrugat que baixa fins a un passamurs de la paret superior.
 * La sortida cap a la xarxa de distribució travessa la paret inferior.
 */
export interface RitsRoomGeometry {
  left: number;
  top: number;
  right: number;
  bottom: number;
  /** Gruix de la paret (px). */
  wall: number;
  /** Eix vertical de la canalització d'enllaç superior i del passamurs. */
  conduitX: number;
  /** Amplada exterior del tub corrugat. */
  conduitWidth: number;
  /** Boca superior del tub corrugat (exterior). */
  conduitTop: number;
  /** Punt on el cable surt del passamurs, ja dins del recinte. */
  passThroughBottom: number;
}

export const RITS_ROOM_WALL_PX = 14;
const ROOM_PADDING_PX = 36;
/** Marge superior més gran: els rètols dels equips queden per sobre dels nodes. */
const ROOM_PADDING_TOP_PX = 58;
const CONDUIT_HEIGHT_PX = 110;
const CONDUIT_WIDTH_PX = 40;
/** La paret inferior travessa la sortida corrugada a aquesta alçada del node. */
export const RITS_OUTPUT_WALL_Y = 66;

export function isAntennaModelFamily(family: string | undefined): boolean {
  return family === 'antenna_uhf';
}

export function computeRitsRoomGeometry(
  nodes: PlacedNode[],
  catalogMap: CatalogMap,
  measured: Record<string, { width: number; height: number }>,
  hiddenNodeIds: Set<string>,
): RitsRoomGeometry | null {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let outputBottom = -Infinity;
  for (const node of nodes) {
    const model = catalogMap[node.modelId];
    if (!model || hiddenNodeIds.has(node.id) || node.mount) continue;
    if (isAntennaModelFamily(model.family)) continue;
    let width: number;
    let height: number;
    if (model.rackSpec) {
      width = measured[node.id]?.width ?? rackWidthPx(model);
      height = measured[node.id]?.height ?? RACK_HEIGHT_PX;
    } else {
      const layout = getPhysicalLayout(model, node.settings);
      width = measured[`physical:${node.id}`]?.width ?? layout.width;
      height = measured[`physical:${node.id}`]?.height ?? layout.height + 28;
    }
    minX = Math.min(minX, node.position.x);
    minY = Math.min(minY, node.position.y);
    maxX = Math.max(maxX, node.position.x + width);
    if (model.family === 'distribution_exit') {
      // Només la boca de la sortida queda dins: el tub travessa la paret inferior.
      outputBottom = Math.max(outputBottom, node.position.y + RITS_OUTPUT_WALL_Y);
    } else {
      maxY = Math.max(maxY, node.position.y + height);
    }
  }
  if (!Number.isFinite(minX)) return null;

  const wall = RITS_ROOM_WALL_PX;
  const left = minX - ROOM_PADDING_PX - wall;
  const top = minY - ROOM_PADDING_TOP_PX - wall;
  const right = maxX + ROOM_PADDING_PX + wall;
  const contentBottom = Number.isFinite(maxY) ? maxY + ROOM_PADDING_PX + wall : -Infinity;
  const bottom = Number.isFinite(outputBottom)
    ? Math.max(outputBottom + wall / 2, Number.isFinite(maxY) ? maxY + 12 : -Infinity)
    : contentBottom;
  const conduitX = left + wall + 70;
  return {
    left,
    top,
    right,
    bottom: Math.max(bottom, top + 2 * wall + 40),
    wall,
    conduitX,
    conduitWidth: CONDUIT_WIDTH_PX,
    conduitTop: top - CONDUIT_HEIGHT_PX,
    passThroughBottom: top + wall + 14,
  };
}

/**
 * Desplaçament horitzontal de cada cable dins el tub (els cables van en paral·lel, sense
 * creuar-se, ordenats segons la posició de l'antena).
 */
export function conduitLaneOffsets(count: number, conduitWidth: number): number[] {
  if (count <= 0) return [];
  const usable = conduitWidth - 14;
  const spacing = count > 1 ? Math.min(9, usable / (count - 1)) : 0;
  return Array.from({ length: count }, (_, i) => (i - (count - 1) / 2) * spacing);
}
