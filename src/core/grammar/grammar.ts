/**
 * Gramer veri olarak tutulur. LR(1) tablo üreteci herhangi bir `Grammar` ile çalışır.
 * Kural 0 her zaman artırılmış başlangıç kuralıdır: S' → start.
 */

export interface Production {
  id: number;
  lhs: string;
  rhs: string[]; // boş dizi = ε
}

export interface Grammar {
  name: string;
  start: string; // artırılmış başlangıç sembolü (S')
  productions: Production[];
  terminals: string[]; // '$' en sonda
  nonterminals: string[]; // S' ilk sırada
  /** Sembol bir nonterminal mi? */
  isNonterminal(sym: string): boolean;
  /** lhs → o sembolün kuralları */
  byLhs: ReadonlyMap<string, Production[]>;
}

export const AUGMENTED_START = "S'";
export const END_MARKER = '$';

/**
 * @param start  kullanıcı grameri başlangıç sembolü
 * @param rules  [lhs, "boşlukla ayrılmış rhs"] (boş string = ε). Sıra kural numaralarını belirler (1'den başlar).
 */
export function makeGrammar(name: string, start: string, rules: ReadonlyArray<readonly [string, string]>): Grammar {
  const productions: Production[] = [{ id: 0, lhs: AUGMENTED_START, rhs: [start] }];
  rules.forEach(([lhs, rhs], i) => {
    productions.push({ id: i + 1, lhs, rhs: rhs.trim() === '' ? [] : rhs.trim().split(/\s+/) });
  });

  const nonterminals: string[] = [];
  for (const p of productions) if (!nonterminals.includes(p.lhs)) nonterminals.push(p.lhs);
  const ntSet = new Set(nonterminals);

  const terminals: string[] = [];
  for (const p of productions)
    for (const s of p.rhs) if (!ntSet.has(s) && !terminals.includes(s)) terminals.push(s);
  terminals.push(END_MARKER);

  const byLhs = new Map<string, Production[]>();
  for (const p of productions) {
    if (!byLhs.has(p.lhs)) byLhs.set(p.lhs, []);
    byLhs.get(p.lhs)!.push(p);
  }

  for (const p of productions)
    for (const s of p.rhs)
      if (!ntSet.has(s) && /^[a-z]/.test(s)) throw new Error(`Gramer hatası: '${s}' için kural yok (kural ${p.id})`);

  return { name, start: AUGMENTED_START, productions, terminals, nonterminals, isNonterminal: (s) => ntSet.has(s), byLhs };
}

/** Bölüm 3.3'teki dondurulmuş gramer (kural numaraları ARCHITECTURE.md ile birebir aynı). */
export const TRAFFIC_RULES = [
  ['program', 'INTERSECTION ID { decl_list stmt_list }'], //  1
  ['decl_list', 'decl_list decl'], //  2
  ['decl_list', 'decl'], //  3
  ['decl', 'ROAD dir ;'], //  4
  ['decl', 'ROAD dir RATE NUMBER ;'], //  5
  ['dir', 'NORTH'], //  6
  ['dir', 'SOUTH'], //  7
  ['dir', 'EAST'], //  8
  ['dir', 'WEST'], //  9
  ['stmt_list', 'stmt_list stmt'], // 10
  ['stmt_list', 'stmt'], // 11
  ['stmt', 'phase_stmt'], // 12
  ['stmt', 'allred_stmt'], // 13
  ['stmt', 'if_stmt'], // 14
  ['stmt', 'repeat_stmt'], // 15
  ['phase_stmt', 'PHASE road_list color duration ;'], // 16
  ['road_list', 'road_list , dir'], // 17
  ['road_list', 'dir'], // 18
  ['color', 'GREEN'], // 19
  ['color', 'YELLOW'], // 20
  ['color', 'RED'], // 21
  ['duration', 'NUMBER'], // 22
  ['duration', '- NUMBER'], // 23
  ['allred_stmt', 'ALL RED duration ;'], // 24
  ['if_stmt', 'IF cond block'], // 25
  ['if_stmt', 'IF cond block ELSE block'], // 26
  ['if_stmt', 'IF cond block ELSE if_stmt'], // 27
  ['block', '{ stmt_list }'], // 28
  ['repeat_stmt', 'REPEAT NUMBER block'], // 29
  ['cond', 'cond OR and_cond'], // 30
  ['cond', 'and_cond'], // 31
  ['and_cond', 'and_cond AND rel'], // 32
  ['and_cond', 'rel'], // 33
  ['rel', 'operand relop operand'], // 34
  ['rel', '( cond )'], // 35
  ['operand', 'QUEUE dir'], // 36
  ['operand', 'NUMBER'], // 37
  ['relop', '>'], // 38
  ['relop', '<'], // 39
  ['relop', '>='], // 40
  ['relop', '<='], // 41
  ['relop', '=='], // 42
  ['relop', '!='], // 43
] as const;

export const TRAFFIC_GRAMMAR: Grammar = makeGrammar('Trafik Işığı DSL', 'program', TRAFFIC_RULES);

/** Kural numarası, ok ve sağ taraf: `16  phase_stmt → PHASE road_list color duration ;` */
export function formatProduction(p: Production): string {
  return `${p.lhs} → ${p.rhs.length ? p.rhs.join(' ') : 'ε'}`;
}

export function formatBNF(g: Grammar): string {
  const width = Math.max(...g.nonterminals.map((n) => n.length));
  let prevLhs = '';
  return g.productions
    .map((p) => {
      const lhs = p.lhs === prevLhs ? ' '.repeat(width) + ' |' : p.lhs.padEnd(width) + ' →';
      prevLhs = p.lhs;
      return `${String(p.id).padStart(2)}  ${lhs} ${p.rhs.length ? p.rhs.join(' ') : 'ε'}`;
    })
    .join('\n');
}
