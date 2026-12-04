import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CATALOG_ITEMS } from '../src/catalog';
import { CATALOG_VERSION, DEFAULT_ICT_PROFILE_DATE, type CatalogEquipmentModel } from '../src/contracts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const ROOT_DIR = resolve(__dirname, '..');
const OUTPUT_PATH = resolve(ROOT_DIR, 'docs/fuentes.md');

function escapeCell(value: string | number | undefined | null): string {
  if (value === undefined || value === null || value === '') return '—';
  return String(value).replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');
}

function formatPrice(item: CatalogEquipmentModel): string {
  if (!item.price) return 'No declarat';
  const amount = `${item.price.amountEur.toFixed(2)} €`;
  const kind = item.price.isDidactic ? 'Didàctic' : 'Oficial';
  return `${amount} (${kind} — ${item.price.source})`;
}

function formatOutputMethod(item: CatalogEquipmentModel): string {
  if (!item.rfSpecs.maxOutputMethod) return '—';
  const maxOut = item.rfSpecs.maxOutputDbuv !== undefined ? `${item.rfSpecs.maxOutputDbuv} dBµV` : '';
  return `${maxOut} \`${item.rfSpecs.maxOutputMethod}\``.trim();
}

function buildFuentesMarkdown(items: CatalogEquipmentModel[]): string {
  const commercial = items.filter((item) => !item.isDidactic);
  const didactic = items.filter((item) => item.isDidactic);
  const unknownRows = items.flatMap((item) =>
    item.unknownFields.map((uf) => ({ item, uf })),
  );

  const lines: string[] = [];
  lines.push('# Fonts tècniques, proves de sortida màxima i camps didàctics del catàleg');
  lines.push('');
  lines.push(`- **Versió del catàleg:** \`${CATALOG_VERSION}\``);
  lines.push(`- **Data base de consulta documental:** \`${DEFAULT_ICT_PROFILE_DATE}\``);
  lines.push(`- **Total d'equips actius en Fase 1:** ${items.length} (${commercial.length} comercials, ${didactic.length} didàctics)`);
  lines.push('- **Principi d’integritat documental:** cap dada tècnica ni tarifa comercial s’inventa. Quan una fitxa oficial no publica un paràmetre requerit pel motor RF (p. ex. pèrdua de pas en Z o nivell màxim d’entrada) o no inclou PVP vigent, es declara explícitament a `unknownFields` i/o `price.isDidactic = true`.');
  lines.push('');
  lines.push('> Document generat automàticament amb `npx tsx scripts/generate-fuentes-doc.ts` (`npm run docs:fuentes`) a partir de `src/catalog/`.');
  lines.push('');

  lines.push('## 1. Catàleg comercial verificat');
  lines.push('');
  lines.push('| ID | Família | Fabricant i referència | Sortida màx. / mètode | Preu / tarifa | Fitxa principal |');
  lines.push('| --- | --- | --- | --- | --- | --- |');
  for (const item of commercial) {
    const familyLabel = item.subtype ? `${item.family} (${item.subtype})` : item.family;
    const primaryUrl = item.datasheetUrl ?? item.provenance[0]?.url;
    const urlText = primaryUrl ? `[Enllaç](${primaryUrl})` : 'Document codificat';
    lines.push(
      `| \`${item.id}\` | \`${familyLabel}\` | ${escapeCell(item.manufacturer)} ${escapeCell(item.reference)} | ${formatOutputMethod(item)} | ${escapeCell(formatPrice(item))} | ${urlText} |`,
    );
  }
  lines.push('');

  lines.push('## 2. Models didàctics de referència i frontera RITS');
  lines.push('');
  lines.push('| ID | Família | Referència | Descripció funcional | Preu didàctic |');
  lines.push('| --- | --- | --- | --- | --- |');
  for (const item of didactic) {
    const familyLabel = item.subtype ? `${item.family} (${item.subtype})` : item.family;
    lines.push(
      `| \`${item.id}\` | \`${familyLabel}\` | ${escapeCell(item.reference)} | ${escapeCell(item.descriptionCa)} | ${escapeCell(formatPrice(item))} |`,
    );
  }
  lines.push('');

  lines.push('## 3. Taula explícita de camps desconeguts (`unknownFields`) i valors didàctics');
  lines.push('');
  lines.push('| ID equip | Fabricant i model | Camp | Valor didàctic aplicat | Unitat | Motiu / referència documental |');
  lines.push('| --- | --- | --- | --- | --- | --- |');
  for (const { item, uf } of unknownRows) {
    lines.push(
      `| \`${item.id}\` | ${escapeCell(item.manufacturer)} ${escapeCell(item.reference)} | \`${uf.field}\` | ${escapeCell(uf.didacticFallbackValue)} | ${escapeCell(uf.unit)} | ${escapeCell(uf.reasonCa)} |`,
    );
  }
  lines.push('');

  lines.push('## 4. Traçabilitat detallada per paràmetre (`provenance`)');
  lines.push('');
  for (const item of commercial) {
    lines.push(`### \`${item.id}\` — ${item.manufacturer} ${item.reference}`);
    lines.push('');
    const hasMeta = Boolean(item.datasheetUrl || item.dimensionsMm);
    if (item.datasheetUrl) {
      lines.push(`- **Fitxa / catàleg PDF:** ${item.datasheetUrl}`);
    }
    if (item.dimensionsMm) {
      lines.push(`- **Dimensions:** ${item.dimensionsMm.width} × ${item.dimensionsMm.height} × ${item.dimensionsMm.depth} mm`);
    }
    if (hasMeta) {
      lines.push('');
    }
    lines.push('| Camp | Valor | Unitat | Document | Revisió | Ubicació | Data consulta | URL |');
    lines.push('| --- | --- | --- | --- | --- | --- | --- | --- |');
    for (const p of item.provenance) {
      const notesSuffix = p.notes ? ` (${escapeCell(p.notes)})` : '';
      lines.push(
        `| \`${p.field}\` | ${escapeCell(p.value)}${notesSuffix} | ${escapeCell(p.unit)} | \`${escapeCell(p.documentCode)}\` | ${escapeCell(p.revision)} | ${escapeCell(p.location)} | ${escapeCell(p.consultedAt)} | [Font](${p.url}) |`,
      );
    }
    lines.push('');
  }

  return `${lines.join('\n').trimEnd()}\n`;
}

function main(): void {
  const markdown = buildFuentesMarkdown(CATALOG_ITEMS);
  mkdirSync(dirname(OUTPUT_PATH), { recursive: true });
  writeFileSync(OUTPUT_PATH, markdown, 'utf8');
  console.log(`Generated ${OUTPUT_PATH} (${CATALOG_ITEMS.length} catalog items).`);
}

main();
