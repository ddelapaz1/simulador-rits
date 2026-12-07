import type { CatalogEquipmentModel, PlacedNode } from '../../contracts';

type CatalogMap = Record<string, CatalogEquipmentModel>;

/**
 * Geometria del recinte RITS a la vista física (coordenades absolutes del llenç).
 *
 * El recinte té una mida fixa àmplia per allotjar una capçalera monocanal completa
 * (bastidor de 16 posicions), dos amplificadors externs de FI (p. ex. Televés 5363)
 * i el mesclador/repartidor de sortida cap als dos cables de la xarxa de distribució
 * (p. ex. Televés 740710). Les antenes queden fora, a l'exterior (coberta), i els seus
 * cables hi entren per la canalització d'enllaç superior; la sortida cap a la xarxa de
 * distribució travessa la paret inferior.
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
const CONDUIT_HEIGHT_PX = 110;
const CONDUIT_WIDTH_PX = 48;
/** La paret inferior travessa la sortida corrugada a aquesta alçada del node. */
export const RITS_OUTPUT_WALL_Y = 66;

/** Límits fixos del recinte RITS (1320 × 772 px; interior útil 1292 × 744 px). */
export const RITS_ROOM_FIXED_BOUNDS = {
  left: 120,
  top: -12,
  right: 1440,
  bottom: 760,
} as const;

/** Posició Y recomanada del node de sortida RITS perquè el tub travessi la paret inferior. */
export const RITS_FIXED_OUTPUT_Y =
  RITS_ROOM_FIXED_BOUNDS.bottom - RITS_ROOM_WALL_PX / 2 - RITS_OUTPUT_WALL_Y;

export function isAntennaModelFamily(family: string | undefined): boolean {
  return family === 'antenna';
}

export function getFixedRitsRoomGeometry(): RitsRoomGeometry {
  const wall = RITS_ROOM_WALL_PX;
  const { left, top, right, bottom } = RITS_ROOM_FIXED_BOUNDS;
  const conduitX = left + wall + 66;
  return {
    left,
    top,
    right,
    bottom,
    wall,
    conduitX,
    conduitWidth: CONDUIT_WIDTH_PX,
    conduitTop: top - CONDUIT_HEIGHT_PX,
    passThroughBottom: top + wall + 14,
  };
}

export function computeRitsRoomGeometry(
  _nodes?: PlacedNode[],
  _catalogMap?: CatalogMap,
  _measured?: Record<string, { width: number; height: number }>,
  _hiddenNodeIds?: Set<string>,
): RitsRoomGeometry {
  return getFixedRitsRoomGeometry();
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
