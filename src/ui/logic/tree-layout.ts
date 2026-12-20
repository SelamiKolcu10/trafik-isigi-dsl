/**
 * Parse ormanının yerleşimi (saf TS; çizim katmanı SVG ya da react-native-svg olabilir).
 *
 * Kural: yapraklar en alt satırda girdi sırasıyla dizilir; iç düğüm çocuklarının yatay ortasında
 * ve en yüksek çocuğunun bir satır üstünde durur. Böylece shift sağa yeni bir yaprak ekler,
 * reduce mevcut düğümleri kıpırdatmadan üstlerine bir ebeveyn koyar: ağaç aşağıdan yukarı büyür.
 */
import type { ParseNode } from '../../core/pipeline';

export const NODE_DX = 96; // yapraklar arası yatay mesafe
export const NODE_DY = 64; // satırlar arası dikey mesafe

export interface LaidNode {
  id: number;
  x: number;
  /** Yapraklar y = 0'da; ebeveynler negatif y'de (yukarıda). */
  y: number;
  label: string;
  /** İç düğümde kural numarası (`P16`), yaprakta lexeme (tür ile aynı değilse). */
  sub?: string;
  leaf: boolean;
}

export interface LaidLink {
  parent: number;
  child: number;
}

export interface Layout {
  nodes: LaidNode[];
  links: LaidLink[];
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

export function layoutForest(rootIds: readonly number[], nodes: ReadonlyMap<number, ParseNode>): Layout {
  const out: LaidNode[] = [];
  const links: LaidLink[] = [];
  let leafIndex = 0;

  /** Düğümü yerleştirir, [x, yükseklik] döner (sonradan çocukların ardından = postorder). */
  const place = (n: ParseNode): [number, number] => {
    if (n.children.length === 0) {
      const x = leafIndex++ * NODE_DX;
      const lexeme = n.token?.lexeme ?? '';
      out.push({
        id: n.id,
        x,
        y: 0,
        label: n.symbol,
        sub: lexeme && lexeme !== n.symbol ? lexeme : undefined,
        leaf: n.token !== undefined,
      });
      return [x, 0];
    }
    let sumX = 0;
    let height = 0;
    for (const c of n.children) {
      const [cx, ch] = place(c);
      sumX += cx;
      height = Math.max(height, ch + 1);
      links.push({ parent: n.id, child: c.id });
    }
    const x = sumX / n.children.length;
    out.push({ id: n.id, x, y: -height * NODE_DY, label: n.symbol, sub: `P${n.production}`, leaf: false });
    return [x, height];
  };

  for (const id of rootIds) {
    const n = nodes.get(id);
    if (n) place(n);
  }

  let minX = 0;
  let maxX = 0;
  let minY = 0;
  for (const n of out) {
    minX = Math.min(minX, n.x);
    maxX = Math.max(maxX, n.x);
    minY = Math.min(minY, n.y);
  }
  return { nodes: out, links, minX, maxX, minY, maxY: 0 };
}
