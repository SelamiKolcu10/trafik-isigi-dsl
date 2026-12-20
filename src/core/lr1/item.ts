import type { Grammar } from '../grammar/grammar';

/** LR(1) item: [A → α·β, a] */
export interface Item {
  prod: number;
  dot: number;
  la: string; // lookahead terminali
}

export const itemKey = (it: Item): string => `${it.prod}.${it.dot}.${it.la}`;
/** LALR karşılaştırması için lookahead'siz çekirdek. */
export const coreKey = (it: Item): string => `${it.prod}.${it.dot}`;

/** Noktadan sonraki sembol (nokta sondaysa undefined). */
export function nextSymbol(g: Grammar, it: Item): string | undefined {
  return g.productions[it.prod].rhs[it.dot];
}

export function isComplete(g: Grammar, it: Item): boolean {
  return it.dot >= g.productions[it.prod].rhs.length;
}

export function compareItems(a: Item, b: Item): number {
  return a.prod - b.prod || a.dot - b.dot || (a.la < b.la ? -1 : a.la > b.la ? 1 : 0);
}

export function formatItem(g: Grammar, it: Item): string {
  const p = g.productions[it.prod];
  const rhs = [...p.rhs.slice(0, it.dot), '·', ...p.rhs.slice(it.dot)].join(' ');
  return `[${p.lhs} → ${rhs}, ${it.la}]`;
}
