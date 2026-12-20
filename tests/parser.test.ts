import { describe, expect, it } from 'vitest';
import { scan } from '../src/core/lexer/lexer';
import { parse } from '../src/core/parser/lr1-parser';
import { flattenList, printTree, walk, type ParseNode } from '../src/core/parser/parse-tree';
import { getTable } from '../src/core/pipeline';
import { example } from './helpers';

const { table } = getTable();
const parseSrc = (src: string) => {
  const { tokens } = scan(src);
  return { tokens, ...parse(tokens, table) };
};
const collect = (root: ParseNode, symbol: string) => {
  const out: ParseNode[] = [];
  walk(root, (n) => n.symbol === symbol && out.push(n));
  return out;
};

describe('LR(1) parser sürücüsü', () => {
  const r = parseSrc(example('ornek.tl'));

  it('örnek programı kabul eder; kök program düğümü (kural 1)', () => {
    expect(r.errors).toEqual([]);
    expect(r.tree).toMatchObject({ symbol: 'program', production: 1 });
    expect(r.steps.at(-1)!.action).toEqual({ kind: 'accept' });
  });

  it('her token için bir shift yapılır ($ hariç)', () => {
    const shifts = r.steps.filter((s) => s.action.kind === 'shift');
    expect(shifts).toHaveLength(r.tokens.length - 1);
  });

  it('ağaç aşağıdan yukarı büyür: reduce adımında çocuklar yeni ebeveyne bağlanır', () => {
    for (const s of r.steps.filter((x) => x.action.kind === 'reduce')) {
      const parent = r.nodes.get(s.newNodeId!)!;
      expect(parent.children.map((c) => c.id)).toEqual(s.childNodeIds);
      expect(parent.production).toBe((s.action as { prod: number }).prod);
      expect(s.gotoCell![1]).toBe(parent.symbol);
    }
  });

  it('düğümlerde kural numarası ve kaynak aralığı tutulur', () => {
    const phases = collect(r.tree!, 'phase_stmt');
    expect(phases).toHaveLength(5);
    expect(phases.every((p) => p.production === 16)).toBe(true);
    // `      PHASE NORTH, SOUTH GREEN 30;` → 7. sütundan başlar, 28 karakter; bitiş sütunu hariç tutulur
    expect(phases[0].span.from).toMatchObject({ line: 9, col: 7 });
    expect(phases[0].span.to).toMatchObject({ line: 9, col: 35 });
    expect(r.tree!.span.from).toMatchObject({ line: 2, col: 1 });
  });

  it('sol özyinelemeli listeler kaynak sırasıyla düzleştirilir', () => {
    const roads = flattenList(collect(r.tree!, 'road_list')[0]).map((d) => d.children[0].symbol);
    expect(roads).toEqual(['NORTH', 'SOUTH']);
    const decls = flattenList(collect(r.tree!, 'decl_list')[0]);
    expect(decls).toHaveLength(3);
  });

  it('öncelik gramere gömülü: A OR B AND C → cond(cond OR and_cond(and_cond AND rel))', () => {
    const t = parseSrc(example('valid/v4_ic_ice_if.tl')).tree!;
    const top = collect(t, 'if_stmt')[0].children[1];
    expect(top).toMatchObject({ symbol: 'cond', production: 30 });
    expect(top.children[2]).toMatchObject({ symbol: 'and_cond', production: 32 });
  });

  it('ağaç metin çıktısı kural numaralarını gösterir', () => {
    const text = printTree(r.tree!);
    expect(text.split('\n')[0]).toBe('program · P1');
    expect(text).toContain('phase_stmt · P16');
    expect(text).toContain("NUMBER '30'");
  });

  it('hata: ACTION satırındaki beklenen token kümesinden mesaj üretilir', () => {
    const e = parseSrc('INTERSECTION x { ROAD NORTH; PHASE NORTH GREEN 30 }');
    expect(e.tree).toBeUndefined();
    expect(e.errors[0]).toMatchObject({ kind: 'Syntax', line: 1, col: 51, message: "';' bekleniyordu, '}' bulundu" });
    expect(e.steps.at(-1)!.action).toEqual({ kind: 'error', expected: [';'] });
  });
});
