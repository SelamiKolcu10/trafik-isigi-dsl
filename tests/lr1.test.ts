import { describe, expect, it } from 'vitest';
import { TRAFFIC_GRAMMAR, formatBNF } from '../src/core/grammar/grammar';
import { DANGLING_ELSE_GRAMMAR } from '../src/core/grammar/variants';
import { computeFirstFollow, firstWithLookahead } from '../src/core/grammar/first-follow';
import { buildAutomaton, lalrStateCount } from '../src/core/lr1/automaton';
import { closure } from '../src/core/lr1/closure-goto';
import { formatItem } from '../src/core/lr1/item';
import { buildTable, tableToCSV, tableToMarkdown } from '../src/core/lr1/table';

const g = TRAFFIC_GRAMMAR;
const ff = computeFirstFollow(g);
const automaton = buildAutomaton(g, ff);
const table = buildTable(automaton);

const sorted = (s: Set<string> | undefined) => [...(s ?? [])].sort();

describe('gramer', () => {
  it('artırılmış kural dahil 44 kural (0–43) içerir', () => {
    expect(g.productions).toHaveLength(44);
    expect(g.productions[16]).toMatchObject({ lhs: 'phase_stmt', rhs: ['PHASE', 'road_list', 'color', 'duration', ';'] });
    expect(g.productions[43]).toMatchObject({ lhs: 'relop', rhs: ['!='] });
  });

  it('terminal ve nonterminal kümeleri doğru türetilir', () => {
    expect(g.nonterminals[0]).toBe("S'");
    expect(g.terminals.at(-1)).toBe('$');
    expect(g.terminals).toContain('>=');
    expect(g.terminals).not.toContain('stmt');
    expect(formatBNF(g)).toContain('16  phase_stmt  → PHASE road_list color duration ;');
  });
});

describe('FIRST / FOLLOW', () => {
  it('FIRST kümeleri', () => {
    expect(sorted(ff.first.get('stmt'))).toEqual(['ALL', 'IF', 'PHASE', 'REPEAT']);
    expect(sorted(ff.first.get('cond'))).toEqual(['(', 'NUMBER', 'QUEUE']);
    expect(sorted(ff.first.get('duration'))).toEqual(['-', 'NUMBER']);
    expect(ff.nullable.size).toBe(0);
  });

  it('FOLLOW kümeleri', () => {
    expect(sorted(ff.follow.get('program'))).toEqual(['$']);
    expect(sorted(ff.follow.get('dir'))).toEqual(
      [',', ';', 'GREEN', 'RATE', 'RED', 'YELLOW', '{', ')', '>', '<', '>=', '<=', '==', '!=', 'AND', 'OR'].sort(),
    );
    expect(sorted(ff.follow.get('if_stmt'))).toEqual(['ALL', 'IF', 'PHASE', 'REPEAT', '}']);
  });

  it('FIRST(βa): β boşsa lookahead döner', () => {
    expect(sorted(firstWithLookahead(ff, [], '$'))).toEqual(['$']);
    expect(sorted(firstWithLookahead(ff, ['block'], '$'))).toEqual(['{']);
  });
});

describe('kanonik LR(1) otomatı', () => {
  it('114 durum, 0 çakışma, LALR(1) karşılığı 77 durum', () => {
    expect(automaton.states).toHaveLength(114);
    expect(table.conflicts).toEqual([]);
    expect(lalrStateCount(automaton)).toBe(77);
  });

  it("I0 = closure([S' → ·program, $])", () => {
    const I0 = automaton.states[0].items.map((it) => formatItem(g, it));
    expect(I0).toEqual(["[S' → · program, $]", '[program → · INTERSECTION ID { decl_list stmt_list }, $]']);
    expect(closure(g, ff, [{ prod: 0, dot: 0, la: '$' }])).toEqual(automaton.states[0].items);
  });

  it('ACTION/GOTO: I0 INTERSECTION ile shift yapar, program için GOTO vardır, accept hücresi bulunur', () => {
    expect(table.action[0].get('INTERSECTION')?.kind).toBe('shift');
    const accState = table.goto[0].get('program')!;
    expect(table.action[accState].get('$')).toEqual({ kind: 'accept' });
  });

  it('CSV ve Markdown dışa aktarımı her durum için bir satır üretir', () => {
    expect(tableToCSV(table).split('\n')).toHaveLength(115);
    expect(tableToMarkdown(table).split('\n')).toHaveLength(116);
  });
});

describe('dangling-else varyantı', () => {
  it('parantezsiz IF gramerinde shift/reduce çakışması bulunur, shift tercih edilir', () => {
    const ffD = computeFirstFollow(DANGLING_ELSE_GRAMMAR);
    const t = buildTable(buildAutomaton(DANGLING_ELSE_GRAMMAR, ffD));
    expect(t.conflicts.length).toBeGreaterThan(0);
    for (const c of t.conflicts) {
      expect(c).toMatchObject({ symbol: 'ELSE', type: 'shift/reduce' });
      expect(c.chosen.kind).toBe('shift');
    }
  });
});
