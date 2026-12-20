import { END_MARKER, type Grammar } from '../grammar/grammar';
import type { FirstFollow } from '../grammar/first-follow';
import { closure, goto } from './closure-goto';
import { coreKey, itemKey, nextSymbol, type Item } from './item';

export interface ItemSet {
  id: number;
  items: Item[]; // sıralı
  /** Bu duruma hangi sembolle gelindi (I0 için undefined). Diyagramda etiket olarak kullanılır. */
  accessSymbol?: string;
}

export interface Automaton {
  grammar: Grammar;
  states: ItemSet[];
  /** transitions[i]: sembol → hedef durum (eklenme sırası korunur) */
  transitions: Map<string, number>[];
}

const setKey = (items: readonly Item[]) => items.map(itemKey).join('|');

/**
 * Kanonik LR(1) item set koleksiyonu.
 * I0 = closure([S' → ·program, $]) durumundan başlanır, BFS ile yeni durum kalmayana kadar genişletilir.
 * Durum numaraları keşif sırasına göre verilir, bu yüzden her çalıştırmada aynıdır.
 */
export function buildAutomaton(g: Grammar, ff: FirstFollow): Automaton {
  const I0 = closure(g, ff, [{ prod: 0, dot: 0, la: END_MARKER }]);
  const states: ItemSet[] = [{ id: 0, items: I0 }];
  const index = new Map<string, number>([[setKey(I0), 0]]);
  const transitions: Map<string, number>[] = [new Map()];

  for (let i = 0; i < states.length; i++) {
    const symbols: string[] = [];
    for (const it of states[i].items) {
      const X = nextSymbol(g, it);
      if (X !== undefined && !symbols.includes(X)) symbols.push(X);
    }
    for (const X of symbols) {
      const target = goto(g, ff, states[i].items, X);
      const k = setKey(target);
      let j = index.get(k);
      if (j === undefined) {
        j = states.length;
        index.set(k, j);
        states.push({ id: j, items: target, accessSymbol: X });
        transitions.push(new Map());
      }
      transitions[i].set(X, j);
    }
  }
  return { grammar: g, states, transitions };
}

/** Lookahead'ler atıldığında kalan farklı çekirdek sayısı = LALR(1) durum sayısı. */
export function lalrStateCount(a: Automaton): number {
  const cores = new Set<string>();
  for (const s of a.states) cores.add([...new Set(s.items.map(coreKey))].join('|'));
  return cores.size;
}

/** Kernel item'lar: I0'daki başlangıç item'ı ya da noktası başta olmayanlar (diyagramda öne çıkarılır). */
export function isKernelItem(it: Item): boolean {
  return it.dot > 0 || it.prod === 0;
}
