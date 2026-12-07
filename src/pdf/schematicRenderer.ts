import type { PDFFont, PDFPage, RGB } from 'pdf-lib';
import { getPhysicalLayout } from '../components/physical/physicalLayout';
import { computeSchematicPositions } from '../domain/rack/rackLayout';
import type {
  CatalogEquipmentModel,
  LinkType,
  PlacedLink,
  PlacedNode,
  ProjectDocument,
} from '../contracts';
import {
  IEC60617_SYMBOLS,
  resolveSymbolKind,
  type NormalizedSymbolKind,
  type SymbolDefinition,
} from '../symbols/iec60617';
import type { PdfLayout } from './pdfLayout';
import { BODY_BOTTOM_Y, CONTENT_WIDTH, PAGE_MARGIN, PDF_COLORS } from './types';
import { sanitizePdfText, truncateToWidth, wrapTextToLines } from './textWrap';

interface RenderedNodeBox {
  node: PlacedNode;
  model?: CatalogEquipmentModel;
  symbolKind: NormalizedSymbolKind;
  cx: number;
  cy: number;
  w: number;
  h: number;
}

function resolveFillColor(fill?: 'none' | 'surface' | 'accent'): RGB | undefined {
  if (fill === 'surface') return PDF_COLORS.headerTint;
  if (fill === 'accent') return PDF_COLORS.navy;
  return undefined;
}

function roundedRectSvgPath(x: number, y: number, w: number, h: number, rRaw: number): string {
  const r = Math.min(rRaw, w / 2, h / 2);
  return (
    `M ${x + r} ${y} ` +
    `L ${x + w - r} ${y} Q ${x + w} ${y} ${x + w} ${y + r} ` +
    `L ${x + w} ${y + h - r} Q ${x + w} ${y + h} ${x + w - r} ${y + h} ` +
    `L ${x + r} ${y + h} Q ${x} ${y + h} ${x} ${y + h - r} ` +
    `L ${x} ${y + r} Q ${x} ${y} ${x + r} ${y} Z`
  );
}

export function drawIec60617Symbol(
  page: PDFPage,
  boldFont: PDFFont,
  symbolDef: SymbolDefinition,
  originX: number,
  topY: number,
  scale: number,
  strokeColor: RGB = PDF_COLORS.textDark,
): void {
  for (const prim of symbolDef.primitives) {
    switch (prim.kind) {
      case 'line': {
        page.drawLine({
          start: { x: originX + prim.x1 * scale, y: topY - prim.y1 * scale },
          end: { x: originX + prim.x2 * scale, y: topY - prim.y2 * scale },
          thickness: Math.max(0.7, (prim.strokeWidth ?? 1.5) * scale),
          color: strokeColor,
          dashArray: prim.dashed ? [2.5, 1.8] : undefined,
        });
        break;
      }
      case 'rect': {
        const fill = resolveFillColor(prim.fill);
        if (prim.rx && prim.rx > 0) {
          const svg = roundedRectSvgPath(prim.x, prim.y, prim.width, prim.height, prim.rx);
          page.drawSvgPath(svg, {
            x: originX,
            y: topY,
            scale,
            ...(fill ? { color: fill } : {}),
            borderColor: strokeColor,
            borderWidth: Math.max(0.7, 1.35 * scale),
          });
        } else {
          page.drawRectangle({
            x: originX + prim.x * scale,
            y: topY - (prim.y + prim.height) * scale,
            width: prim.width * scale,
            height: prim.height * scale,
            ...(fill ? { color: fill } : {}),
            borderColor: strokeColor,
            borderWidth: Math.max(0.7, 1.35 * scale),
          });
        }
        break;
      }
      case 'polygon': {
        if (prim.points.length < 2) break;
        const fill = resolveFillColor(prim.fill);
        const pathParts = prim.points.map(
          ([px, py], idx) => `${idx === 0 ? 'M' : 'L'} ${px} ${py}`,
        );
        const d = `${pathParts.join(' ')} Z`;
        page.drawSvgPath(d, {
          x: originX,
          y: topY,
          scale,
          ...(fill ? { color: fill } : {}),
          borderColor: prim.fill === 'accent' ? PDF_COLORS.navy : strokeColor,
          borderWidth: Math.max(0.7, 1.35 * scale),
        });
        break;
      }
      case 'circle': {
        const fill = resolveFillColor(prim.fill);
        page.drawCircle({
          x: originX + prim.cx * scale,
          y: topY - prim.cy * scale,
          size: Math.max(1.2, prim.r * scale),
          ...(fill ? { color: fill } : {}),
          borderColor: prim.fill === 'accent' ? PDF_COLORS.navy : strokeColor,
          borderWidth: Math.max(0.6, 1.2 * scale),
        });
        break;
      }
      case 'path': {
        page.drawSvgPath(prim.d, {
          x: originX,
          y: topY,
          scale,
          borderColor: strokeColor,
          borderWidth: Math.max(0.7, 1.35 * scale),
        });
        break;
      }
      case 'text': {
        const fontSize = Math.max(4.5, prim.fontSize * scale);
        const safeText = sanitizePdfText(prim.text, boldFont);
        const width = boldFont.widthOfTextAtSize(safeText, fontSize);
        page.drawText(safeText, {
          x: originX + prim.x * scale - width / 2,
          y: topY - prim.y * scale,
          size: fontSize,
          font: boldFont,
          color: strokeColor,
        });
        break;
      }
    }
  }
}

function getPortAnchor(
  box: RenderedNodeBox,
  portId: string,
  otherBox?: RenderedNodeBox,
): { x: number; y: number } {
  const halfW = box.w / 2;
  const halfH = box.h / 2;

  switch (portId) {
    case 'rf_in_a':
      return { x: box.cx - halfW, y: box.cy + halfH * 0.62 };
    case 'rf_in_b':
      return { x: box.cx + halfW, y: box.cy + halfH * 0.62 };
    case 'rf_out_a':
      return { x: box.cx - halfW, y: box.cy - halfH * 0.62 };
    case 'rf_out_b':
      return { x: box.cx + halfW, y: box.cy - halfH * 0.62 };
    case 'dc_in':
      return { x: box.cx, y: box.cy - halfH };
    case 'dc_out':
      // Font muntada al bastidor: la sortida baixa cap a la barra de la cadena d'alimentació
      return box.node.mount ? { x: box.cx, y: box.cy - halfH } : { x: box.cx, y: box.cy + halfH };
    case 'rf_out':
      return { x: box.cx + halfW, y: box.cy };
    case 'rf_out_1':
      return { x: box.cx + halfW, y: box.cy + halfH * 0.35 };
    case 'rf_out_2':
      return { x: box.cx + halfW, y: box.cy - halfH * 0.35 };
    case 'rf_in': {
      const hasSecondIn = box.model?.ports.some((p) => p.id === 'rf_in_2');
      return { x: box.cx - halfW, y: hasSecondIn ? box.cy + halfH * 0.32 : box.cy };
    }
    case 'rf_in_2':
      return { x: box.cx - halfW, y: box.cy - halfH * 0.32 };
    case 'rf_term': {
      if (otherBox && otherBox.cx < box.cx - 8) {
        return { x: box.cx - halfW, y: box.cy };
      }
      if (otherBox && otherBox.cx > box.cx + 8) {
        return { x: box.cx + halfW, y: box.cy };
      }
      if (otherBox && otherBox.cy > box.cy) {
        return { x: box.cx, y: box.cy + halfH };
      }
      return { x: box.cx, y: box.cy - halfH };
    }
    default: {
      const portSpec = box.model?.ports.find((p) => p.id === portId);
      if (portSpec?.role === 'dc_power') {
        return portSpec.direction === 'out'
          ? { x: box.cx, y: box.cy + halfH }
          : { x: box.cx, y: box.cy - halfH };
      }
      if (portSpec?.direction === 'out' || portSpec?.direction === 'loop_out') {
        const outPorts = (box.model?.ports ?? []).filter(
          (p) => p.role === 'rf' && (p.direction === 'out' || p.direction === 'loop_out'),
        );
        if (outPorts.length > 1) {
          const idx = outPorts.findIndex((p) => p.id === portId);
          const frac = idx >= 0 ? 0.55 - (idx / (outPorts.length - 1)) * 1.1 : 0;
          return { x: box.cx + halfW, y: box.cy + halfH * frac };
        }
        return { x: box.cx + halfW, y: box.cy };
      }
      const inPorts = (box.model?.ports ?? []).filter(
        (p) => p.role === 'rf' && (p.direction === 'in' || p.direction === 'mix_in'),
      );
      if (inPorts.length > 1) {
        const idx = inPorts.findIndex((p) => p.id === portId);
        const frac = idx >= 0 ? 0.65 - (idx / (inPorts.length - 1)) * 1.3 : 0;
        return { x: box.cx - halfW, y: box.cy + halfH * frac };
      }
      return { x: box.cx - halfW, y: box.cy };
    }
  }
}

interface LinkStyleSpec {
  color: RGB;
  thickness: number;
  dashArray?: number[];
  shortTag: string;
}

function getLinkStyle(link: PlacedLink): LinkStyleSpec {
  switch (link.linkType) {
    case 'coax_rg6':
      return {
        color: PDF_COLORS.linkCoax,
        thickness: 1.7,
        shortTag: link.lengthMeters !== undefined ? `RG-6 ${link.lengthMeters}m` : 'RG-6',
      };
    case 'bridge_z':
      return {
        color: PDF_COLORS.linkBridgeZ,
        thickness: 2.8,
        shortTag: 'Pont Z',
      };
    case 'dc_power':
      return {
        color: PDF_COLORS.linkDc,
        thickness: 1.2,
        dashArray: [3.5, 2.5],
        shortTag: '24V CC',
      };
    case 'direct_f':
      return {
        color: PDF_COLORS.linkDirectF,
        thickness: 1.5,
        shortTag: 'Dir. F',
      };
  }
}

function drawLabelPill(
  page: PDFPage,
  font: PDFFont,
  text: string,
  cx: number,
  cy: number,
  color: RGB,
): void {
  const fontSize = 5.4;
  const safeText = sanitizePdfText(text, font);
  const w = font.widthOfTextAtSize(safeText, fontSize);
  const pillW = w + 4.5;
  const pillH = 7.6;
  page.drawRectangle({
    x: cx - pillW / 2,
    y: cy - pillH / 2,
    width: pillW,
    height: pillH,
    color: PDF_COLORS.white,
    borderColor: color,
    borderWidth: 0.4,
  });
  page.drawText(safeText, {
    x: cx - w / 2,
    y: cy - 1.9,
    size: fontSize,
    font,
    color,
  });
}

const PDF_SERVICE_BAND_LABEL: Record<string, string> = {
  FM: 'FM',
  FM_DAB: 'FM/DAB',
  BIII_DAB: 'DAB',
  SAT_FI: 'FI SAT',
};

function buildNodeSubtitle(node: PlacedNode, model?: CatalogEquipmentModel): string {
  const parts: string[] = [];
  if (model?.rfSpecs.serviceBand) {
    parts.push(PDF_SERVICE_BAND_LABEL[model.rfSpecs.serviceBand] ?? model.rfSpecs.serviceBand);
    if (model.family === 'antenna' && model.rfSpecs.gainDbi !== undefined) {
      parts.push(`${model.rfSpecs.gainDbi} dBi`);
    }
  }
  if (node.settings.channel !== undefined) {
    parts.push(`C${node.settings.channel}`);
  }
  if (node.settings.targetOutputDbuv !== undefined) {
    parts.push(`CAG ${node.settings.targetOutputDbuv.toFixed(1)} dBµV`);
  }
  if (node.settings.gainDb !== undefined) {
    parts.push(`G ${node.settings.gainDb.toFixed(1)} dB`);
  }
  if (node.settings.attenuationDb !== undefined) {
    parts.push(`A ${node.settings.attenuationDb.toFixed(1)} dB`);
  }
  if (parts.length > 0) return parts.join(' · ');
  if (node.settings.label) return node.settings.label;
  if (model?.subtype === 'load_75ohm') return '75 Ω';
  if (model?.subtype === 'power_supply') return '+24 Vcc';
  if (model?.family === 'distribution_exit') return 'Sortida RITS';
  if (model?.rfSpecs.gainDbi !== undefined) return `${model.rfSpecs.gainDbi} dBi`;
  if (model?.rfSpecs.fixedAttenuationDb !== undefined) {
    return `−${model.rfSpecs.fixedAttenuationDb} dB`;
  }
  return model?.reference ?? node.modelId;
}

export function renderNormalizedSchematic(
  layout: PdfLayout,
  fullProject: ProjectDocument,
  catalogMap: Record<string, CatalogEquipmentModel>,
): void {
  // L'esquema funcional no representa el bastidor (element mecànic) i espaia els mòduls
  // muntats perquè els símbols no se superposin.
  const schematicPositions = computeSchematicPositions(fullProject.nodes, catalogMap);
  const project: ProjectDocument = {
    ...fullProject,
    nodes: fullProject.nodes
      .filter((n) => !catalogMap[n.modelId]?.rackSpec)
      .map((n) => ({ ...n, position: schematicPositions.get(n.id) ?? n.position })),
  };
  if (project.nodes.length === 0) {
    layout.drawCalloutBox("No hi ha equips col·locats a l'esquema de capçalera.", {
      bgColor: PDF_COLORS.surface,
      borderColor: PDF_COLORS.border,
      textColor: PDF_COLORS.textMuted,
    });
    return;
  }

  const canvasHeight = 236;
  layout.ensureSpace(canvasHeight + 12);

  const boxTopY = layout.cursorY;
  const boxBottomY = boxTopY - canvasHeight;
  const boxX = PAGE_MARGIN;
  const boxW = CONTENT_WIDTH;

  // Frame background
  layout.page.drawRectangle({
    x: boxX,
    y: boxBottomY,
    width: boxW,
    height: canvasHeight,
    color: PDF_COLORS.white,
    borderColor: PDF_COLORS.borderStrong,
    borderWidth: 0.75,
  });

  // Subtle top banner inside diagram box
  layout.page.drawRectangle({
    x: boxX,
    y: boxTopY - 16,
    width: boxW,
    height: 16,
    color: PDF_COLORS.headerTint,
    borderColor: PDF_COLORS.border,
    borderWidth: 0.5,
  });
  layout.page.drawText(
    sanitizePdfText(
      'Esquema unifilar / funcional normalitzat segons UNE-EN 60617 (sense escala física)',
      layout.bold,
    ),
    {
      x: boxX + 8,
      y: boxTopY - 11,
      size: 7.2,
      font: layout.bold,
      color: PDF_COLORS.navy,
    },
  );

  // Compute node placement bounds
  // Es fa servir el centre de cada equip a la vista física del llenç (no la cantonada),
  // perquè equips de mides molt diferents (mòduls T.12 vs. càrregues) quedin ben relacionats.
  const centerOf = (n: (typeof project.nodes)[number]): { x: number; y: number } => {
    const model = catalogMap[n.modelId];
    if (!model) return n.position;
    const { width, height } = getPhysicalLayout(model);
    return { x: n.position.x + width / 2, y: n.position.y + height / 2 };
  };
  const centers = new Map(project.nodes.map((n) => [n.id, centerOf(n)] as const));
  // Les antenes es dibuixen a l'exterior, molt per sobre del RITS a la vista física; a
  // l'esquema s'acosten als equips perquè la distància vertical no comprimeixi el dibuix.
  const isAntenna = (n: (typeof project.nodes)[number]) => catalogMap[n.modelId]?.family === 'antenna';
  const indoorYs = project.nodes.filter((n) => !isAntenna(n)).map((n) => centers.get(n.id)!.y);
  if (indoorYs.length > 0) {
    const indoorTop = Math.min(...indoorYs);
    for (const n of project.nodes) {
      const c = centers.get(n.id)!;
      if (isAntenna(n) && c.y < indoorTop - 90) centers.set(n.id, { x: c.x, y: indoorTop - 90 });
    }
  }
  const xs = project.nodes.map((n) => centers.get(n.id)!.x);
  const ys = project.nodes.map((n) => centers.get(n.id)!.y);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const spanX = maxX - minX;
  const spanY = maxY - minY;

  const padX = 50;
  const padTop = 36;
  const padBottom = 38;
  const innerW = boxW - padX * 2;
  const innerH = canvasHeight - 16 - padTop - padBottom;

  const posScaleX = spanX > 1 ? innerW / spanX : 1;
  const posScaleY = spanY > 1 ? Math.min(innerH / spanY, posScaleX * 1.38) : 1;

  const usedHeight = spanY > 1 ? spanY * posScaleY : 0;
  const verticalOffset = (innerH - usedHeight) / 2;

  const mapX = (x: number): number =>
    spanX > 1 ? boxX + padX + (x - minX) * posScaleX : boxX + boxW / 2;
  const mapY = (y: number): number =>
    spanY > 1
      ? boxTopY - 16 - padTop - verticalOffset - (y - minY) * posScaleY
      : boxTopY - 16 - (canvasHeight - 16) / 2;

  // Determine adaptive symbol size so neighboring nodes keep generous clearance
  const rawPositions = project.nodes.map((n) => ({
    x: mapX(centers.get(n.id)!.x),
    y: mapY(centers.get(n.id)!.y),
  }));
  let minPairDist = 120;
  for (let i = 0; i < rawPositions.length; i++) {
    for (let j = i + 1; j < rawPositions.length; j++) {
      const dx = rawPositions[i].x - rawPositions[j].x;
      const dy = rawPositions[i].y - rawPositions[j].y;
      const dist = Math.hypot(dx, dy);
      if (dist > 4 && dist < minPairDist) {
        minPairDist = dist;
      }
    }
  }
  const symW = Math.max(26, Math.min(40, minPairDist * 0.52));
  const symH = symW * (48 / 64);

  const nodeMap = new Map<string, RenderedNodeBox>();
  const presentKindsOrder: NormalizedSymbolKind[] = [];
  const presentKindsSet = new Set<NormalizedSymbolKind>();

  project.nodes.forEach((node, idx) => {
    const model = catalogMap[node.modelId];
    const symbolKind: NormalizedSymbolKind = model
      ? resolveSymbolKind(model.family, model.subtype)
      : 'attenuator_variable';
    if (!presentKindsSet.has(symbolKind)) {
      presentKindsSet.add(symbolKind);
      presentKindsOrder.push(symbolKind);
    }
    const base = rawPositions[idx];
    // Handle exact duplicate or projected overlapping coordinates gracefully
    const dupCount = rawPositions
      .slice(0, idx)
      .filter((prev) => Math.hypot(prev.x - base.x, prev.y - base.y) < 4)
      .length;
    const cx = base.x + dupCount * 18;
    const cy = base.y - dupCount * 14;
    nodeMap.set(node.id, {
      node,
      model,
      symbolKind,
      cx,
      cy,
      w: symW,
      h: symH,
    });
  });

  // Draw links first (under nodes)
  const dcTargets = project.links.filter((l) => l.linkType === 'dc_power');
  const dcBusLevelBySource = new Map<string, number>();
  for (const dc of dcTargets) {
    const s = nodeMap.get(dc.sourceNodeId);
    const t = nodeMap.get(dc.targetNodeId);
    if (s && t && !dcBusLevelBySource.has(dc.sourceNodeId)) {
      // Place horizontal DC bus halfway between PSU top and lowest target bottom
      const sameSourceTargets = dcTargets
        .filter((l) => l.sourceNodeId === dc.sourceNodeId)
        .map((l) => nodeMap.get(l.targetNodeId))
        .filter((b): b is RenderedNodeBox => Boolean(b));
      const minTargetBottom = Math.min(...sameSourceTargets.map((b) => b.cy - b.h / 2));
      const psuTop = s.cy + s.h / 2;
      const busY = Math.max(
        boxBottomY + 8,
        minTargetBottom > psuTop + 14
          ? psuTop + (minTargetBottom - psuTop) * 0.45
          : Math.min(s.cy, minTargetBottom) - 12,
      );
      dcBusLevelBySource.set(dc.sourceNodeId, busY);
    }
  }

  // Cadena d'alimentació entre equips del bastidor: barra horitzontal per sota de les etiquetes
  const mountedBoxes = Array.from(nodeMap.values()).filter((b) => Boolean(b.node.mount));
  const rackChainBusY =
    mountedBoxes.length > 0
      ? Math.max(boxBottomY + 8, Math.min(...mountedBoxes.map((b) => b.cy - b.h / 2)) - 34)
      : null;

  // Enllaços paral·lels entre el mateix parell d'equips (p. ex. els dos cables de
  // sortida cap a la distribució): es desplacen en perpendicular perquè no se superposin.
  const pairKey = (l: (typeof project.links)[number]) =>
    [l.sourceNodeId, l.targetNodeId].sort().join('|');
  const pairCount = new Map<string, number>();
  for (const l of project.links) {
    if (l.linkType === 'dc_power') continue;
    pairCount.set(pairKey(l), (pairCount.get(pairKey(l)) ?? 0) + 1);
  }
  const pairSeen = new Map<string, number>();

  let dcLabelDrawn = false;
  for (const link of project.links) {
    const srcBox = nodeMap.get(link.sourceNodeId);
    const dstBox = nodeMap.get(link.targetNodeId);
    if (!srcBox || !dstBox || srcBox === dstBox) continue;

    const style = getLinkStyle(link);
    let p1 = getPortAnchor(srcBox, link.sourcePortId, dstBox);
    let p2 = getPortAnchor(dstBox, link.targetPortId, srcBox);
    let labelT = 0.5;
    const parallel = link.linkType === 'dc_power' ? 1 : (pairCount.get(pairKey(link)) ?? 1);
    if (parallel > 1) {
      const idx = pairSeen.get(pairKey(link)) ?? 0;
      pairSeen.set(pairKey(link), idx + 1);
      const len = Math.hypot(p2.x - p1.x, p2.y - p1.y) || 1;
      const off = (idx - (parallel - 1) / 2) * 5;
      const nx = (-(p2.y - p1.y) / len) * off;
      const ny = ((p2.x - p1.x) / len) * off;
      p1 = { x: p1.x + nx, y: p1.y + ny };
      p2 = { x: p2.x + nx, y: p2.y + ny };
      labelT = (idx + 1) / (parallel + 1);
    }

    if (link.linkType === 'dc_power') {
      const isRackChain = Boolean(srcBox.node.mount && dstBox.node.mount && rackChainBusY !== null);
      const busY = isRackChain
        ? (rackChainBusY as number)
        : (dcBusLevelBySource.get(link.sourceNodeId) ?? (p1.y + p2.y) / 2);
      const pts = [p1, { x: p1.x, y: busY }, { x: p2.x, y: busY }, p2];
      for (let i = 0; i < pts.length - 1; i++) {
        layout.page.drawLine({
          start: pts[i],
          end: pts[i + 1],
          thickness: style.thickness,
          color: style.color,
          dashArray: style.dashArray,
        });
      }
      // Place "24V CC" pill cleanly along the riser/bus away from neighbouring nodes,
      // and place "24V" taps only when there is generous vertical clearance
      if (!dcLabelDrawn) {
        const riserMidY = Math.min(p1.y, busY) + Math.abs(busY - p1.y) * 0.42;
        drawLabelPill(layout.page, layout.bold, style.shortTag, p1.x, riserMidY, style.color);
        dcLabelDrawn = true;
      } else if (Math.abs(p2.y - busY) >= 24) {
        drawLabelPill(layout.page, layout.bold, '24V', p2.x, busY + 11, style.color);
      }
    } else {
      layout.page.drawLine({
        start: p1,
        end: p2,
        thickness: style.thickness,
        color: style.color,
        dashArray: style.dashArray,
      });

      const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
      if (dist >= 16) {
        const midX = p1.x + (p2.x - p1.x) * labelT;
        const midY = p1.y + (p2.y - p1.y) * labelT;
        drawLabelPill(layout.page, layout.bold, style.shortTag, midX, midY, style.color);
      }
    }
  }

  // Draw node symbols and labels on top
  const symScale = symW / 64;
  for (const box of nodeMap.values()) {
    const leftX = box.cx - box.w / 2;
    const topY = box.cy + box.h / 2;

    // White halo card behind symbol
    layout.page.drawRectangle({
      x: leftX - 1.5,
      y: box.cy - box.h / 2 - 1.5,
      width: box.w + 3,
      height: box.h + 3,
      color: PDF_COLORS.white,
    });

    const symbolDef = IEC60617_SYMBOLS[box.symbolKind];
    drawIec60617Symbol(
      layout.page,
      layout.bold,
      symbolDef,
      leftX,
      topY,
      symScale,
      PDF_COLORS.textDark,
    );

    // Captions below symbol (with clean white backing so crossing lines never obscure text)
    const idLabel = truncateToWidth(
      box.model ? `${box.node.id} (${box.model.reference})` : box.node.id,
      layout.bold,
      6.0,
      92,
    );
    const idW = layout.bold.widthOfTextAtSize(idLabel, 6.0);
    const subLabel = truncateToWidth(buildNodeSubtitle(box.node, box.model), layout.regular, 5.8, 92);
    const subW = layout.regular.widthOfTextAtSize(subLabel, 5.8);

    const capW = Math.max(idW, subW) + 6;
    const capCenterX = Math.max(
      boxX + 4 + capW / 2,
      Math.min(boxX + boxW - 4 - capW / 2, box.cx),
    );
    const capBottomY = box.cy - box.h / 2 - 17.5;
    layout.page.drawRectangle({
      x: capCenterX - capW / 2,
      y: capBottomY,
      width: capW,
      height: 15.5,
      color: PDF_COLORS.white,
      opacity: 0.92,
    });

    layout.page.drawText(idLabel, {
      x: capCenterX - idW / 2,
      y: box.cy - box.h / 2 - 8,
      size: 6.0,
      font: layout.bold,
      color: PDF_COLORS.textDark,
    });

    layout.page.drawText(subLabel, {
      x: capCenterX - subW / 2,
      y: box.cy - box.h / 2 - 15.5,
      size: 5.8,
      font: layout.regular,
      color: PDF_COLORS.textMuted,
    });
  }

  layout.cursorY = boxBottomY - 10;

  // Legend of present symbols + link types
  renderSchematicLegend(layout, presentKindsOrder);
}

function renderSchematicLegend(
  layout: PdfLayout,
  presentKinds: NormalizedSymbolKind[],
): void {
  const legendCols = 2;
  const colGap = 10;
  const cardW = (CONTENT_WIDTH - colGap) / legendCols;
  const cardH = 44;
  const rowsCount = Math.ceil(presentKinds.length / legendCols);
  const linkLegendH = 26;

  // Ensure subheading + first legend row fit cleanly
  layout.ensureSpace(22 + Math.min(1, rowsCount) * (cardH + 4));
  layout.drawSubheading('Llegenda de simbologia present (UNE-EN 60617) i connexions', cardH + 6);

  for (let i = 0; i < presentKinds.length; i += legendCols) {
    if (layout.cursorY - (cardH + 4) < BODY_BOTTOM_Y) {
      layout.addNewPage();
      layout.drawSubheading('Llegenda de simbologia (continuació)', cardH + 6);
    }

    const rowTopY = layout.cursorY;
    for (let c = 0; c < legendCols; c++) {
      const kind = presentKinds[i + c];
      if (!kind) continue;
      const def = IEC60617_SYMBOLS[kind];
      const cardX = PAGE_MARGIN + c * (cardW + colGap);
      const cardBottomY = rowTopY - cardH;

      layout.page.drawRectangle({
        x: cardX,
        y: cardBottomY,
        width: cardW,
        height: cardH,
        color: PDF_COLORS.surface,
        borderColor: PDF_COLORS.border,
        borderWidth: 0.5,
      });

      // Mini vector symbol on left of card
      const miniScale = 28 / 64;
      const symOriginX = cardX + 6;
      const symTopY = rowTopY - (cardH - 48 * miniScale) / 2;
      drawIec60617Symbol(
        layout.page,
        layout.bold,
        def,
        symOriginX,
        symTopY,
        miniScale,
        PDF_COLORS.textDark,
      );

      const textX = cardX + 40;
      const textMaxW = cardW - 46;
      const title = truncateToWidth(def.labelCa, layout.bold, 7.1, textMaxW);
      const refLines = wrapTextToLines(def.standardRef, layout.regular, 5.9, textMaxW).slice(0, 2);
      const descLines = wrapTextToLines(def.legendDescCa, layout.regular, 6.0, textMaxW).slice(0, 2);

      layout.page.drawText(title, {
        x: textX,
        y: rowTopY - 9.5,
        size: 7.1,
        font: layout.bold,
        color: PDF_COLORS.navy,
      });
      refLines.forEach((line, idx) => {
        layout.page.drawText(line, {
          x: textX,
          y: rowTopY - 17.5 - idx * 7.2,
          size: 5.9,
          font: layout.regular,
          color: PDF_COLORS.textMuted,
        });
      });
      const descStartY = rowTopY - 18.5 - refLines.length * 7.2;
      descLines.forEach((line, idx) => {
        layout.page.drawText(line, {
          x: textX,
          y: descStartY - idx * 7.4,
          size: 6.0,
          font: layout.regular,
          color: PDF_COLORS.textDark,
        });
      });
    }

    layout.cursorY = rowTopY - cardH - 4;
  }

  // Link legend bar
  layout.ensureSpace(linkLegendH + 8);
  const barTopY = layout.cursorY;
  const barBottomY = barTopY - linkLegendH;

  layout.page.drawRectangle({
    x: PAGE_MARGIN,
    y: barBottomY,
    width: CONTENT_WIDTH,
    height: linkLegendH,
    color: PDF_COLORS.white,
    borderColor: PDF_COLORS.border,
    borderWidth: 0.5,
  });

  const linkItems: { type: LinkType; label: string; color: RGB; thickness: number; dashed?: boolean }[] = [
    { type: 'coax_rg6', label: 'Coaxial RG-6 (blau)', color: PDF_COLORS.linkCoax, thickness: 1.8 },
    { type: 'bridge_z', label: 'Pont Z (taronja gruixut)', color: PDF_COLORS.linkBridgeZ, thickness: 2.8 },
    { type: 'dc_power', label: 'CC 24 V (discont. àmbar)', color: PDF_COLORS.linkDc, thickness: 1.3, dashed: true },
    { type: 'direct_f', label: 'Acoblament directe F', color: PDF_COLORS.linkDirectF, thickness: 1.5 },
  ];

  const itemW = CONTENT_WIDTH / linkItems.length;
  for (let i = 0; i < linkItems.length; i++) {
    const item = linkItems[i];
    const ix = PAGE_MARGIN + 7 + i * itemW;
    const midY = barBottomY + linkLegendH / 2;

    layout.page.drawLine({
      start: { x: ix, y: midY },
      end: { x: ix + 18, y: midY },
      thickness: item.thickness,
      color: item.color,
      dashArray: item.dashed ? [3.5, 2] : undefined,
    });

    const lbl = truncateToWidth(item.label, layout.regular, 6.4, itemW - 26);
    layout.page.drawText(lbl, {
      x: ix + 22,
      y: midY - 2.2,
      size: 6.4,
      font: layout.regular,
      color: PDF_COLORS.textDark,
    });
  }

  layout.cursorY = barBottomY - 12;
}
