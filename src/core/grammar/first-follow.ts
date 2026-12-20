import { END_MARKER, type Grammar } from './grammar';

export const EPSILON = 'ε';

/** Sabit nokta iterasyonunda bir kümeye eklenen semboller (rapor ve arayüz için). */
export interface SetStep {
  iteration: number;
  symbol: string;
  production: number;
  added: string[];
}

export interface FirstFollow {
  first: Map<string, Set<string>>; // terminaller dahil (FIRST(t) = {t})
  follow: Map<string, Set<string>>; // yalnızca nonterminaller
  nullable: Set<string>;
  firstSteps: SetStep[];
  followSteps: SetStep[];
}

export function computeFirstFollow(g: Grammar): FirstFollow {
  const first = new Map<string, Set<string>>();
  const follow = new Map<string, Set<string>>();
  const nullable = new Set<string>();
  for (const t of g.terminals) first.set(t, new Set([t]));
  for (const n of g.nonterminals) {
    first.set(n, new Set());
    follow.set(n, new Set());
  }

  const addAll = (target: Set<string>, src: Iterable<string>): string[] => {
    const added: string[] = [];
    for (const s of src) {
      if (s === EPSILON) continue;
      if (!target.has(s)) {
        target.add(s);
        added.push(s);
      }
    }
    return added;
  };

  // FIRST + nullable
  const firstSteps: SetStep[] = [];
  for (let iteration = 1, changed = true; changed; iteration++) {
    changed = false;
    for (const p of g.productions) {
      const target = first.get(p.lhs)!;
      let allNullable = true;
      const added: string[] = [];
      for (const s of p.rhs) {
        added.push(...addAll(target, first.get(s)!));
        if (!nullable.has(s)) {
          allNullable = false;
          break;
        }
      }
      if (allNullable && !nullable.has(p.lhs)) {
        nullable.add(p.lhs);
        changed = true;
      }
      if (added.length) {
        changed = true;
        firstSteps.push({ iteration, symbol: p.lhs, production: p.id, added });
      }
    }
  }

  // FOLLOW
  const followSteps: SetStep[] = [];
  follow.get(g.start)!.add(END_MARKER);
  for (let iteration = 1, changed = true; changed; iteration++) {
    changed = false;
    for (const p of g.productions) {
      for (let i = 0; i < p.rhs.length; i++) {
        const B = p.rhs[i];
        if (!g.isNonterminal(B)) continue;
        const target = follow.get(B)!;
        const restFirst = firstOfSequence({ first, nullable }, p.rhs.slice(i + 1));
        const added = addAll(target, restFirst);
        if (restFirst.has(EPSILON)) added.push(...addAll(target, follow.get(p.lhs)!));
        if (added.length) {
          changed = true;
          followSteps.push({ iteration, symbol: B, production: p.id, added });
        }
      }
    }
  }

  return { first, follow, nullable, firstSteps, followSteps };
}

/** FIRST(X1 X2 … Xn). Dizi boş ya da tamamı nullable ise sonuca ε eklenir. */
export function firstOfSequence(
  ff: Pick<FirstFollow, 'first' | 'nullable'>,
  seq: readonly string[],
): Set<string> {
  const out = new Set<string>();
  for (const s of seq) {
    for (const t of ff.first.get(s)!) out.add(t);
    if (!ff.nullable.has(s)) return out;
  }
  out.add(EPSILON);
  return out;
}

/** LR(1) closure için FIRST(β a): lookahead `a` bir terminaldir, sonuçta ε olmaz. */
export function firstWithLookahead(
  ff: Pick<FirstFollow, 'first' | 'nullable'>,
  beta: readonly string[],
  a: string,
): Set<string> {
  const out = firstOfSequence(ff, beta);
  if (out.delete(EPSILON)) out.add(a);
  return out;
}
