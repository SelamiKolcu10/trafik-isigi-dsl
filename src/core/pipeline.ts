/**
 * Derleyici hattı: scan → parse → analyze (→ run).
 * Bir aşamada hata çıkarsa sonraki aşamalara geçilmez. CLI ve arayüz çekirdeğe yalnızca buradan erişir.
 */
import type { CompileError, ErrorKind } from './errors';
import { TRAFFIC_GRAMMAR, type Grammar } from './grammar/grammar';
import { computeFirstFollow, type FirstFollow } from './grammar/first-follow';
import { scan, type ScanResult } from './lexer/lexer';
import { buildAutomaton, type Automaton } from './lr1/automaton';
import { buildTable, type ParseTable } from './lr1/table';
import { parse, type ParseResult } from './parser/lr1-parser';
import { runToEnd, startExecution, type ExecOptions, type RunResult } from './runtime/executor';
import { analyze, type SemanticResult } from './semantic/analyzer';

export interface TableBundle {
  grammar: Grammar;
  firstFollow: FirstFollow;
  automaton: Automaton;
  table: ParseTable;
}

let cached: TableBundle | undefined;

/** Tablo uygulama açılırken gramerden bir kez üretilir (elle yazılmaz) ve önbelleğe alınır. */
export function getTable(): TableBundle {
  if (!cached) {
    const grammar = TRAFFIC_GRAMMAR;
    const firstFollow = computeFirstFollow(grammar);
    const automaton = buildAutomaton(grammar, firstFollow);
    cached = { grammar, firstFollow, automaton, table: buildTable(automaton) };
  }
  return cached;
}

export interface Compiled {
  source: string;
  scan: ScanResult;
  parse?: ParseResult;
  semantic?: SemanticResult;
  errors: CompileError[];
  /** Hatanın çıktığı aşama (başarılıysa undefined). */
  failedAt?: ErrorKind;
  ok: boolean;
}

export function compile(source: string): Compiled {
  const scanned = scan(source);
  if (scanned.errors.length)
    return { source, scan: scanned, errors: scanned.errors, failedAt: 'Lexical', ok: false };

  const parsed = parse(scanned.tokens, getTable().table);
  if (!parsed.tree)
    return { source, scan: scanned, parse: parsed, errors: parsed.errors, failedAt: 'Syntax', ok: false };

  const semantic = analyze(parsed.tree);
  if (semantic.errors.length)
    return { source, scan: scanned, parse: parsed, semantic, errors: semantic.errors, failedAt: 'Semantic', ok: false };

  return { source, scan: scanned, parse: parsed, semantic, errors: [], ok: true };
}

function assertRunnable(c: Compiled) {
  if (!c.ok || !c.parse?.tree || !c.semantic) throw new Error('Hatalı program çalıştırılamaz');
  return { tree: c.parse.tree, symbols: c.semantic.symbols };
}

/** Adım adım oynatma için (arayüz): generator döner. */
export function execute(c: Compiled, opts?: ExecOptions) {
  const { tree, symbols } = assertRunnable(c);
  return startExecution(tree, symbols, opts);
}

/** Sonuna kadar çalıştırır (CLI ve testler). */
export function run(c: Compiled, opts?: ExecOptions): RunResult {
  const { tree, symbols } = assertRunnable(c);
  return runToEnd(tree, symbols, opts);
}

// Arayüzün ihtiyaç duyduğu tip ve yardımcılar (UI çekirdeğe yalnızca bu dosyadan erişir).
export { formatError } from './errors';
export type { CompileError, ErrorKind } from './errors';
export { formatProduction } from './grammar/grammar';
export { tokenCategory, type Pos, type Token, type TokenCategory } from './lexer/tokens';
export { scan, type ScanStep } from './lexer/lexer';
export { findNode, type ParseNode } from './parser/parse-tree';
export type { ParseStep } from './parser/lr1-parser';
export { describeStep, formatStack, remainingInput } from './parser/trace-format';
// Milestone C: Gramer, Scanner DFA, Otomat ve ACTION/GOTO panelleri için.
export { formatBNF, END_MARKER, type Grammar, type Production } from './grammar/grammar';
export { EPSILON, type FirstFollow } from './grammar/first-follow';
export { CHAR_CLASSES, classOf, DELTA, DFA_STATES, FINAL_STATES, SKIP_STATES, type CharClass, type DfaState } from './lexer/dfa';
export { isKernelItem, lalrStateCount, type Automaton, type ItemSet } from './lr1/automaton';
export { formatItem, type Item } from './lr1/item';
export { describeAction, formatAction, tableToCSV, tableToMarkdown, type Action, type Conflict, type ParseTable } from './lr1/table';
// Milestone D: Anlamsal, Simülasyon ve Zaman çizelgesi panelleri için.
export { DIRECTIONS, type Color, type Direction } from './lexer/tokens';
export { CHECKS, type CheckResult, type SemanticResult } from './semantic/analyzer';
export { DEFAULT_RATE, type RoadInfo, type SymbolTable } from './semantic/symbol-table';
export { DISCHARGE_INTERVAL, type Light, type Lights, type Queues, type SimSample, type SimSummary } from './runtime/simulation';
export type { ExecEvent, RunResult } from './runtime/executor';
