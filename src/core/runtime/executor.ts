import type { CompileError } from '../errors';
import type { Color, Direction } from '../lexer/tokens';
import { child, firstToken, flattenList, type ParseNode } from '../parser/parse-tree';
import { durationValue, MAX_SIM_TIME, phaseParts } from '../semantic/analyzer';
import { arePerpendicular, type SymbolTable } from '../semantic/symbol-table';
import {
  advance, createSim, queueOf, queuesOf, setLights, summarize,
  type Lights, type Queues, type Sim, type SimSummary,
} from './simulation';

interface At {
  nodeId: number;
  line: number;
  time: number;
}

export type ExecEvent =
  | (At & { type: 'phase'; color: Color; roads: Direction[]; duration: number; lights: Lights; queues: Queues })
  | (At & { type: 'allred'; duration: number; lights: Lights; queues: Queues })
  | (At & { type: 'if'; result: boolean; branch: 'then' | 'else' | 'else-if' | 'skip'; detail: string; queues: Queues })
  | (At & { type: 'repeat'; iteration: number; total: number })
  | (At & { type: 'error'; error: CompileError })
  | { type: 'end'; time: number; summary: SimSummary };

export interface ExecOptions {
  seed?: number;
  /** Sonsuz büyümeye karşı simülasyon süresi sınırı (sn). */
  maxTime?: number;
}

class RuntimeFault extends Error {
  constructor(readonly node: ParseNode, message: string) {
    super(message);
  }
}

const COLOR_TR: Record<string, string> = { GREEN: 'yeşil', YELLOW: 'sarı', RED: 'kırmızı' };

/**
 * Ağacı gezen yürütücü. Her deyim için bir olay üretir (yield). Arayüz o sırada aktif olan düğümü vurgular.
 * Olay, deyimin BAŞINDA üretilir: ışıklar ayarlanmış olur ama süre henüz ilerlememiştir.
 */
export function startExecution(program: ParseNode, symbols: SymbolTable, opts: ExecOptions = {}) {
  const sim = createSim(symbols, opts.seed);
  const maxTime = opts.maxTime ?? MAX_SIM_TIME;

  const at = (n: ParseNode): At => ({ nodeId: n.id, line: n.span.from.line, time: sim.time });

  const run = (n: ParseNode, seconds: number) => {
    if (sim.time + seconds > maxTime) throw new RuntimeFault(n, `simülasyon süresi ${maxTime} sn sınırını aştı`);
    advance(sim, seconds);
  };

  function* execStmtList(list: ParseNode): Generator<ExecEvent> {
    for (const s of flattenList(list)) yield* execStmt(s.children[0]);
  }

  function* execBlock(block: ParseNode): Generator<ExecEvent> {
    yield* execStmtList(child(block, 'stmt_list'));
  }

  function* execStmt(n: ParseNode): Generator<ExecEvent> {
    switch (n.symbol) {
      case 'phase_stmt': {
        const { dirTokens, color, duration } = phaseParts(n);
        const dirs = dirTokens.map((t) => t.type as Direction);
        if (color === 'GREEN') {
          // Çalışma zamanı kontrolü: dik bir yol hâlâ yeşil veya sarıyken başka yol yeşile geçemez.
          for (const d of dirs)
            for (const r of sim.roads)
              if (arePerpendicular(d, r.dir) && r.light !== 'RED')
                throw new RuntimeFault(
                  n,
                  `${r.dir} hâlâ ${COLOR_TR[r.light]}ken ${d} yeşile geçemez (araya YELLOW ve ALL RED ekleyin)`,
                );
        }
        const lights: Lights = Object.fromEntries(sim.roads.map((r) => [r.dir, dirs.includes(r.dir) ? color : 'RED']));
        setLights(sim, lights);
        const seconds = durationValue(duration);
        yield { ...at(n), type: 'phase', color, roads: dirs, duration: seconds, lights, queues: queuesOf(sim) };
        run(n, seconds);
        break;
      }
      case 'allred_stmt': {
        const lights: Lights = Object.fromEntries(sim.roads.map((r) => [r.dir, 'RED']));
        setLights(sim, lights);
        const seconds = durationValue(child(n, 'duration'));
        yield { ...at(n), type: 'allred', duration: seconds, lights, queues: queuesOf(sim) };
        run(n, seconds);
        break;
      }
      case 'if_stmt': {
        const c = evalCond(child(n, 'cond'));
        const branch = c.value ? 'then' : n.production === 25 ? 'skip' : n.production === 26 ? 'else' : 'else-if';
        const detail = `${c.text} → ${c.value ? 'doğru' : 'yanlış'}`;
        yield { ...at(n), type: 'if', result: c.value, branch, detail, queues: queuesOf(sim) };
        if (c.value) yield* execBlock(child(n, 'block'));
        else if (n.production === 26) yield* execBlock(child(n, 'block', 1));
        else if (n.production === 27) yield* execStmt(child(n, 'if_stmt'));
        break;
      }
      case 'repeat_stmt': {
        const total = Number(child(n, 'NUMBER').token!.lexeme);
        for (let i = 1; i <= total; i++) {
          yield { ...at(n), type: 'repeat', iteration: i, total };
          yield* execBlock(child(n, 'block'));
        }
        break;
      }
      default:
        throw new Error(`Beklenmeyen deyim düğümü: ${n.symbol}`);
    }
  }

  /** Koşul o anki kuyruk değerleriyle değerlendirilir; metin `QUEUE NORTH(12) > 10` biçimindedir. */
  function evalCond(n: ParseNode): { value: boolean; text: string } {
    switch (n.symbol) {
      case 'cond':
      case 'and_cond': {
        if (n.children.length === 1) return evalCond(n.children[0]);
        const l = evalCond(n.children[0]);
        const r = evalCond(n.children[2]);
        const isOr = n.symbol === 'cond';
        return { value: isOr ? l.value || r.value : l.value && r.value, text: `${l.text} ${isOr ? 'OR' : 'AND'} ${r.text}` };
      }
      case 'rel': {
        if (n.production === 35) {
          const inner = evalCond(child(n, 'cond'));
          return { value: inner.value, text: `(${inner.text})` };
        }
        const a = evalOperand(n.children[0]);
        const b = evalOperand(n.children[2]);
        const op = firstToken(child(n, 'relop')).type;
        const value =
          op === '>' ? a.value > b.value
          : op === '<' ? a.value < b.value
          : op === '>=' ? a.value >= b.value
          : op === '<=' ? a.value <= b.value
          : op === '==' ? a.value === b.value
          : a.value !== b.value;
        return { value, text: `${a.text} ${op} ${b.text}` };
      }
      default:
        throw new Error(`Beklenmeyen koşul düğümü: ${n.symbol}`);
    }
  }

  function evalOperand(n: ParseNode): { value: number; text: string } {
    if (n.production === 36) {
      const dir = firstToken(child(n, 'dir')).type as Direction;
      const q = queueOf(sim, dir);
      return { value: q, text: `QUEUE ${dir}(${q})` };
    }
    const v = Number(child(n, 'NUMBER').token!.lexeme);
    return { value: v, text: String(v) };
  }

  function* main(): Generator<ExecEvent> {
    try {
      yield* execStmtList(child(program, 'stmt_list'));
    } catch (e) {
      if (!(e instanceof RuntimeFault)) throw e;
      const { line, col } = e.node.span.from;
      yield { ...at(e.node), type: 'error', error: { kind: 'Runtime', line, col, message: e.message } };
      return;
    }
    yield { type: 'end', time: sim.time, summary: summarize(sim) };
  }

  return { sim, events: main() };
}

export interface RunResult {
  sim: Sim;
  events: ExecEvent[];
  error?: CompileError;
  summary: SimSummary;
}

/** Programı sonuna kadar çalıştırır (CLI ve testler için). */
export function runToEnd(program: ParseNode, symbols: SymbolTable, opts: ExecOptions = {}): RunResult {
  const { sim, events } = startExecution(program, symbols, opts);
  const list = [...events];
  const last = list[list.length - 1];
  return {
    sim,
    events: list,
    error: last?.type === 'error' ? last.error : undefined,
    summary: summarize(sim),
  };
}
