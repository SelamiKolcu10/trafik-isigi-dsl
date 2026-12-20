import type { Grammar } from '../grammar/grammar';
import { firstWithLookahead, type FirstFollow } from '../grammar/first-follow';
import { compareItems, itemKey, nextSymbol, type Item } from './item';

/**
 * closure(I): [A → α·Bβ, a] ∈ I ise, her B → γ kuralı ve FIRST(βa) içindeki her b için
 * [B → ·γ, b] eklenir. Yeni item kalmayana kadar tekrarlanır. Sonuç sıralıdır.
 */
export function closure(g: Grammar, ff: FirstFollow, items: readonly Item[]): Item[] {
  const set = new Map<string, Item>();
  const work: Item[] = [];
  for (const it of items) {
    const k = itemKey(it);
    if (!set.has(k)) {
      set.set(k, it);
      work.push(it);
    }
  }
  while (work.length) {
    const it = work.pop()!;
    const B = nextSymbol(g, it);
    if (B === undefined || !g.isNonterminal(B)) continue;
    const beta = g.productions[it.prod].rhs.slice(it.dot + 1);
    const lookaheads = firstWithLookahead(ff, beta, it.la);
    for (const p of g.byLhs.get(B)!) {
      for (const b of lookaheads) {
        const n: Item = { prod: p.id, dot: 0, la: b };
        const k = itemKey(n);
        if (!set.has(k)) {
          set.set(k, n);
          work.push(n);
        }
      }
    }
  }
  return [...set.values()].sort(compareItems);
}

/** goto(I, X): noktası X'in önünde olan item'larda nokta X'in üzerinden kaydırılır, ardından closure alınır. */
export function goto(g: Grammar, ff: FirstFollow, items: readonly Item[], X: string): Item[] {
  const kernel = items
    .filter((it) => nextSymbol(g, it) === X)
    .map((it) => ({ prod: it.prod, dot: it.dot + 1, la: it.la }));
  return kernel.length ? closure(g, ff, kernel) : [];
}
