import type { Pos, Token } from '../lexer/tokens';

/** Somut parse tree (CST): gramerdeki her kural bir iç düğüme karşılık gelir. */
export interface ParseNode {
  id: number;
  symbol: string; // 'phase_stmt' veya 'NUMBER'
  production?: number; // iç düğümlerde kural numarası
  token?: Token; // yapraklarda
  children: ParseNode[];
  span: { from: Pos; to: Pos };
}

export const isLeaf = (n: ParseNode) => n.token !== undefined;

/**
 * Sol özyinelemeli listeyi düzleştirir: `L → L x | x` ve `L → L , x | x`.
 * Örnek: flattenList(stmt_list) → stmt düğümleri (kaynak sırasıyla).
 */
export function flattenList(node: ParseNode): ParseNode[] {
  const out: ParseNode[] = [];
  let cur: ParseNode = node;
  while (cur.children.length > 1 && cur.children[0].symbol === node.symbol) {
    out.push(cur.children[cur.children.length - 1]);
    cur = cur.children[0];
  }
  out.push(cur.children[0]);
  return out.reverse();
}

/** İlk yaprağın token'ı (`dir`, `color`, `relop` gibi zincir düğümlerinden değeri almak için). */
export function firstToken(node: ParseNode): Token {
  let cur = node;
  while (!cur.token) cur = cur.children[0];
  return cur.token;
}

export function child(node: ParseNode, symbol: string, nth = 0): ParseNode {
  const found = node.children.filter((c) => c.symbol === symbol)[nth];
  if (!found) throw new Error(`${node.symbol} düğümünde '${symbol}' çocuğu yok`);
  return found;
}

export function walk(node: ParseNode, visit: (n: ParseNode) => void): void {
  visit(node);
  for (const c of node.children) walk(c, visit);
}

export function findNode(root: ParseNode, id: number): ParseNode | undefined {
  let found: ParseNode | undefined;
  walk(root, (n) => {
    if (n.id === id) found = n;
  });
  return found;
}

/** Ağacı metin olarak çizer: iç düğümler `phase_stmt · P16`, yapraklar `NUMBER '30'`. */
export function printTree(root: ParseNode): string {
  const lines: string[] = [];
  const label = (n: ParseNode) =>
    n.token
      ? n.token.lexeme === n.symbol
        ? `${n.symbol}`
        : `${n.symbol} '${n.token.lexeme}'`
      : `${n.symbol} · P${n.production}`;
  const rec = (n: ParseNode, prefix: string, last: boolean, top: boolean) => {
    lines.push(top ? label(n) : `${prefix}${last ? '└─ ' : '├─ '}${label(n)}`);
    const nextPrefix = top ? '' : prefix + (last ? '   ' : '│  ');
    n.children.forEach((c, i) => rec(c, nextPrefix, i === n.children.length - 1, false));
  };
  rec(root, '', true, true);
  return lines.join('\n');
}
