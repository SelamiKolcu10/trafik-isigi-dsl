import { describe, expect, it } from 'vitest';
import { compile, describeStep, formatStack, getTable, remainingInput, run } from '../src/core/pipeline';
import { buildParseReplay, forestAt, stepCount, stepView } from '../src/ui/logic/replay';
import { NODE_DY, layoutForest } from '../src/ui/logic/tree-layout';
import { example } from './helpers';

const v1 = compile(example('valid/v1_basit.tl'));
const e1 = compile(example('invalid/e1_noktali_virgul.tl'));

describe('parse replay (ağacın aşağıdan yukarı büyümesi)', () => {
  const parse = v1.parse!;
  const replay = buildParseReplay(parse);

  it('her adım için bir orman üretir; başlangıçta orman boş', () => {
    expect(replay.forests).toHaveLength(parse.steps.length);
    expect(forestAt(replay, -1)).toEqual([]);
  });

  it('ilk shift tek yaprak; yaprak ilk token', () => {
    expect(parse.steps[0].action.kind).toBe('shift');
    const f0 = forestAt(replay, 0);
    expect(f0).toHaveLength(1);
    expect(parse.nodes.get(f0[0])!.token?.type).toBe('INTERSECTION');
  });

  it('shift yığını 1 uzatır, reduce |β|-1 kısaltır', () => {
    parse.steps.forEach((s, k) => {
      const before = k === 0 ? 0 : replay.forests[k - 1].length;
      const after = replay.forests[k].length;
      if (s.action.kind === 'shift') expect(after).toBe(before + 1);
      if (s.action.kind === 'reduce') expect(after).toBe(before - s.childNodeIds!.length + 1);
    });
  });

  it("accept adımında orman tek köktür ve parse tree'nin kendisidir", () => {
    const last = parse.steps.length - 1;
    expect(parse.steps[last].action.kind).toBe('accept');
    expect(forestAt(replay, last)).toEqual([parse.tree!.id]);
    expect(forestAt(replay, 10_000)).toEqual([parse.tree!.id]); // sınır dışı imleç kenetlenir
  });

  it('sözdizimi hatasında kısmi orman hatasız üretilir', () => {
    const r = buildParseReplay(e1.parse);
    expect(e1.failedAt).toBe('Syntax');
    expect(r.forests.length).toBe(e1.parse!.steps.length);
    expect(r.forests.at(-1)!.length).toBeGreaterThan(1);
  });
});

describe('stepView', () => {
  it('parse: reduce adımında aralık yeni ebeveynin span\'i, çocuklar listelenir', () => {
    const k = v1.parse!.steps.findIndex((s) => s.action.kind === 'reduce' && s.childNodeIds!.length > 1);
    const view = stepView(v1, 'parse', k);
    const node = v1.parse!.nodes.get(view.activeNodeId!)!;
    expect(view.traceRow).toBe(k);
    expect(view.childNodeIds).toEqual(v1.parse!.steps[k].childNodeIds);
    expect(view.range).toEqual({ from: node.span.from.offset, to: node.span.to.offset });
    expect(v1.source.slice(view.range!.from, view.range!.to)).toContain(node.children[0].token?.lexeme ?? '');
  });

  it('parse: hata adımında lookahead token vurgulanır', () => {
    const k = e1.parse!.steps.length - 1;
    const view = stepView(e1, 'parse', k);
    expect(view.isError).toBe(true);
    expect(view.range!.from).toBe(e1.parse!.steps[k].lookahead.offset);
  });

  it('scan: token kabulünde lexeme, diğer adımlarda o anki karakter vurgulanır', () => {
    const steps = v1.scan.steps;
    const kEmit = steps.findIndex((s) => s.emitted?.type === 'INTERSECTION');
    const emit = stepView(v1, 'scan', kEmit).range!;
    expect(v1.source.slice(emit.from, emit.to)).toBe('INTERSECTION');
    const kChar = steps.findIndex((s) => !s.emitted && s.char);
    const ch = stepView(v1, 'scan', kChar).range!;
    expect(ch.to - ch.from).toBe(1);
  });

  it('başlangıç imlecinde vurgu yok; adım sayıları aşamaya göre', () => {
    expect(stepView(v1, 'parse', -1)).toEqual({});
    expect(stepCount(v1, 'scan')).toBe(v1.scan.steps.length);
    expect(stepCount(v1, 'parse')).toBe(v1.parse!.steps.length);
    expect(stepCount(v1, 'run')).toBe(run(v1).summary.time + 1); // t = 0..T saniye
    expect(stepCount(e1, 'run')).toBe(0); // derleme hatalı → çalıştırma yok
  });
});

describe('ağaç yerleşimi', () => {
  const parse = v1.parse!;
  const layout = layoutForest([parse.tree!.id], parse.nodes);
  const byId = new Map(layout.nodes.map((n) => [n.id, n]));

  it('tüm düğümler yerleşir; yapraklar en alt satırda girdi sırasıyla', () => {
    expect(layout.nodes).toHaveLength(parse.nodes.size);
    const leaves = layout.nodes.filter((n) => n.leaf).sort((a, b) => a.x - b.x);
    expect(leaves.every((n) => n.y === 0)).toBe(true);
    const tokens = v1.scan.tokens.slice(0, -1); // '$' ağaçta yok
    expect(leaves.map((n) => n.label)).toEqual(tokens.map((t) => t.type));
  });

  it('ebeveyn her çocuğunun üstünde; aynı satırda düğümler çakışmaz', () => {
    for (const l of layout.links) expect(byId.get(l.parent)!.y).toBeLessThanOrEqual(byId.get(l.child)!.y - NODE_DY);
    const rows = new Map<number, number[]>();
    for (const n of layout.nodes) rows.set(n.y, [...(rows.get(n.y) ?? []), n.x]);
    for (const xs of rows.values()) expect(new Set(xs).size).toBe(xs.length);
  });

  it('reduce mevcut düğümleri yerinden oynatmaz', () => {
    const replay = buildParseReplay(parse);
    const k = parse.steps.findIndex((s, i) => i > 0 && s.action.kind === 'reduce');
    const before = layoutForest(forestAt(replay, k - 1), parse.nodes);
    const after = new Map(layoutForest(forestAt(replay, k), parse.nodes).nodes.map((n) => [n.id, n]));
    for (const n of before.nodes) expect(after.get(n.id)).toMatchObject({ x: n.x, y: n.y });
  });

  it('iç düğümde kural numarası, yaprakta lexeme alt etiket olur', () => {
    const root = byId.get(parse.tree!.id)!;
    expect(root).toMatchObject({ label: 'program', sub: 'P1', leaf: false });
    const num = layout.nodes.find((n) => n.label === 'NUMBER')!;
    expect(num.sub).toMatch(/^\d+$/);
    expect(layout.nodes.find((n) => n.label === 'PHASE')!.sub).toBeUndefined();
  });
});

describe('trace biçimi', () => {
  it('stack, kalan girdi ve eylem metni', () => {
    const { table } = getTable();
    const s0 = v1.parse!.steps[0];
    expect(formatStack(s0)).toBe('0');
    expect(remainingInput(s0, v1.scan.tokens).startsWith('INTERSECTION ID {')).toBe(true);
    expect(remainingInput(s0, v1.scan.tokens).endsWith('$')).toBe(true);
    expect(describeStep(s0, table)).toMatch(/^shift \d+$/);
    expect(describeStep(v1.parse!.steps.at(-1)!, table)).toBe('accept');
    expect(describeStep(e1.parse!.steps.at(-1)!, table)).toBe('HATA');
  });
});

// ───────────── Milestone C: DFA ve otomat yerleşimi, genişletilmiş stepView ─────────────
import { DELTA, DFA_STATES } from '../src/core/pipeline';
import { DFA_LAYOUT, dfaEdges, findDfaEdge } from '../src/ui/logic/dfa-layout';
import { groupItems, layoutAutomaton } from '../src/ui/logic/automaton-layout';

describe('Scanner DFA yerleşimi', () => {
  const edges = dfaEdges();

  it('her durumun koordinatı var', () => {
    for (const s of DFA_STATES) expect(DFA_LAYOUT[s]).toBeDefined();
  });

  it('DELTA tablosundaki her geçiş bir kenarda yer alır', () => {
    for (const s of DFA_STATES)
      for (const [cls, to] of Object.entries(DELTA[s])) {
        const e = findDfaEdge(edges, s, to!);
        expect(e?.kind).toBe('delta');
        expect(e!.classes).toContain(cls);
      }
  });

  it('v1 ve e3 taramasındaki her adımın diyagramda bir kenarı var', () => {
    const e3 = compile(example('invalid/e3_gecersiz_karakter.tl'));
    for (const c of [v1, e3])
      for (const st of c.scan.steps) expect(findDfaEdge(edges, st.fromState, st.toState), `${st.fromState}>${st.toState}`).toBeDefined();
  });
});

describe('LR(1) otomat yerleşimi', () => {
  const { automaton, grammar } = getTable();
  const layout = layoutAutomaton(automaton);

  it('114 düğüm; kenar sayısı toplam geçiş sayısına eşit', () => {
    expect(layout.nodes).toHaveLength(114);
    const total = automaton.transitions.reduce((k, m) => k + m.size, 0);
    expect(layout.edges).toHaveLength(total);
  });

  it("I0 sütun 0'da; ileri kenarlar bir sonraki sütuna gider", () => {
    expect(layout.nodes[0].depth).toBe(0);
    for (const e of layout.edges)
      if (!e.back) expect(layout.nodes[e.to].depth).toBe(layout.nodes[e.from].depth + 1);
    for (const n of layout.nodes) expect(n.depth).toBeGreaterThanOrEqual(0);
  });

  it('aynı sütunda iki düğüm üst üste binmez', () => {
    const seen = new Set(layout.nodes.map((n) => `${n.x},${n.y}`));
    expect(seen.size).toBe(114);
  });

  it("I0'ın kernel item'ı [S' → · program, $]; lookahead'ler birleşik", () => {
    const rows = groupItems(automaton.states[0], grammar);
    expect(rows[0].kernel).toBe(true);
    expect(rows[0].text).toBe("[S' → · program, $]");
    expect(rows.filter((r) => r.kernel)).toHaveLength(1);
    const keys = rows.map((r) => `${r.prod}.${r.dot}`);
    expect(new Set(keys).size).toBe(keys.length);
  });
});

describe('stepView: tablo, otomat ve DFA alanları', () => {
  it('parse adımında tableCell = step.tableCell; reduce adımında kural ve GOTO hücresi', () => {
    v1.parse!.steps.forEach((s, k) => {
      const v = stepView(v1, 'parse', k);
      expect(v.tableCell).toEqual(s.tableCell);
      expect(v.activeState).toBe(s.stateStack.at(-1));
      if (s.action.kind === 'reduce') {
        expect(v.reduceProd).toBe(s.action.prod);
        expect(v.gotoCell).toEqual(s.gotoCell);
      } else expect(v.reduceProd).toBeUndefined();
    });
  });

  it("e1'in hata adımında tableCell dolu ve isError", () => {
    const k = e1.parse!.steps.length - 1;
    const v = stepView(e1, 'parse', k);
    expect(v.isError).toBe(true);
    expect(v.tableCell).toEqual(e1.parse!.steps[k].tableCell);
  });

  it("scan'de tokenCount monoton artar ve sonda '$' hariç tüm token'lar", () => {
    let prev = 0;
    v1.scan.steps.forEach((s, k) => {
      const v = stepView(v1, 'scan', k);
      expect(v.dfaFrom).toBe(s.fromState);
      expect(v.dfaTo).toBe(s.toState);
      expect(v.tokenCount!).toBeGreaterThanOrEqual(prev);
      prev = v.tokenCount!;
    });
    expect(prev).toBe(v1.scan.tokens.length - 1);
  });
});

describe('DFA kenarları benzersiz', () => {
  it('her (kaynak, hedef) çifti tek kenar', () => {
    const keys = dfaEdges().map((e) => `${e.from}>${e.to}`);
    expect(new Set(keys).size).toBe(keys.length);
  });
});

// ───────────── Milestone D: çalıştırma oynatması ─────────────
import { activeEventAt, runReplayOf } from '../src/ui/logic/run-replay';
import { armGeometry, SIM_C } from '../src/ui/logic/intersection-layout';

describe('çalıştırma oynatması (adım = 1 sn)', () => {
  const r = runReplayOf(v1);
  const res = run(v1);

  it('saniye başına bir örnek; süre özetle aynı; önbellekli', () => {
    expect(r.samples.length).toBe(res.summary.time + 1);
    expect(r.duration).toBe(res.summary.time);
    expect(runReplayOf(v1)).toBe(r);
  });

  it('her saniyedeki aktif olayın zamanı ≤ t ve bir sonraki olay > t', () => {
    for (let t = 0; t <= r.duration; t++) {
      const i = r.eventIndexAt[t];
      if (i >= 0) expect(r.events[i].time).toBeLessThanOrEqual(t);
      if (i + 1 < r.events.length) expect(r.events[i + 1].time).toBeGreaterThan(t);
    }
  });

  it("ışık aralıkları bitişik ve [0, T]'yi kaplar", () => {
    for (const d of r.roads) {
      const spans = r.lightSpans[d]!;
      expect(spans[0].from).toBe(0);
      expect(spans.at(-1)!.to).toBe(r.duration);
      spans.slice(1).forEach((s, i) => expect(s.from).toBe(spans[i].to));
    }
  });

  it('PHASE GREEN aralığı Gantt\'ta yeşil görünür', () => {
    const ph = r.events.find((e) => e.type === 'phase' && e.color === 'GREEN');
    if (ph?.type !== 'phase') throw new Error('yeşil faz yok');
    const span = r.lightSpans[ph.roads[0]]!.find((s) => s.from <= ph.time && ph.time < s.to)!;
    expect(span.light).toBe('GREEN');
  });

  it("stepView('run') aralığı aktif deyim düğümünün span'i", () => {
    const t = 5;
    const e = activeEventAt(r, t)!;
    const node = v1.parse!.nodes.get(e.nodeId)!;
    const v = stepView(v1, 'run', t);
    expect(v.activeNodeId).toBe(e.nodeId);
    expect(v.range).toEqual({ from: node.span.from.offset, to: node.span.to.offset });
    expect(stepView(v1, 'run', -1)).toEqual({});
  });

  it('v2: IF koşulu doğru → then dalı', () => {
    const r2 = runReplayOf(compile(example('valid/v2_yogun.tl')));
    const ifs = r2.events.filter((e) => e.type === 'if');
    expect(ifs.length).toBeGreaterThan(0);
    expect(ifs[0].type === 'if' && ifs[0].branch).toBe('then');
  });

  it('e8: güvensiz geçiş derleme anında yakalanır, oynatılacak çalıştırma yok', () => {
    const c8 = compile(example('invalid/e8_gecis_cakismasi.tl'));
    expect(c8.failedAt).toBe('Semantic');
    const r8 = runReplayOf(c8);
    expect(r8.events).toHaveLength(0);
    expect(r8.error).toBeUndefined();
    expect(activeEventAt(r8, 0)).toBeUndefined();
  });

  it('kavşak: ilk araç durma çizgisinin dış tarafında, kuyruk merkezden uzaklaşır', () => {
    for (const d of ['NORTH', 'SOUTH', 'EAST', 'WEST'] as const) {
      const a = armGeometry(d);
      const dist = (i: number) => Math.hypot(a.car(i).x - SIM_C, a.car(i).y - SIM_C);
      expect(dist(1)).toBeGreaterThan(dist(0));
      expect(dist(0)).toBeGreaterThan(Math.hypot(a.stop[0].x - SIM_C, a.stop[0].y - SIM_C));
    }
  });
});

// ───────────── Milestone E: sade ağaç, bölücüler ─────────────
import { countLeaves, isPunctuationType, simplifyForest, visibleId } from '../src/ui/logic/simplify-tree';

describe('sade ağaç görünümü', () => {
  const nodes = v1.parse!.nodes;
  const root = v1.parse!.tree!.id;
  const f = simplifyForest([root], nodes);

  it('kök id korunur; noktalama yaprağı yok; düğüm sayısı azalır', () => {
    expect(f.rootIds).toEqual([root]);
    for (const n of f.nodes.values()) if (n.token) expect(isPunctuationType(n.token.type)).toBe(false);
    expect(f.nodes.size).toBeLessThan(nodes.size);
    expect(layoutForest(f.rootIds, f.nodes).nodes.length).toBe(f.nodes.size);
  });

  it('her gizli düğüm görünür bir ataya eşlenir', () => {
    for (const id of nodes.keys()) expect(visibleId(f, id), `düğüm ${id}`).toBeDefined();
  });

  it('tek çocuklu zincirler birleşir: stmt › phase_stmt (kural P16)', () => {
    const merged = [...f.nodes.values()].find((n) => n.symbol.endsWith('› phase_stmt'));
    expect(merged?.production).toBe(16);
    for (const n of f.nodes.values()) if (!n.token) expect(n.children.length).toBeGreaterThan(1);
  });

  it('adım ormanlarında da çalışır (e1 kısmi orman dahil); okunan token sayısı korunur', () => {
    for (const c of [v1, e1]) {
      const replay = buildParseReplay(c.parse);
      replay.forests.forEach((roots, k) => {
        const s = simplifyForest(roots, c.parse!.nodes);
        expect(() => layoutForest(s.rootIds, s.nodes)).not.toThrow();
        const shifts = c.parse!.steps.slice(0, k + 1).filter((st) => st.action.kind === 'shift').length;
        expect(countLeaves(roots, c.parse!.nodes)).toBe(shifts);
      });
    }
  });
});
