import type { PDFFont } from 'pdf-lib';
import type {
  ActionLogType,
  EvaluationLayer,
  LinkType,
  OverloadFlag,
  RuleStatus,
} from '../contracts';

const encodabilityCache = new WeakMap<PDFFont, Map<string, boolean>>();

function canEncodeChar(font: PDFFont, ch: string): boolean {
  let cache = encodabilityCache.get(font);
  if (!cache) {
    cache = new Map<string, boolean>();
    encodabilityCache.set(font, cache);
  }
  const cached = cache.get(ch);
  if (cached !== undefined) return cached;
  try {
    font.encodeText(ch);
    cache.set(ch, true);
    return true;
  } catch {
    cache.set(ch, false);
    return false;
  }
}

/**
 * Sanitizes text so unexpected characters (e.g. emojis or control chars pasted by users)
 * never break PDF font encoding, while preserving Catalan middle dot (l·l), accents,
 * Greek symbols (Ω, µ), math operators (≤, ≥, ±, →), and €.
 */
export function sanitizePdfText(text: string, font?: PDFFont): string {
  const normalized = text
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/\t/g, '  ')
    // Replace ASCII control chars other than \n
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0009\u000B-\u001F\u007F]/g, ' ');

  if (!font) return normalized;

  let result = '';
  for (const ch of normalized) {
    if (ch === '\n' || canEncodeChar(font, ch)) {
      result += ch;
    } else {
      result += '?';
    }
  }
  return result;
}

function splitLongTokenByWidth(
  token: string,
  font: PDFFont,
  fontSize: number,
  maxWidth: number,
): string[] {
  const pieces: string[] = [];
  let current = '';
  for (const ch of token) {
    const candidate = current + ch;
    if (current.length > 0 && font.widthOfTextAtSize(candidate, fontSize) > maxWidth) {
      pieces.push(current);
      current = ch;
    } else {
      current = candidate;
    }
  }
  if (current.length > 0) pieces.push(current);
  return pieces;
}

/**
 * Wraps text into lines within maxWidth using font metrics without splitting normal words
 * (including Catalan words with middle dot such as "instal·lació" or "col·lectiva").
 */
export function wrapTextToLines(
  rawText: string,
  font: PDFFont,
  fontSize: number,
  maxWidth: number,
): string[] {
  const safeMaxWidth = Math.max(maxWidth, fontSize * 2);
  const text = sanitizePdfText(rawText, font);
  const paragraphs = text.split('\n');
  const lines: string[] = [];

  for (const paragraph of paragraphs) {
    const trimmed = paragraph.trim();
    if (trimmed.length === 0) {
      lines.push('');
      continue;
    }

    const words = trimmed.split(/\s+/);
    let currentLine = '';

    for (const word of words) {
      if (currentLine.length === 0) {
        if (font.widthOfTextAtSize(word, fontSize) <= safeMaxWidth) {
          currentLine = word;
        } else {
          const chunks = splitLongTokenByWidth(word, font, fontSize, safeMaxWidth);
          for (let i = 0; i < chunks.length - 1; i++) {
            lines.push(chunks[i]);
          }
          currentLine = chunks[chunks.length - 1] ?? '';
        }
      } else {
        const candidate = `${currentLine} ${word}`;
        if (font.widthOfTextAtSize(candidate, fontSize) <= safeMaxWidth) {
          currentLine = candidate;
        } else {
          lines.push(currentLine);
          if (font.widthOfTextAtSize(word, fontSize) <= safeMaxWidth) {
            currentLine = word;
          } else {
            const chunks = splitLongTokenByWidth(word, font, fontSize, safeMaxWidth);
            for (let i = 0; i < chunks.length - 1; i++) {
              lines.push(chunks[i]);
            }
            currentLine = chunks[chunks.length - 1] ?? '';
          }
        }
      }
    }

    if (currentLine.length > 0) {
      lines.push(currentLine);
    }
  }

  return lines.length > 0 ? lines : [''];
}

export function truncateToWidth(
  rawText: string,
  font: PDFFont,
  fontSize: number,
  maxWidth: number,
): string {
  const text = sanitizePdfText(rawText, font).replace(/\n/g, ' ');
  if (font.widthOfTextAtSize(text, fontSize) <= maxWidth) return text;
  const ellipsis = '…';
  let acc = '';
  for (const ch of text) {
    const candidate = acc + ch + ellipsis;
    if (font.widthOfTextAtSize(candidate, fontSize) > maxWidth) {
      return acc + ellipsis;
    }
    acc += ch;
  }
  return acc;
}

export function formatNumberCa(
  val: number | null | undefined,
  decimals = 1,
  unit = '',
): string {
  if (val === null || val === undefined || Number.isNaN(val)) return 'No avaluable';
  const formatted = val.toFixed(decimals).replace('.', ',');
  return unit ? `${formatted} ${unit}` : formatted;
}

export function formatSignedDbCa(val: number): string {
  const sign = val >= 0 ? '+' : '−';
  const abs = Math.abs(val).toFixed(1).replace('.', ',');
  return `${sign}${abs} dB`;
}

export function formatCurrencyEur(amount: number): string {
  return `${amount.toFixed(2).replace('.', ',')} €`;
}

export function formatDateTimeCa(isoString?: string): string {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(date.getUTCDate())}/${pad(date.getUTCMonth() + 1)}/${date.getUTCFullYear()} ${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())} UTC`;
}

export function linkTypeLabelCa(linkType: LinkType): string {
  switch (linkType) {
    case 'coax_rg6':
      return 'Cable coaxial RG-6';
    case 'bridge_z':
      return 'Pont Z';
    case 'direct_f':
      return 'Acoblament directe F';
    case 'dc_power':
      return 'Alimentació CC 24 V';
  }
}

export function ruleStatusLabelCa(status: RuleStatus): string {
  switch (status) {
    case 'compleix':
      return 'Compleix';
    case 'no_compleix':
      return 'No compleix';
    case 'no_avaluable':
      return 'No avaluable';
    case 'no_aplica':
      return 'No aplica';
  }
}

export function evaluationLayerLabelCa(layer: EvaluationLayer): string {
  switch (layer) {
    case 'scenario_objective':
      return 'Enunciat';
    case 'equipment_operation':
      return 'Equipament';
    case 'ict_regulation':
      return 'Normativa ICT';
  }
}

export function actionLogTypeLabelCa(type: ActionLogType): string {
  switch (type) {
    case 'equipment_added':
      return 'Equip afegit';
    case 'equipment_removed':
      return 'Equip eliminat';
    case 'equipment_replaced':
      return 'Equip substituït';
    case 'link_created':
      return 'Enllaç creat';
    case 'link_removed':
      return 'Enllaç eliminat';
    case 'setting_changed':
      return 'Paràmetre ajustat';
    case 'measurement_taken':
      return 'Mesura registrada';
    case 'verification_run':
      return 'Verificació executada';
    case 'fault_repaired':
      return 'Avaria reparada';
  }
}

export function overloadFlagLabelCa(flag: OverloadFlag): string {
  switch (flag) {
    case 'input_overload':
      return "Sobrecàrrega d'entrada";
    case 'output_overload':
      return 'Sobrecàrrega de sortida';
    case 'unpowered':
      return 'Sense alimentació';
    case 'psu_overcurrent':
      return 'Sobreconsum font CC';
    case 'channel_collision':
      return 'Col·lisió de canal';
    case 'fault_affected':
      return 'Afectat per avaria';
  }
}
