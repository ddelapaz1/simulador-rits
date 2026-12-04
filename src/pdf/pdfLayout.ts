import type { PDFDocument, PDFFont, PDFPage, RGB } from 'pdf-lib';
import {
  A4_HEIGHT,
  A4_WIDTH,
  BODY_BOTTOM_Y,
  BODY_TOP_Y,
  CONTENT_WIDTH,
  PAGE_MARGIN,
  PDF_COLORS,
} from './types';
import { sanitizePdfText, truncateToWidth, wrapTextToLines } from './textWrap';

export interface TableColumn<Row> {
  header: string;
  width: number;
  align?: 'left' | 'right' | 'center';
  bold?: boolean;
  getValue: (row: Row) => string;
  getColor?: (row: Row) => RGB;
  getBold?: (row: Row) => boolean;
}

export interface DrawTableOptions<Row> {
  columns: TableColumn<Row>[];
  rows: Row[];
  fontSize?: number;
  headerFontSize?: number;
  cellPadX?: number;
  cellPadY?: number;
  emptyMessage?: string;
}

export interface DrawParagraphBlockOptions {
  fontSize?: number;
  lineHeight?: number;
  textColor?: RGB;
  leftBarColor?: RGB;
  backgroundColor?: RGB;
  paddingX?: number;
  paddingY?: number;
  continuationTitle?: string;
}

export class PdfLayout {
  readonly doc: PDFDocument;
  readonly regular: PDFFont;
  readonly bold: PDFFont;
  readonly headerRightText: string;

  page: PDFPage;
  cursorY: number;

  constructor(
    doc: PDFDocument,
    regular: PDFFont,
    bold: PDFFont,
    headerRightText: string,
  ) {
    this.doc = doc;
    this.regular = regular;
    this.bold = bold;
    this.headerRightText = headerRightText;
    this.page = this.createPageWithHeader();
    this.cursorY = BODY_TOP_Y;
  }

  private createPageWithHeader(): PDFPage {
    const page = this.doc.addPage([A4_WIDTH, A4_HEIGHT]);
    const headerY = A4_HEIGHT - 28;
    const leftText = sanitizePdfText('Simulador RITS · Informe tècnic A4 (M0237 ICT)', this.bold);
    page.drawText(leftText, {
      x: PAGE_MARGIN,
      y: headerY,
      size: 7.5,
      font: this.bold,
      color: PDF_COLORS.navy,
    });

    const rightMaxW = CONTENT_WIDTH - this.bold.widthOfTextAtSize(leftText, 7.5) - 12;
    const rightText = truncateToWidth(this.headerRightText, this.regular, 7.5, Math.max(80, rightMaxW));
    const rightW = this.regular.widthOfTextAtSize(rightText, 7.5);
    page.drawText(rightText, {
      x: A4_WIDTH - PAGE_MARGIN - rightW,
      y: headerY,
      size: 7.5,
      font: this.regular,
      color: PDF_COLORS.textMuted,
    });

    page.drawLine({
      start: { x: PAGE_MARGIN, y: A4_HEIGHT - 38 },
      end: { x: A4_WIDTH - PAGE_MARGIN, y: A4_HEIGHT - 38 },
      thickness: 0.6,
      color: PDF_COLORS.border,
    });

    return page;
  }

  addNewPage(): void {
    this.page = this.createPageWithHeader();
    this.cursorY = BODY_TOP_Y;
  }

  get remainingHeight(): number {
    return this.cursorY - BODY_BOTTOM_Y;
  }

  ensureSpace(neededHeight: number, onNewPage?: () => void): boolean {
    if (this.cursorY - neededHeight < BODY_BOTTOM_Y) {
      this.addNewPage();
      if (onNewPage) onNewPage();
      return true;
    }
    return false;
  }

  drawSectionTitle(numberLabel: string, title: string, minFollowingSpace = 44): void {
    this.ensureSpace(26 + minFollowingSpace);
    const barTop = this.cursorY;
    const titleBaseline = barTop - 11;

    this.page.drawRectangle({
      x: PAGE_MARGIN,
      y: barTop - 13,
      width: 3.5,
      height: 13,
      color: PDF_COLORS.navy,
    });

    const heading = sanitizePdfText(`${numberLabel}. ${title}`, this.bold);
    this.page.drawText(heading, {
      x: PAGE_MARGIN + 9,
      y: titleBaseline,
      size: 10.5,
      font: this.bold,
      color: PDF_COLORS.navy,
    });

    this.page.drawLine({
      start: { x: PAGE_MARGIN, y: barTop - 18 },
      end: { x: A4_WIDTH - PAGE_MARGIN, y: barTop - 18 },
      thickness: 0.75,
      color: PDF_COLORS.borderStrong,
    });

    this.cursorY = barTop - 25;
  }

  drawSubheading(title: string, minFollowingSpace = 24): void {
    this.ensureSpace(18 + minFollowingSpace);
    const text = sanitizePdfText(title, this.bold);
    this.page.drawText(text, {
      x: PAGE_MARGIN,
      y: this.cursorY - 9,
      size: 9,
      font: this.bold,
      color: PDF_COLORS.navyLight,
    });
    this.cursorY -= 16;
  }

  drawCalloutBox(
    text: string,
    options: {
      bgColor?: RGB;
      borderColor?: RGB;
      textColor?: RGB;
      fontSize?: number;
      boldPrefix?: string;
    } = {},
  ): void {
    const fontSize = options.fontSize ?? 8;
    const lineHeight = fontSize * 1.4;
    const padX = 9;
    const padY = 6;
    const fullText = options.boldPrefix ? `${options.boldPrefix} ${text}` : text;
    const lines = wrapTextToLines(fullText, this.regular, fontSize, CONTENT_WIDTH - padX * 2);
    const boxHeight = padY * 2 + fontSize + Math.max(0, lines.length - 1) * lineHeight;

    this.ensureSpace(boxHeight + 6);
    const topY = this.cursorY;
    const bottomY = topY - boxHeight;

    this.page.drawRectangle({
      x: PAGE_MARGIN,
      y: bottomY,
      width: CONTENT_WIDTH,
      height: boxHeight,
      color: options.bgColor ?? PDF_COLORS.surface,
      borderColor: options.borderColor ?? PDF_COLORS.border,
      borderWidth: 0.6,
    });

    this.page.drawRectangle({
      x: PAGE_MARGIN,
      y: bottomY,
      width: 3,
      height: boxHeight,
      color: options.borderColor ?? PDF_COLORS.navy,
    });

    for (let i = 0; i < lines.length; i++) {
      const lineY = topY - padY - 0.78 * fontSize - i * lineHeight;
      this.page.drawText(lines[i], {
        x: PAGE_MARGIN + padX,
        y: lineY,
        size: fontSize,
        font: this.regular,
        color: options.textColor ?? PDF_COLORS.textDark,
      });
    }

    this.cursorY = bottomY - 8;
  }

  drawTable<Row>(options: DrawTableOptions<Row>): void {
    const {
      columns,
      rows,
      fontSize = 7.6,
      headerFontSize = 7.8,
      cellPadX = 5,
      cellPadY = 4.5,
      emptyMessage = 'Sense dades.',
    } = options;

    const headerLineHeight = headerFontSize * 1.32;
    const rowLineHeight = fontSize * 1.38;

    const headerCells = columns.map((col) =>
      wrapTextToLines(col.header, this.bold, headerFontSize, col.width - cellPadX * 2),
    );
    const headerMaxLines = Math.max(1, ...headerCells.map((lines) => lines.length));
    const headerHeight = cellPadY * 2 + headerFontSize + (headerMaxLines - 1) * headerLineHeight;

    const drawHeaderRow = (): void => {
      const topY = this.cursorY;
      const bottomY = topY - headerHeight;
      this.page.drawRectangle({
        x: PAGE_MARGIN,
        y: bottomY,
        width: CONTENT_WIDTH,
        height: headerHeight,
        color: PDF_COLORS.navy,
      });

      let colX = PAGE_MARGIN;
      for (let c = 0; c < columns.length; c++) {
        const col = columns[c];
        const lines = headerCells[c];
        for (let l = 0; l < lines.length; l++) {
          const line = lines[l];
          const textW = this.bold.widthOfTextAtSize(line, headerFontSize);
          let drawX = colX + cellPadX;
          if (col.align === 'right') {
            drawX = colX + col.width - cellPadX - textW;
          } else if (col.align === 'center') {
            drawX = colX + (col.width - textW) / 2;
          }
          const lineY = topY - cellPadY - 0.78 * headerFontSize - l * headerLineHeight;
          this.page.drawText(line, {
            x: drawX,
            y: lineY,
            size: headerFontSize,
            font: this.bold,
            color: PDF_COLORS.white,
          });
        }
        colX += col.width;
      }

      this.cursorY = bottomY;
    };

    if (rows.length === 0) {
      const emptyRowHeight = cellPadY * 2 + fontSize + 2;
      this.ensureSpace(headerHeight + emptyRowHeight + 6);
      drawHeaderRow();
      const topY = this.cursorY;
      const bottomY = topY - emptyRowHeight;
      this.page.drawRectangle({
        x: PAGE_MARGIN,
        y: bottomY,
        width: CONTENT_WIDTH,
        height: emptyRowHeight,
        color: PDF_COLORS.surface,
        borderColor: PDF_COLORS.border,
        borderWidth: 0.5,
      });
      this.page.drawText(sanitizePdfText(emptyMessage, this.regular), {
        x: PAGE_MARGIN + cellPadX,
        y: topY - cellPadY - 0.78 * fontSize,
        size: fontSize,
        font: this.regular,
        color: PDF_COLORS.textMuted,
      });
      this.cursorY = bottomY - 10;
      return;
    }

    const preparedRows = rows.map((row) => {
      const cellLines = columns.map((col) => {
        const useBold = col.getBold ? col.getBold(row) : Boolean(col.bold);
        const font = useBold ? this.bold : this.regular;
        const val = col.getValue(row);
        return {
          lines: wrapTextToLines(val, font, fontSize, col.width - cellPadX * 2),
          font,
          color: col.getColor ? col.getColor(row) : PDF_COLORS.textDark,
        };
      });
      const maxLines = Math.max(1, ...cellLines.map((c) => c.lines.length));
      const height = cellPadY * 2 + fontSize + (maxLines - 1) * rowLineHeight;
      return { cellLines, height };
    });

    // Never leave an orphaned header at the bottom of a page without its first row
    this.ensureSpace(headerHeight + preparedRows[0].height + 4);
    drawHeaderRow();

    for (let r = 0; r < preparedRows.length; r++) {
      const prepared = preparedRows[r];
      if (this.cursorY - prepared.height < BODY_BOTTOM_Y) {
        this.addNewPage();
        drawHeaderRow();
      }

      const topY = this.cursorY;
      const bottomY = topY - prepared.height;

      this.page.drawRectangle({
        x: PAGE_MARGIN,
        y: bottomY,
        width: CONTENT_WIDTH,
        height: prepared.height,
        color: r % 2 === 1 ? PDF_COLORS.surface : PDF_COLORS.white,
      });

      let colX = PAGE_MARGIN;
      for (let c = 0; c < columns.length; c++) {
        const col = columns[c];
        const cell = prepared.cellLines[c];
        for (let l = 0; l < cell.lines.length; l++) {
          const line = cell.lines[l];
          const textW = cell.font.widthOfTextAtSize(line, fontSize);
          let drawX = colX + cellPadX;
          if (col.align === 'right') {
            drawX = colX + col.width - cellPadX - textW;
          } else if (col.align === 'center') {
            drawX = colX + (col.width - textW) / 2;
          }
          const lineY = topY - cellPadY - 0.78 * fontSize - l * rowLineHeight;
          this.page.drawText(line, {
            x: drawX,
            y: lineY,
            size: fontSize,
            font: cell.font,
            color: cell.color,
          });
        }
        colX += col.width;
      }

      // Row horizontal border + outer left/right border
      this.page.drawLine({
        start: { x: PAGE_MARGIN, y: bottomY },
        end: { x: PAGE_MARGIN + CONTENT_WIDTH, y: bottomY },
        thickness: 0.45,
        color: PDF_COLORS.border,
      });
      this.page.drawLine({
        start: { x: PAGE_MARGIN, y: topY },
        end: { x: PAGE_MARGIN, y: bottomY },
        thickness: 0.45,
        color: PDF_COLORS.border,
      });
      this.page.drawLine({
        start: { x: PAGE_MARGIN + CONTENT_WIDTH, y: topY },
        end: { x: PAGE_MARGIN + CONTENT_WIDTH, y: bottomY },
        thickness: 0.45,
        color: PDF_COLORS.border,
      });

      this.cursorY = bottomY;
    }

    this.cursorY -= 10;
  }

  /**
   * Renders potentially very long multi-paragraph text across as many pages as needed,
   * never splitting words or overflowing margins.
   */
  drawParagraphBlock(rawText: string, options: DrawParagraphBlockOptions = {}): void {
    const fontSize = options.fontSize ?? 8.5;
    const lineHeight = options.lineHeight ?? fontSize * 1.45;
    const textColor = options.textColor ?? PDF_COLORS.textDark;
    const leftBarColor = options.leftBarColor ?? PDF_COLORS.navyLight;
    const backgroundColor = options.backgroundColor ?? PDF_COLORS.surface;
    const paddingX = options.paddingX ?? 10;
    const paddingY = options.paddingY ?? 7;

    const usableWidth = CONTENT_WIDTH - paddingX * 2;
    const lines = wrapTextToLines(rawText, this.regular, fontSize, usableWidth);

    // Ensure at least header + 2 lines fit before starting on current page
    this.ensureSpace(paddingY * 2 + lineHeight * Math.min(2, lines.length) + 6);

    let index = 0;
    let firstChunk = true;

    while (index < lines.length) {
      if (!firstChunk) {
        this.addNewPage();
        if (options.continuationTitle) {
          this.drawSubheading(options.continuationTitle, 20);
        }
      }

      const availableForLines = this.cursorY - BODY_BOTTOM_Y - paddingY * 2;
      const maxLinesOnPage = Math.max(1, Math.floor(availableForLines / lineHeight));
      const sliceEnd = Math.min(lines.length, index + maxLinesOnPage);
      const chunk = lines.slice(index, sliceEnd);

      const boxHeight = paddingY * 2 + fontSize + Math.max(0, chunk.length - 1) * lineHeight;
      const topY = this.cursorY;
      const bottomY = topY - boxHeight;

      this.page.drawRectangle({
        x: PAGE_MARGIN,
        y: bottomY,
        width: CONTENT_WIDTH,
        height: boxHeight,
        color: backgroundColor,
        borderColor: PDF_COLORS.border,
        borderWidth: 0.5,
      });
      this.page.drawRectangle({
        x: PAGE_MARGIN,
        y: bottomY,
        width: 2.5,
        height: boxHeight,
        color: leftBarColor,
      });

      for (let i = 0; i < chunk.length; i++) {
        const line = chunk[i];
        if (line.length > 0) {
          const lineY = topY - paddingY - 0.78 * fontSize - i * lineHeight;
          this.page.drawText(line, {
            x: PAGE_MARGIN + paddingX,
            y: lineY,
            size: fontSize,
            font: this.regular,
            color: textColor,
          });
        }
      }

      this.cursorY = bottomY - 8;
      index = sliceEnd;
      firstChunk = false;
    }
  }

  finalizeFooters(fullFingerprintSha256: string): void {
    const pages = this.doc.getPages();
    const total = pages.length;
    const cleanSha = (fullFingerprintSha256 || '').trim();
    const abbrSha = cleanSha.length > 16 ? `${cleanSha.slice(0, 16)}…` : (cleanSha || '—');

    for (let i = 0; i < total; i++) {
      const p = pages[i];
      p.drawLine({
        start: { x: PAGE_MARGIN, y: 42 },
        end: { x: A4_WIDTH - PAGE_MARGIN, y: 42 },
        thickness: 0.6,
        color: PDF_COLORS.border,
      });

      const leftText = sanitizePdfText('Simulador RITS · Estimació didàctica', this.regular);
      p.drawText(leftText, {
        x: PAGE_MARGIN,
        y: 28,
        size: 7.5,
        font: this.regular,
        color: PDF_COLORS.textMuted,
      });

      const centerText = sanitizePdfText(`SHA-256: ${abbrSha}`, this.regular);
      const centerW = this.regular.widthOfTextAtSize(centerText, 7.5);
      p.drawText(centerText, {
        x: (A4_WIDTH - centerW) / 2,
        y: 28,
        size: 7.5,
        font: this.regular,
        color: PDF_COLORS.textMuted,
      });

      const rightText = sanitizePdfText(`Pàgina ${i + 1} de ${total}`, this.bold);
      const rightW = this.bold.widthOfTextAtSize(rightText, 7.5);
      p.drawText(rightText, {
        x: A4_WIDTH - PAGE_MARGIN - rightW,
        y: 28,
        size: 7.5,
        font: this.bold,
        color: PDF_COLORS.navy,
      });
    }
  }
}
