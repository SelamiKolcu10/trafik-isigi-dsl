/**
 * Sadeleştirilmiş ağaç görünümü (saf TS). Somut ağaç (CST) aynen kalır; yalnızca gösterim için:
 *  - noktalama yaprakları (`; , { } ( )`) gizlenir,
 *  - tek çocuklu iç düğüm zincirleri tek düğüme iner: `stmt › phase_stmt` (alt etiket en alttaki kural),
 *  - tek yapraklı iç düğüm o yaprağa iner (`dir → NORTH` yerine `NORTH`).
 * Görünen düğüm, zincirin en üstündeki düğümün id'sini taşır; gizlenen her id `alias` ile görünen bir ataya eşlenir.
 * Böylece adım vurgusu, seçim ve editör aralığı tam görünümdeki gibi çalışır.
 */
import type { ParseNode } from '../../core/pipeline';

const PUNCT = new Set([';', ',', '{', '}', '(', ')']);

export const isPunctuationType = (type: string) => PUNCT.has(type);

export interface SimpleForest {
  rootIds: number[];
  nodes: Map<number, ParseNode>;
  /** gizli düğüm id → onu temsil eden görünür düğüm id */
  alias: Map<number, number>;
}

const bottomSymbol = (s: string) => s.slice(s.lastIndexOf('›') + 1).trim();

export function simplifyForest(rootIds: readonly number[], nodes: ReadonlyMap<number, ParseNode>): SimpleForest {
  const out = new Map<number, ParseNode>();
  const alias = new Map<number, number>();

  const hideUnder = (n: ParseNode, to: number) => {
    alias.set(n.id, to);
    for (const c of n.children) hideUnder(c, to);
  };

  const visit = (n: ParseNode): ParseNode | undefined => {
    if (n.token) {
      if (PUNCT.has(n.token.type)) return undefined;
      out.set(n.id, n);
      return n;
    }
    const kids: ParseNode[] = [];
    for (const c of n.children) {
      const v = visit(c);
      if (v) kids.push(v);
      else alias.set(c.id, n.id); // gizli noktalama → ebeveyni
    }
    if (kids.length === 1) {
      const only = kids[0];
      // Zinciri indir: görünen düğüm bu düğümün id'sini alır, alttaki gizlenir.
      out.delete(only.id);
      alias.set(only.id, n.id);
      for (const [k, v] of alias) if (v === only.id) alias.set(k, n.id);
      const merged: ParseNode = only.token
        ? { ...only, id: n.id, span: n.span }
        : { ...only, id: n.id, symbol: `${n.symbol} › ${bottomSymbol(only.symbol)}`, span: n.span };
      out.set(n.id, merged);
      return merged;
    }
    if (kids.length === 0) {
      hideUnder(n, n.id);
      return undefined;
    }
    const node: ParseNode = { ...n, children: kids };
    out.set(n.id, node);
    return node;
  };

  const roots: number[] = [];
  for (const id of rootIds) {
    const n = nodes.get(id);
    if (!n) continue;
    const v = visit(n);
    if (v) roots.push(v.id);
  }
  return { rootIds: roots, nodes: out, alias };
}

/** Gizli id'yi görünür ataya çözer (görünürse kendisi). */
export function visibleId(f: SimpleForest, id: number | undefined): number | undefined {
  if (id === undefined) return undefined;
  let cur = id;
  for (let i = 0; i < 64 && !f.nodes.has(cur); i++) {
    const next = f.alias.get(cur);
    if (next === undefined) return undefined;
    cur = next;
  }
  return f.nodes.has(cur) ? cur : undefined;
}

/** Ormandaki (tam görünüm) yaprak sayısı = o ana kadar okunan token sayısı. */
export function countLeaves(rootIds: readonly number[], nodes: ReadonlyMap<number, ParseNode>): number {
  let k = 0;
  const walk = (n: ParseNode) => {
    if (n.token) k++;
    else n.children.forEach(walk);
  };
  for (const id of rootIds) {
    const n = nodes.get(id);
    if (n) walk(n);
  }
  return k;
}
