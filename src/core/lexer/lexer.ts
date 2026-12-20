import type { CompileError } from '../errors';
import { DELTA, FINAL_STATES, SKIP_STATES, classOf, type DfaState } from './dfa';
import { RESERVED, type Token, type TokenType } from './tokens';

/** DFA'nın bir adımı. Arayüz bu kayıtlarla diyagramı karakter karakter canlandırır. */
export interface ScanStep {
  pos: number; // kaynak koddaki offset
  char: string; // '' = dosya sonu
  fromState: DfaState;
  toState: DfaState;
  /** false ise karakter tüketilmedi (token kabulü sırasında geri bırakıldı). */
  consumed: boolean;
  emitted?: Token;
  error?: string;
}

export interface ScanResult {
  tokens: Token[]; // her zaman '$' ile biter
  steps: ScanStep[];
  errors: CompileError[];
}

const INCOMPLETE_MESSAGES: Partial<Record<DfaState, string>> = {
  EQ: "tek başına '=' geçersiz ('==' mi demek istediniz?)",
  BANG: "tek başına '!' geçersiz ('!=' mi demek istediniz?)",
  SLASH: "tek başına '/' geçersiz (yorum için '//' kullanın)",
};

function lineStarts(src: string): number[] {
  const starts = [0];
  for (let i = 0; i < src.length; i++) if (src[i] === '\n') starts.push(i + 1);
  return starts;
}

function makePosFn(src: string) {
  const starts = lineStarts(src);
  return (offset: number) => {
    let lo = 0;
    let hi = starts.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (starts[mid] <= offset) lo = mid;
      else hi = mid - 1;
    }
    return { line: lo + 1, col: offset - starts[lo] + 1 };
  };
}

export function scan(src: string): ScanResult {
  const posOf = makePosFn(src);
  const tokens: Token[] = [];
  const steps: ScanStep[] = [];
  const errors: CompileError[] = [];

  let state: DfaState = 'START';
  let start = 0;
  let i = 0;

  const emit = (end: number): Token => {
    const lexeme = src.slice(start, end);
    let type: TokenType;
    if (state === 'IN_ID') type = RESERVED.get(lexeme) ?? 'ID';
    else if (state === 'IN_NUM') type = 'NUMBER';
    else type = lexeme as TokenType; // GT, LT, ACCEPT: tür lexeme'in kendisi
    const { line, col } = posOf(start);
    const tok: Token = { type, lexeme, line, col, offset: start };
    tokens.push(tok);
    return tok;
  };

  const lexError = (offset: number, message: string) => {
    const { line, col } = posOf(offset);
    errors.push({ kind: 'Lexical', line, col, message });
    return message;
  };

  while (true) {
    const ch = i < src.length ? src[i] : undefined;
    const next: DfaState | undefined = DELTA[state][classOf(ch)];

    if (next !== undefined) {
      if (state === 'START' && next !== 'START') start = i;
      const step: ScanStep = { pos: i, char: ch ?? '', fromState: state, toState: next, consumed: true };
      steps.push(step);
      state = next;
      i++;
      if (state === 'ACCEPT') {
        step.emitted = emit(i);
        state = 'START';
      }
      continue;
    }

    // Geçiş yok.
    if (state === 'START') {
      if (ch === undefined) break; // dosya sonu
      const message = lexError(i, `geçersiz karakter '${ch}'`);
      steps.push({ pos: i, char: ch, fromState: 'START', toState: 'ERROR', consumed: true, error: message });
      i++; // karakteri atla ve taramaya devam et
      continue;
    }

    if (FINAL_STATES.has(state)) {
      const tok = emit(i);
      steps.push({ pos: i, char: ch ?? '', fromState: state, toState: 'ACCEPT', consumed: false, emitted: tok });
    } else if (SKIP_STATES.has(state)) {
      steps.push({ pos: i, char: ch ?? '', fromState: state, toState: 'START', consumed: false });
    } else {
      const message = lexError(start, INCOMPLETE_MESSAGES[state] ?? `beklenmeyen karakter dizisi '${src.slice(start, i)}'`);
      steps.push({ pos: i, char: ch ?? '', fromState: state, toState: 'ERROR', consumed: false, error: message });
    }
    state = 'START'; // karakter tüketilmedi; START durumunda yeniden işlenecek
  }

  const { line, col } = posOf(src.length);
  tokens.push({ type: '$', lexeme: '', line, col, offset: src.length });
  return { tokens, steps, errors };
}
