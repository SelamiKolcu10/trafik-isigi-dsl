import type { CompileError } from '../errors';
import type { Direction, Token } from '../lexer/tokens';
import { child, firstToken, flattenList, walk, type ParseNode } from '../parser/parse-tree';
import { DEFAULT_RATE, arePerpendicular, type SymbolTable } from './symbol-table';

export const CHECKS = [
  { id: 'duplicate-road', name: 'Hiçbir yol iki kez tanımlanmamış' },
  { id: 'undefined-road', name: 'Kullanılan tüm yollar tanımlı' },
  { id: 'positive-duration', name: 'Tüm süreler pozitif' },
  { id: 'green-conflict', name: 'Aynı fazda dik yollar yeşil değil' },
  { id: 'repeat-range', name: 'REPEAT sayıları 1–100 arasında' },
  { id: 'unsafe-transition', name: 'Dik yola yeşil vermeden önce ALL RED var (her dalda)' },
  { id: 'max-time', name: 'Toplam süre 24 saati aşmıyor' },
] as const;
export type CheckId = (typeof CHECKS)[number]['id'];

export interface CheckResult {
  id: CheckId;
  name: string;
  ok: boolean;
  errorCount: number;
}

export interface SemanticResult {
  symbols: SymbolTable;
  checks: CheckResult[];
  errors: CompileError[];
}

export const REPEAT_MIN = 1;
export const REPEAT_MAX = 100;
/** Simülasyonun en uzun süresi (sn). Yürütücü de aynı sınırı kullanır. */
export const MAX_SIM_TIME = 24 * 3600;
const COLOR_TR = { GREEN: 'yeşil', YELLOW: 'sarı', RED: 'kırmızı' } as const;

/** duration → NUMBER (22) | - NUMBER (23) */
export function durationValue(duration: ParseNode): number {
  const n = Number(child(duration, 'NUMBER').token!.lexeme);
  return duration.production === 23 ? -n : n;
}

/** phase_stmt düğümünden yollar, renk ve süre. */
export function phaseParts(phase: ParseNode) {
  return {
    dirTokens: flattenList(child(phase, 'road_list')).map(firstToken),
    color: firstToken(child(phase, 'color')).type as 'GREEN' | 'YELLOW' | 'RED',
    duration: child(phase, 'duration'),
  };
}

export function analyze(program: ParseNode): SemanticResult {
  const symbols: SymbolTable = new Map();
  const errors: CompileError[] = [];

  const report = (check: CheckId, at: { line: number; col: number }, message: string) =>
    errors.push({ kind: 'Semantic', check, line: at.line, col: at.col, message });

  // 1) Bildirimler → sembol tablosu
  for (const decl of flattenList(child(program, 'decl_list'))) {
    const tok = firstToken(child(decl, 'dir'));
    const dir = tok.type as Direction;
    const prev = symbols.get(dir);
    if (prev) {
      report('duplicate-road', tok, `${dir} yolu zaten tanımlı (satır ${prev.line})`);
      continue;
    }
    const rateGiven = decl.production === 5;
    symbols.set(dir, {
      dir,
      line: tok.line,
      rate: rateGiven ? Number(child(decl, 'NUMBER').token!.lexeme) : DEFAULT_RATE,
      rateGiven,
      nodeId: decl.id,
    });
  }

  // 2) Deyimler
  const checkRoad = (tok: Token) => {
    const dir = tok.type as Direction;
    if (!symbols.has(dir)) report('undefined-road', tok, `${dir} yolu tanımlanmadı (ROAD ${dir}; ekleyin)`);
  };

  const checkDuration = (duration: ParseNode) => {
    const v = durationValue(duration);
    if (v <= 0) report('positive-duration', duration.span.from, `süre pozitif olmalı, ${v} verildi`);
  };

  const visitBlock = (block: ParseNode) => visitStmtList(child(block, 'stmt_list'));
  const visitStmtList = (list: ParseNode) => flattenList(list).forEach((s) => visitStmt(s.children[0]));

  const visitStmt = (n: ParseNode): void => {
    switch (n.symbol) {
      case 'phase_stmt': {
        const { dirTokens, color, duration } = phaseParts(n);
        dirTokens.forEach(checkRoad);
        checkDuration(duration);
        if (color === 'GREEN') {
          const dirs = dirTokens.map((t) => t.type as Direction);
          const pair = dirs.flatMap((a, i) => dirs.slice(i + 1).map((b) => [a, b] as const)).find(([a, b]) => arePerpendicular(a, b));
          if (pair) report('green-conflict', n.span.from, `${pair[0]} ve ${pair[1]} aynı anda yeşil olamaz (dik yollar)`);
        }
        break;
      }
      case 'allred_stmt':
        checkDuration(child(n, 'duration'));
        break;
      case 'if_stmt':
        walk(child(n, 'cond'), (x) => {
          if (x.symbol === 'operand' && x.production === 36) checkRoad(firstToken(child(x, 'dir')));
        });
        visitBlock(child(n, 'block'));
        if (n.production === 26) visitBlock(child(n, 'block', 1));
        if (n.production === 27) visitStmt(child(n, 'if_stmt'));
        break;
      case 'repeat_stmt': {
        const tok = child(n, 'NUMBER').token!;
        const count = Number(tok.lexeme);
        if (count < REPEAT_MIN || count > REPEAT_MAX)
          report('repeat-range', tok, `REPEAT sayısı ${REPEAT_MIN}–${REPEAT_MAX} arasında olmalı, ${count} verildi`);
        visitBlock(child(n, 'block'));
        break;
      }
      default:
        throw new Error(`Beklenmeyen deyim düğümü: ${n.symbol}`);
    }
  };

  visitStmtList(child(program, 'stmt_list'));
  checkTransitions(program, symbols, report);
  const total = maxDuration(child(program, 'stmt_list'));
  if (total > MAX_SIM_TIME)
    report('max-time', program.span.from, `programın en uzun süresi ${total} sn, sınır ${MAX_SIM_TIME} sn (24 saat)`);

  errors.sort((a, b) => a.line - b.line || a.col - b.col);
  const checks = CHECKS.map(({ id, name }) => {
    const errorCount = errors.filter((e) => e.check === id).length;
    return { id, name, ok: errorCount === 0, errorCount };
  });
  return { symbols, checks, errors };
}

/** En kötü durumda süre: IF → en uzun dal, REPEAT → n × gövde. */
function maxDuration(list: ParseNode): number {
  const stmt = (n: ParseNode): number => {
    switch (n.symbol) {
      case 'phase_stmt':
        return Math.max(0, durationValue(phaseParts(n).duration));
      case 'allred_stmt':
        return Math.max(0, durationValue(child(n, 'duration')));
      case 'if_stmt': {
        const then = maxDuration(child(child(n, 'block'), 'stmt_list'));
        const other =
          n.production === 26 ? maxDuration(child(child(n, 'block', 1), 'stmt_list')) : n.production === 27 ? stmt(child(n, 'if_stmt')) : 0;
        return Math.max(then, other);
      }
      case 'repeat_stmt':
        return Number(child(n, 'NUMBER').token!.lexeme) * maxDuration(child(child(n, 'block'), 'stmt_list'));
      default:
        return 0;
    }
  };
  return flattenList(list).reduce((sum, s) => sum + stmt(s.children[0]), 0);
}

type Light = keyof typeof COLOR_TR;
/** Her tanımlı yol için ışığın o noktada alabileceği renkler (bütün olası yollar birleşik). */
type LightSets = Map<Direction, Set<Light>>;

const joinLights = (a: LightSets, b: LightSets): LightSets =>
  new Map([...a].map(([d, s]) => [d, new Set([...s, ...(b.get(d) ?? [])])]));
const sameLights = (a: LightSets, b: LightSets) =>
  [...a].every(([d, s]) => s.size === b.get(d)!.size && [...s].every((c) => b.get(d)!.has(c)));

/**
 * Güvenli geçiş kontrolü (yürütücünün çalışma zamanı kontrolünün derleme anındaki karşılığı).
 * Program bütün IF dalları ve REPEAT turları üzerinden soyut olarak yürütülür: her yol için ışığın
 * alabileceği renkler izlenir. Bir yol yeşile geçerken dik bir yol HERHANGİ bir yolda kırmızı değilse hata.
 * Bu analiz sağlamdır: buradan geçen bir program çalışırken bu hatayı hiçbir kuyruk değeriyle veremez.
 */
function checkTransitions(
  program: ParseNode,
  symbols: SymbolTable,
  report: (check: CheckId, at: { line: number; col: number }, message: string) => void,
) {
  const reported = new Set<number>();
  const allRed = (): LightSets => new Map([...symbols.keys()].map((d) => [d, new Set<Light>(['RED'])]));

  const list = (n: ParseNode, s: LightSets): LightSets => flattenList(n).reduce((acc, x) => stmt(x.children[0], acc), s);
  const block = (n: ParseNode, s: LightSets) => list(child(n, 'stmt_list'), s);

  const stmt = (n: ParseNode, s: LightSets): LightSets => {
    switch (n.symbol) {
      case 'phase_stmt': {
        const { dirTokens, color } = phaseParts(n);
        const dirs = dirTokens.map((t) => t.type as Direction);
        if (color === 'GREEN' && !reported.has(n.id)) {
          outer: for (const d of dirs)
            for (const [r, lights] of s)
              if (arePerpendicular(d, r)) {
                const bad = lights.has('GREEN') ? 'GREEN' : lights.has('YELLOW') ? 'YELLOW' : undefined;
                if (!bad) continue;
                const some = lights.has('RED') ? ' (bazı dallarda)' : '';
                report('unsafe-transition', n.span.from, `${r} hâlâ ${COLOR_TR[bad]}ken ${d} yeşile geçemez${some} (araya YELLOW ve ALL RED ekleyin)`);
                reported.add(n.id);
                break outer;
              }
        }
        return new Map([...s.keys()].map((d) => [d, new Set<Light>([dirs.includes(d) ? color : 'RED'])]));
      }
      case 'allred_stmt':
        return allRed();
      case 'if_stmt': {
        const then = block(child(n, 'block'), s);
        const other = n.production === 26 ? block(child(n, 'block', 1), s) : n.production === 27 ? stmt(child(n, 'if_stmt'), s) : s;
        return joinLights(then, other);
      }
      case 'repeat_stmt': {
        const count = Number(child(n, 'NUMBER').token!.lexeme);
        if (count < 1) return s;
        // Turun girişi: ilk giriş ∪ önceki turların çıkışı (sabit noktaya kadar; renk kümeleri sonlu).
        let entry = s;
        let out = block(child(n, 'block'), entry);
        while (count > 1) {
          const next = joinLights(entry, out);
          if (sameLights(next, entry)) break;
          entry = next;
          out = block(child(n, 'block'), entry);
        }
        return out;
      }
      default:
        return s;
    }
  };

  list(child(program, 'stmt_list'), allRed());
}
