/**
 * Adım adım oynatma mantığı (saf TS: React/DOM yok, mobil sürümde de kullanılabilir).
 * İmleç: -1 = başlangıç, k = k. adım uygulandı.
 */
import type { Compiled, DfaState, ParseNode } from '../../core/pipeline';
import { activeEventAt, runReplayOf } from './run-replay';

export type Stage = 'scan' | 'parse' | 'run';

type ParseResult = NonNullable<Compiled['parse']>;

export interface ParseReplay {
  /** forests[k] = k. adım uygulandıktan sonra yığındaki düğüm id'leri (soldan sağa). */
  forests: number[][];
}

/** Parse yığınının her adımdaki halini bir kez hesaplar: shift → push, reduce → |β| pop + ebeveyn push. */
export function buildParseReplay(parse: ParseResult | undefined): ParseReplay {
  const forests: number[][] = [];
  let stack: number[] = [];
  for (const s of parse?.steps ?? []) {
    if (s.action.kind === 'shift') stack = [...stack, s.newNodeId!];
    else if (s.action.kind === 'reduce') {
      const n = s.childNodeIds!.length;
      stack = [...stack.slice(0, stack.length - n), s.newNodeId!];
    }
    forests.push(stack);
  }
  return { forests };
}

export function forestAt(replay: ParseReplay, cursor: number): number[] {
  if (cursor < 0 || replay.forests.length === 0) return [];
  return replay.forests[Math.min(cursor, replay.forests.length - 1)];
}

export function stepCount(c: Compiled, stage: Stage): number {
  if (stage === 'scan') return c.scan.steps.length;
  if (stage === 'parse') return c.parse?.steps.length ?? 0;
  return runReplayOf(c).samples.length; // t = 0..T saniye
}

export interface OffsetRange {
  from: number;
  to: number;
}

export interface StepView {
  /** Editörde vurgulanacak kaynak aralığı. */
  range?: OffsetRange;
  /** Bu adımda oluşan düğüm (shift yaprağı ya da reduce ebeveyni). */
  activeNodeId?: number;
  /** Reduce'ta yeni ebeveynin çocukları. */
  childNodeIds?: number[];
  /** Parse trace'te vurgulanacak satır. */
  traceRow?: number;
  isError?: boolean;
  /** Parse: eylemin okunduğu durum (yığının tepesi) — otomatta yanar. */
  activeState?: number;
  /** Parse: kullanılan ACTION hücresi [durum, terminal]. */
  tableCell?: [number, string];
  /** Parse: reduce'tan sonra kullanılan GOTO hücresi [durum, nonterminal]. */
  gotoCell?: [number, string];
  /** Parse: reduce'ta kullanılan kural numarası — gramerde yanar. */
  reduceProd?: number;
  /** Scan: DFA geçişi. */
  dfaFrom?: DfaState;
  dfaTo?: DfaState;
  /** Scan: imlece kadar üretilen token sayısı ('$' hariç). */
  tokenCount?: number;
}

const tokenCountCache = new WeakMap<Compiled['scan'], number[]>();

/** counts[k] = 0..k adımlarında üretilen token sayısı (bir kez hesaplanır). */
export function scanTokenCounts(scan: Compiled['scan']): number[] {
  let counts = tokenCountCache.get(scan);
  if (!counts) {
    let n = 0;
    counts = scan.steps.map((s) => (s.emitted ? ++n : n));
    tokenCountCache.set(scan, counts);
  }
  return counts;
}

export const nodeRange = (n: ParseNode): OffsetRange => ({ from: n.span.from.offset, to: n.span.to.offset });

export function stepView(c: Compiled, stage: Stage, cursor: number): StepView {
  if (cursor < 0) return {};

  if (stage === 'scan') {
    const s = c.scan.steps[cursor];
    if (!s) return {};
    const base = { dfaFrom: s.fromState, dfaTo: s.toState, tokenCount: scanTokenCounts(c.scan)[cursor] };
    if (s.emitted && s.emitted.lexeme.length)
      return { ...base, range: { from: s.emitted.offset, to: s.emitted.offset + s.emitted.lexeme.length } };
    if (s.char) return { ...base, range: { from: s.pos, to: s.pos + 1 }, isError: !!s.error };
    return { ...base, isError: !!s.error };
  }

  if (stage === 'parse' && c.parse) {
    const s = c.parse.steps[cursor];
    if (!s) return {};
    if (s.action.kind === 'error') {
      const t = s.lookahead;
      const to = t.offset + Math.max(t.lexeme.length, 1);
      return {
        range: { from: t.offset, to },
        traceRow: cursor,
        isError: true,
        activeState: s.tableCell[0],
        tableCell: s.tableCell,
      };
    }
    const node = s.newNodeId !== undefined ? c.parse.nodes.get(s.newNodeId) : undefined;
    const range = node ? nodeRange(node) : undefined;
    return {
      range: range && range.to > range.from ? range : undefined,
      activeNodeId: s.newNodeId,
      childNodeIds: s.childNodeIds,
      traceRow: cursor,
      activeState: s.tableCell[0],
      tableCell: s.tableCell,
      gotoCell: s.gotoCell,
      reduceProd: s.action.kind === 'reduce' ? s.action.prod : undefined,
    };
  }

  if (stage === 'run') {
    const e = activeEventAt(runReplayOf(c), cursor);
    const node = e && c.parse ? c.parse.nodes.get(e.nodeId) : undefined;
    return {
      range: node ? nodeRange(node) : undefined,
      activeNodeId: node?.id,
      isError: e?.type === 'error',
    };
  }

  return {};
}
