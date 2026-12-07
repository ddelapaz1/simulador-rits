/**
 * Auditoria del catàleg (C14 i C15).
 *
 * - Llista els camps amb valor didàctic de reserva (`unknownFields`) ordenats per
 *   prioritat: primer els que afecten el balanç de nivells (figura de soroll, nivell
 *   màxim, pèrdues de pas Z, atenuacions…), que són els que cal buscar a les fitxes.
 * - Llista els preus didàctics i els preus amb més de 12 mesos d'antiguitat.
 *
 * Ús: `npm run catalog:audit` (opcional: `-- --date 2026-12-07` per fixar la data).
 */
import { CATALOG_ITEMS, isPriceStale, priceAgeMonths, unknownFieldPriority } from '../src/catalog';
import type { UnknownFieldPriority } from '../src/catalog';

const dateArgIndex = process.argv.indexOf('--date');
const now = dateArgIndex > 0 ? new Date(process.argv[dateArgIndex + 1]) : new Date();

const PRIORITY_ORDER: Record<UnknownFieldPriority, number> = { high: 0, medium: 1, low: 2 };
const PRIORITY_LABEL: Record<UnknownFieldPriority, string> = {
  high: 'ALTA (balanç de nivells)',
  medium: 'MITJANA',
  low: 'BAIXA',
};

const unknownRows = CATALOG_ITEMS.flatMap((model) =>
  model.unknownFields.map((uf) => ({ model, uf, priority: unknownFieldPriority(uf.field) })),
).sort(
  (a, b) =>
    PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority] ||
    Number(a.model.isDidactic) - Number(b.model.isDidactic) ||
    a.model.id.localeCompare(b.model.id),
);

console.log(`# Auditoria del catàleg (${now.toISOString().slice(0, 10)})\n`);
console.log(`## Camps amb valor didàctic de reserva (${unknownRows.length})\n`);
let current: UnknownFieldPriority | null = null;
for (const { model, uf, priority } of unknownRows) {
  if (priority !== current) {
    current = priority;
    console.log(`\n### Prioritat ${PRIORITY_LABEL[priority]}\n`);
  }
  const kind = model.isDidactic ? 'didàctic' : 'comercial';
  console.log(
    `- ${model.id} (${kind}) · ${uf.field} = ${uf.didacticFallbackValue} ${uf.unit}\n    ${uf.reasonCa}`,
  );
}

const priced = CATALOG_ITEMS.filter((m) => m.price);
const didacticPrices = priced.filter((m) => m.price!.isDidactic);
const stalePrices = priced.filter((m) => isPriceStale(m.price!.date, now));
const withoutPrice = CATALOG_ITEMS.filter((m) => !m.price);

console.log(`\n## Preus didàctics (${didacticPrices.length} de ${priced.length})\n`);
for (const m of didacticPrices) {
  console.log(`- ${m.id}: ${m.price!.amountEur.toFixed(2)} € · ${m.price!.source} (${m.price!.date})`);
}

console.log(`\n## Preus desactualitzats (> 12 mesos) (${stalePrices.length})\n`);
for (const m of stalePrices) {
  const age = priceAgeMonths(m.price!.date, now);
  console.log(`- ${m.id}: ${m.price!.amountEur.toFixed(2)} € del ${m.price!.date} (${age ?? '?'} mesos)`);
}

console.log(`\n## Models sense preu (${withoutPrice.length})\n`);
for (const m of withoutPrice) console.log(`- ${m.id}`);
