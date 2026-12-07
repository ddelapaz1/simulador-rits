import type { CatalogEquipmentModel, NodeSettings, PlacedNode, RackSystem } from '../../contracts';

/**
 * Geometria i regles mecàniques del bastidor (suport amb carril).
 *
 * - Els mòduls amb `rackMount` només poden existir muntats en un bastidor del
 *   mateix sistema i ocupen `widthSlots` posicions contigües.
 * - Dos equips són contigus quan la darrera posició de l'un toca la primera de
 *   l'altre al mateix bastidor: només així hi encaixen els ponts Z rígids i els
 *   ponts d'alimentació.
 * - La posició absoluta al llenç dels equips muntats es deriva del bastidor
 *   (1,5 px/mm, igual que la vista física).
 */

export const PX_PER_MM = 1.5;
/** Marge lateral del bastidor abans de la primera posició (px). */
export const RACK_MARGIN_X_PX = 12;
/** Alçada del node bastidor a la vista física (px): la d'un mòdul T.12 (198 mm). */
export const RACK_HEIGHT_PX = 300;

type CatalogMap = Record<string, CatalogEquipmentModel>;

export function isRackModel(model: CatalogEquipmentModel | undefined): boolean {
  return Boolean(model?.rackSpec);
}

export function slotPitchPx(rackModel: CatalogEquipmentModel): number {
  return (rackModel.rackSpec?.slotPitchMm ?? 35) * PX_PER_MM;
}

export function rackWidthPx(rackModel: CatalogEquipmentModel): number {
  const slots = rackModel.rackSpec?.slots ?? 0;
  return Math.round(RACK_MARGIN_X_PX * 2 + slots * slotPitchPx(rackModel));
}

/** Desplaçament (relatiu al bastidor) de la posició `slot`. */
export function slotOffsetPx(rackModel: CatalogEquipmentModel, slot: number): { x: number; y: number } {
  return { x: Math.round(RACK_MARGIN_X_PX + slot * slotPitchPx(rackModel)), y: 0 };
}

/** Converteix un desplaçament X relatiu al bastidor en la posició més propera. */
export function nearestSlot(rackModel: CatalogEquipmentModel, relativeX: number): number {
  return Math.round((relativeX - RACK_MARGIN_X_PX) / slotPitchPx(rackModel));
}

export function mountWidth(model: CatalogEquipmentModel | undefined): number {
  return model?.rackMount?.widthSlots ?? 1;
}

/** Posicions ocupades d'un bastidor → id del node que les ocupa. */
export function occupiedSlots(
  rackNodeId: string,
  nodes: PlacedNode[],
  catalogMap: CatalogMap,
  excludeNodeId?: string,
): Map<number, string> {
  const occupied = new Map<number, string>();
  for (const node of nodes) {
    if (node.id === excludeNodeId || node.mount?.rackNodeId !== rackNodeId) continue;
    const width = mountWidth(catalogMap[node.modelId]);
    for (let i = 0; i < width; i += 1) {
      occupied.set(node.mount.slot + i, node.id);
    }
  }
  return occupied;
}

export function canMountAt(
  rackNode: PlacedNode,
  model: CatalogEquipmentModel,
  slot: number,
  nodes: PlacedNode[],
  catalogMap: CatalogMap,
  excludeNodeId?: string,
): boolean {
  const rackModel = catalogMap[rackNode.modelId];
  const spec = rackModel?.rackSpec;
  if (!spec || !model.rackMount || model.rackMount.system !== spec.system) return false;
  const width = model.rackMount.widthSlots;
  if (slot < 0 || slot + width > spec.slots) return false;
  const occupied = occupiedSlots(rackNode.id, nodes, catalogMap, excludeNodeId);
  for (let i = 0; i < width; i += 1) {
    if (occupied.has(slot + i)) return false;
  }
  return true;
}

/** Primer bastidor compatible amb posicions lliures contigües (d'esquerra a dreta). */
export function findFirstFreeMount(
  model: CatalogEquipmentModel,
  nodes: PlacedNode[],
  catalogMap: CatalogMap,
): { rackNodeId: string; slot: number } | null {
  if (!model.rackMount) return null;
  for (const rackNode of nodes) {
    const spec = catalogMap[rackNode.modelId]?.rackSpec;
    if (!spec || spec.system !== model.rackMount.system) continue;
    for (let slot = 0; slot + model.rackMount.widthSlots <= spec.slots; slot += 1) {
      if (canMountAt(rackNode, model, slot, nodes, catalogMap)) {
        return { rackNodeId: rackNode.id, slot };
      }
    }
  }
  return null;
}

/** Posició lliure més propera a la indicada (per deixar anar un mòdul sobre el bastidor). */
export function findNearestFreeMount(
  model: CatalogEquipmentModel,
  nodes: PlacedNode[],
  catalogMap: CatalogMap,
  preferred?: { rackNodeId: string; slot: number },
): { rackNodeId: string; slot: number } | null {
  if (!preferred || !model.rackMount) return null;
  const rackNode = nodes.find((n) => n.id === preferred.rackNodeId);
  const spec = rackNode ? catalogMap[rackNode.modelId]?.rackSpec : undefined;
  if (!rackNode || !spec || spec.system !== model.rackMount.system) return null;
  for (let d = 0; d < spec.slots; d += 1) {
    for (const slot of d === 0 ? [preferred.slot] : [preferred.slot - d, preferred.slot + d]) {
      if (canMountAt(rackNode, model, slot, nodes, catalogMap)) {
        return { rackNodeId: rackNode.id, slot };
      }
    }
  }
  return null;
}

export function hasCompatibleRack(
  system: RackSystem,
  nodes: PlacedNode[],
  catalogMap: CatalogMap,
): boolean {
  return nodes.some((n) => catalogMap[n.modelId]?.rackSpec?.system === system);
}

/** Comprova si dos equips muntats són contigus al mateix bastidor. */
export function areMountedAdjacent(
  a: PlacedNode | undefined,
  b: PlacedNode | undefined,
  catalogMap: CatalogMap,
): boolean {
  if (!a?.mount || !b?.mount || a.mount.rackNodeId !== b.mount.rackNodeId) return false;
  const [left, right] = a.mount.slot <= b.mount.slot ? [a, b] : [b, a];
  const leftWidth = mountWidth(catalogMap[left.modelId]);
  return (left.mount as { slot: number }).slot + leftWidth === (right.mount as { slot: number }).slot;
}

/** Retorna l'equip de l'esquerra d'una parella contigua (o null si no ho són). */
export function leftOfPair(
  a: PlacedNode,
  b: PlacedNode,
  catalogMap: CatalogMap,
): PlacedNode | null {
  if (!areMountedAdjacent(a, b, catalogMap)) return null;
  return (a.mount as { slot: number }).slot < (b.mount as { slot: number }).slot ? a : b;
}

/** Problema de muntatge d'un node (null si és correcte o no requereix bastidor). */
export function getMountProblem(
  node: PlacedNode,
  nodes: PlacedNode[],
  catalogMap: CatalogMap,
): string | null {
  const model = catalogMap[node.modelId];
  if (!model?.rackMount) return null;
  if (!node.mount) {
    return `${model.nameCa} ("${node.id}") no està muntat al bastidor: cal fixar-lo al carril del suport ${model.rackMount.system}.`;
  }
  const rackNode = nodes.find((n) => n.id === node.mount?.rackNodeId);
  const rackModel = rackNode ? catalogMap[rackNode.modelId] : undefined;
  if (!rackNode || !rackModel?.rackSpec) {
    return `${model.nameCa} ("${node.id}") fa referència a un bastidor inexistent.`;
  }
  if (rackModel.rackSpec.system !== model.rackMount.system) {
    return `${model.nameCa} ("${node.id}") no és compatible amb el bastidor ${rackModel.reference}.`;
  }
  if (!canMountAt(rackNode, model, node.mount.slot, nodes, catalogMap, node.id)) {
    return `${model.nameCa} ("${node.id}") ocupa posicions del bastidor no vàlides o ja ocupades.`;
  }
  return null;
}

/** Recalcula la posició absoluta de tots els equips muntats a partir del seu bastidor. */
export function syncMountedPositions(nodes: PlacedNode[], catalogMap: CatalogMap): PlacedNode[] {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  let changed = false;
  const next = nodes.map((node) => {
    if (!node.mount) return node;
    const rackNode = byId.get(node.mount.rackNodeId);
    const rackModel = rackNode ? catalogMap[rackNode.modelId] : undefined;
    if (!rackNode || !rackModel?.rackSpec) return node;
    const offset = slotOffsetPx(rackModel, node.mount.slot);
    const x = rackNode.position.x + offset.x;
    const y = rackNode.position.y + offset.y;
    if (node.position.x === x && node.position.y === y) return node;
    changed = true;
    return { ...node, position: { x, y } };
  });
  return changed ? next : nodes;
}

/** Separació horitzontal entre equips muntats a la vista esquemàtica i al PDF (px). */
export const SCHEMATIC_SLOT_SPREAD_PX = 180;

function computeSchematicShifts(
  nodes: PlacedNode[],
  catalogMap: CatalogMap,
): { fromX: number; dx: number }[] {
  const racks = nodes.filter((n) => isRackModel(catalogMap[n.modelId]));
  const shifts: { fromX: number; dx: number }[] = [];

  for (const rack of racks) {
    const rackModel = catalogMap[rack.modelId] as CatalogEquipmentModel;
    const mounted = nodes.filter((n) => n.mount?.rackNodeId === rack.id);
    if (mounted.length === 0) continue;
    const lastSlotEnd = Math.max(
      ...mounted.map((n) => (n.mount?.slot ?? 0) + mountWidth(catalogMap[n.modelId])),
    );
    const physicalExtent = slotOffsetPx(rackModel, lastSlotEnd).x;
    const schematicExtent = lastSlotEnd * SCHEMATIC_SLOT_SPREAD_PX;
    shifts.push({
      fromX: rack.position.x + physicalExtent * 0.5,
      dx: schematicExtent - physicalExtent,
    });
  }

  return shifts;
}

/**
 * Posicions per a representacions esquemàtiques (llenç «Esquema» i PDF): els equips
 * muntats s'espaien perquè els símbols i les etiquetes no se superposin, i la resta
 * d'equips situats a la dreta del bastidor es desplacen la mateixa distància.
 */
export function computeSchematicPositions(
  nodes: PlacedNode[],
  catalogMap: CatalogMap,
): Map<string, { x: number; y: number }> {
  const result = new Map<string, { x: number; y: number }>();
  const racks = nodes.filter((n) => isRackModel(catalogMap[n.modelId]));

  for (const rack of racks) {
    const mounted = nodes.filter((n) => n.mount?.rackNodeId === rack.id);
    if (mounted.length === 0) continue;
    const order = [...mounted].sort((a, b) => (a.mount?.slot ?? 0) - (b.mount?.slot ?? 0));
    order.forEach((n) => {
      const slot = n.mount?.slot ?? 0;
      result.set(n.id, { x: rack.position.x + slot * SCHEMATIC_SLOT_SPREAD_PX, y: rack.position.y });
    });
  }

  const shifts = computeSchematicShifts(nodes, catalogMap);
  for (const node of nodes) {
    if (result.has(node.id)) continue;
    let dx = 0;
    for (const shift of shifts) {
      if (node.position.x >= shift.fromX) dx += shift.dx;
    }
    result.set(node.id, { x: node.position.x + dx, y: node.position.y });
  }
  return result;
}

/**
 * Converteix una posició de la vista esquemàtica (desplaçada a la dreta dels bastidors)
 * de nou a coordenades físiques reals per desar-la al projecte sense salts.
 */
export function schematicToPhysicalPosition(
  schematicPos: { x: number; y: number },
  nodes: PlacedNode[],
  catalogMap: CatalogMap,
): { x: number; y: number } {
  const shifts = computeSchematicShifts(nodes, catalogMap).sort((a, b) => b.fromX - a.fromX);
  let x = schematicPos.x;
  for (const shift of shifts) {
    if (shift.dx > 0) {
      if (x >= shift.fromX + shift.dx) {
        x -= shift.dx;
      } else if (x >= shift.fromX) {
        x = shift.fromX - 1;
      }
    } else if (shift.dx < 0 && x >= shift.fromX + shift.dx) {
      x -= shift.dx;
    }
  }
  return { x: Math.round(x), y: Math.round(schematicPos.y) };
}

/**
 * Fila física (0 = connector superior, 1 = inferior) d'un port dels busos Z d'un
 * mòdul. Un pont Z és de mida fixa i va en diagonal: uneix la fila 0 d'un mòdul
 * amb la fila 1 del contigu. Si el mòdul té el bus intercanviat (pont «girat»),
 * els connectors lògics A i B es troben a les files contràries.
 */
export function zBusRow(portId: string, settings?: NodeSettings): 0 | 1 | null {
  const swappedIn = Boolean(settings?.zInSwapped);
  const swappedOut = Boolean(settings?.zOutSwapped);
  switch (portId) {
    case 'rf_in_a':
      return swappedIn ? 1 : 0;
    case 'rf_in_b':
      return swappedIn ? 0 : 1;
    case 'rf_out_a':
      return swappedOut ? 1 : 0;
    case 'rf_out_b':
      return swappedOut ? 0 : 1;
    default:
      return null;
  }
}

/** Bus Z ('in' o 'out') al qual pertany un port de mòdul, o null. */
export function zBusOf(portId: string): 'in' | 'out' | null {
  if (portId === 'rf_in_a' || portId === 'rf_in_b') return 'in';
  if (portId === 'rf_out_a' || portId === 'rf_out_b') return 'out';
  return null;
}
