/**
 * LR(1) otomatının (114 durum) katmanlı yerleşimi ve item listesi biçimlendirmesi (saf TS).
 * Sütun = I0'dan BFS derinliği; sütun içi sıra, ebeveynlerin ortalama sırasına göre (barycenter) iki turda düzenlenir.
 */
import { formatItem, isKernelItem, type Automaton, type Grammar, type ItemSet } from '../../core/pipeline';

export const AUTO_DX = 120;
export const AUTO_DY = 34;
export const AUTO_R = 13;
const PAD = 30;

export interface AutoNode {
  id: number;
  x: number;
  y: number;
  depth: number;
  accessSymbol?: string;
}

export interface AutoEdge {
  from: number;
  to: number;
  symbol: string;
  /** Hedef, kaynağın sağındaki sütunda değil (geri/aynı sütun kenarı) → eğri çizilir. */
  back: boolean;
}

export interface AutomatonLayout {
  nodes: AutoNode[]; // id sırasıyla (nodes[i].id === i)
  edges: AutoEdge[];
  width: number;
  height: number;
}

export function layoutAutomaton(a: Automaton): AutomatonLayout {
  const n = a.states.length;
  const depth = new Array<number>(n).fill(-1);
  depth[0] = 0;
  const queue = [0];
  for (let q = 0; q < queue.length; q++) {
    const i = queue[q];
    for (const j of a.transitions[i].values())
      if (depth[j] < 0) {
        depth[j] = depth[i] + 1;
        queue.push(j);
      }
  }

  const parents: number[][] = Array.from({ length: n }, () => []);
  a.transitions.forEach((m, i) => m.forEach((j) => parents[j].push(i)));

  const columns: number[][] = [];
  for (let i = 0; i < n; i++) (columns[depth[i]] ??= []).push(i);

  const order = new Array<number>(n).fill(0);
  const renumber = () => columns.forEach((col) => col.forEach((id, k) => (order[id] = k)));
  renumber();
  for (let sweep = 0; sweep < 2; sweep++) {
    for (let d = 1; d < columns.length; d++) {
      const bary = (id: number) => {
        const ps = parents[id].filter((p) => depth[p] < d);
        return ps.length ? ps.reduce((s, p) => s + order[p], 0) / ps.length : order[id];
      };
      columns[d].sort((x, y) => bary(x) - bary(y) || x - y);
      columns[d].forEach((id, k) => (order[id] = k));
    }
  }

  const tallest = Math.max(...columns.map((c) => c.length));
  const nodes: AutoNode[] = a.states.map((s) => {
    const col = columns[depth[s.id]];
    // Sütunlar dikeyde ortalanır.
    const offset = ((tallest - col.length) * AUTO_DY) / 2;
    return {
      id: s.id,
      depth: depth[s.id],
      x: PAD + depth[s.id] * AUTO_DX,
      y: PAD + offset + order[s.id] * AUTO_DY,
      accessSymbol: s.accessSymbol,
    };
  });

  const edges: AutoEdge[] = [];
  a.transitions.forEach((m, i) =>
    m.forEach((j, symbol) => edges.push({ from: i, to: j, symbol, back: depth[j] !== depth[i] + 1 })),
  );

  return {
    nodes,
    edges,
    width: PAD * 2 + (columns.length - 1) * AUTO_DX,
    height: PAD * 2 + (tallest - 1) * AUTO_DY,
  };
}

/** Kenar yolu: ileri kenar hafif eğri, geri/aynı sütun kenarı belirgin yay. */
export function autoEdgePath(a: AutoNode, b: AutoNode, back: boolean): string {
  if (a.id === b.id) {
    const y = a.y - AUTO_R;
    return `M ${a.x - 6} ${y} C ${a.x - 22} ${y - 26}, ${a.x + 22} ${y - 26}, ${a.x + 6} ${y}`;
  }
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const sx = a.x + (dx / len) * AUTO_R;
  const sy = a.y + (dy / len) * AUTO_R;
  const tx = b.x - (dx / len) * AUTO_R;
  const ty = b.y - (dy / len) * AUTO_R;
  const bend = back ? Math.min(80, 20 + len * 0.2) : 0;
  if (!bend) return `M ${sx} ${sy} L ${tx} ${ty}`;
  const cx = (sx + tx) / 2 + (-dy / len) * bend;
  const cy = (sy + ty) / 2 + (dx / len) * bend;
  return `M ${sx} ${sy} Q ${cx} ${cy} ${tx} ${ty}`;
}

export interface ItemRow {
  prod: number;
  dot: number;
  lookaheads: string[];
  kernel: boolean;
  /** `[A → α·β, a/b/c]` */
  text: string;
}

/** Aynı çekirdekli item'lar lookahead'leri birleştirilerek tek satır olur; kernel item'lar üstte. */
export function groupItems(state: ItemSet, g: Grammar): ItemRow[] {
  const rows = new Map<string, ItemRow>();
  for (const it of state.items) {
    const key = `${it.prod}.${it.dot}`;
    const row = rows.get(key);
    if (row) row.lookaheads.push(it.la);
    else rows.set(key, { prod: it.prod, dot: it.dot, lookaheads: [it.la], kernel: isKernelItem(it), text: '' });
  }
  const list = [...rows.values()];
  for (const r of list) {
    const full = formatItem(g, { prod: r.prod, dot: r.dot, la: r.lookaheads.join(' / ') });
    r.text = full;
  }
  return list.sort((x, y) => Number(y.kernel) - Number(x.kernel) || x.prod - y.prod || x.dot - y.dot);
}
