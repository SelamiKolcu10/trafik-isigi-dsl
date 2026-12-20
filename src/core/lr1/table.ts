import { END_MARKER, formatProduction } from '../grammar/grammar';
import type { Automaton } from './automaton';
import { isComplete } from './item';

export type Action =
  | { kind: 'shift'; to: number }
  | { kind: 'reduce'; prod: number }
  | { kind: 'accept' };

export interface Conflict {
  state: number;
  symbol: string;
  type: 'shift/reduce' | 'reduce/reduce';
  actions: Action[];
  /** Tabloda kalan eylem (shift tercih edilir, reduce/reduce'da küçük kural numarası seçilir). */
  chosen: Action;
}

export interface ParseTable {
  automaton: Automaton;
  terminals: string[];
  nonterminals: string[]; // S' hariç
  action: Map<string, Action>[]; // durum → terminal → eylem
  goto: Map<string, number>[]; // durum → nonterminal → durum
  conflicts: Conflict[];
}

export function formatAction(a: Action): string {
  if (a.kind === 'shift') return `s${a.to}`;
  if (a.kind === 'reduce') return `r${a.prod}`;
  return 'acc';
}

export function describeAction(a: Action, table: ParseTable): string {
  if (a.kind === 'shift') return `shift ${a.to}`;
  if (a.kind === 'reduce')
    return `reduce ${a.prod}: ${formatProduction(table.automaton.grammar.productions[a.prod])}`;
  return 'accept';
}

const sameAction = (a: Action, b: Action) => formatAction(a) === formatAction(b);

const preferred = (a: Action, b: Action): Action => {
  if (a.kind === 'shift') return a;
  if (b.kind === 'shift') return b;
  if (a.kind === 'reduce' && b.kind === 'reduce') return a.prod <= b.prod ? a : b;
  return a;
};

/**
 * ACTION/GOTO tablosu:
 *  - terminal geçişi varsa → shift j
 *  - [A → α·, a] varsa → a sütununa reduce k
 *  - [S' → program·, $] varsa → accept
 *  - nonterminal geçişi varsa → GOTO
 * Aynı hücreye iki farklı eylem düşerse çakışma olarak kaydedilir.
 */
export function buildTable(automaton: Automaton): ParseTable {
  const g = automaton.grammar;
  const action: Map<string, Action>[] = [];
  const gotoTable: Map<string, number>[] = [];
  const conflictMap = new Map<string, Conflict>();

  const put = (state: number, sym: string, a: Action) => {
    const row = action[state];
    const existing = row.get(sym);
    if (!existing) {
      row.set(sym, a);
      return;
    }
    if (sameAction(existing, a)) return;
    const key = `${state}|${sym}`;
    let c = conflictMap.get(key);
    if (!c) {
      c = { state, symbol: sym, type: 'reduce/reduce', actions: [existing], chosen: existing };
      conflictMap.set(key, c);
    }
    if (!c.actions.some((x) => sameAction(x, a))) c.actions.push(a);
    c.type = c.actions.some((x) => x.kind === 'shift') ? 'shift/reduce' : 'reduce/reduce';
    c.chosen = c.actions.reduce(preferred);
    row.set(sym, c.chosen);
  };

  for (const state of automaton.states) {
    action[state.id] = new Map();
    gotoTable[state.id] = new Map();
    for (const [X, j] of automaton.transitions[state.id]) {
      if (g.isNonterminal(X)) gotoTable[state.id].set(X, j);
      else put(state.id, X, { kind: 'shift', to: j });
    }
    for (const it of state.items) {
      if (!isComplete(g, it)) continue;
      if (it.prod === 0) {
        if (it.la === END_MARKER) put(state.id, END_MARKER, { kind: 'accept' });
      } else {
        put(state.id, it.la, { kind: 'reduce', prod: it.prod });
      }
    }
  }

  return {
    automaton,
    terminals: g.terminals,
    nonterminals: g.nonterminals.filter((n) => n !== g.start),
    action,
    goto: gotoTable,
    conflicts: [...conflictMap.values()],
  };
}

/** ACTION satırındaki dolu sütunlar = bu durumda beklenen terminaller. */
export function expectedTerminals(table: ParseTable, state: number): string[] {
  return table.terminals.filter((t) => table.action[state].has(t));
}

function tableRows(table: ParseTable): string[][] {
  const header = ['Durum', ...table.terminals, ...table.nonterminals];
  const rows = table.action.map((row, s) => [
    String(s),
    ...table.terminals.map((t) => {
      const a = row.get(t);
      return a ? formatAction(a) : '';
    }),
    ...table.nonterminals.map((n) => String(table.goto[s].get(n) ?? '')),
  ]);
  return [header, ...rows];
}

export function tableToCSV(table: ParseTable): string {
  const esc = (c: string) => (/[",\n]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c);
  return tableRows(table)
    .map((r) => r.map(esc).join(','))
    .join('\n');
}

export function tableToMarkdown(table: ParseTable): string {
  const esc = (c: string) => c.replace(/\|/g, '\\|');
  const [header, ...rows] = tableRows(table);
  const line = (r: string[]) => `| ${r.map(esc).join(' | ')} |`;
  return [line(header), line(header.map(() => '---')), ...rows.map(line)].join('\n');
}
