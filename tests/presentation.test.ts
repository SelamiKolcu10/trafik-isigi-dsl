// Sayfalar (4 aşama + sözlük), "Bu adımda ne oldu?" açıklamaları, "Neden böyle?" metinleri ve kod sözlüğü.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { compile, getTable, lalrStateCount } from '../src/core/pipeline';
import { explainStep, type StepExplanation } from '../src/ui/logic/explain-step';
import { GLOSSARY, codeNames, searchGlossary } from '../src/ui/logic/glossary';
import { PAGES, PARSE_VIEWS, STAGE_PAGE, STAGE_PAGES, adjacent, pageInfo, parseRoute, routeOf, viewsOf, type ViewId } from '../src/ui/logic/pages';
import { pipelineStatus } from '../src/ui/logic/pipeline-status';
import { stepCount } from '../src/ui/logic/replay';
import { runReplayOf } from '../src/ui/logic/run-replay';
import { GENERAL_QA, GENERAL_WHY, PIPELINE, WHY } from '../src/ui/logic/why';
import { example } from './helpers';

const root = new URL('../', import.meta.url);
const read = (path: string) => readFileSync(new URL(path, root), 'utf8');
const exists = (path: string) => existsSync(new URL(path, root));

const examples = ['valid', 'invalid'].flatMap((dir) =>
  readdirSync(new URL(`src/examples/${dir}/`, root)).map((f) => `${dir}/${f}`),
);
const compiled = (path: string) => compile(example(path));
const v1 = compiled('valid/v1_basit.tl');

/** Ters tırnaklar eşli olmalı ki metin kod/düz yazı olarak doğru bölünsün. */
const balanced = (text: string) => (text.match(/`/g)?.length ?? 0) % 2 === 0;
const allText = (e: StepExplanation) => [e.title, ...e.lines, ...e.facts.flat(), ...(e.items ?? [])];

/** Sayfalarda görünen bütün görünümler (+ hata varken eklenen 'errors'). */
const shownViews = new Set<ViewId>([
  'errors',
  ...PAGES.flatMap((p) => PARSE_VIEWS.flatMap((v) => viewsOf(p.id, v.id))),
]);

describe('sayfalar', () => {
  it('adres çözümleme', () => {
    expect(parseRoute('#/parse/tree')).toEqual({ page: 'parse', view: 'tree' });
    expect(parseRoute('/scan')).toEqual({ page: 'scan' });
    expect(parseRoute('#/parse/yok')).toEqual({ page: 'parse' });
    expect(parseRoute('#/tokens')).toBeUndefined();
    expect(parseRoute('')).toBeUndefined();
    expect(routeOf('parse', 'tree')).toBe('parse/tree');
    expect(routeOf('scan', 'tree')).toBe('scan');
  });

  it('PageUp/PageDown sırası: Sözcük → Gramer … Ağaç → Anlamsal → Çalıştırma', () => {
    expect(adjacent('scan', 'tree', -1)).toBeUndefined();
    expect(adjacent('scan', 'tree', 1)).toEqual({ page: 'parse', view: 'grammar' });
    expect(adjacent('parse', 'grammar', 1)).toEqual({ page: 'parse', view: 'automaton' });
    expect(adjacent('parse', 'tree', 1)).toEqual({ page: 'semantic' });
    expect(adjacent('semantic', 'table', -1)).toEqual({ page: 'parse', view: 'tree' });
    expect(adjacent('run', 'grammar', 1)).toBeUndefined();
    expect(adjacent('glossary', 'grammar', 1)).toBeUndefined();
  });

  it('aşamanın sayfası o aşamaya ait; her aşama sayfasının bir özet kartı var', () => {
    for (const [stage, page] of Object.entries(STAGE_PAGE)) expect(pageInfo(page).stage).toBe(stage);
    expect(PIPELINE.map((p) => p.group)).toEqual(STAGE_PAGES.map((p) => p.id));
  });
});

describe('"Neden böyle?" metinleri', () => {
  it('sayfalarda görünen her görünümün açıklaması var (fazlası yok); dosyalar mevcut; ters tırnaklar eşli', () => {
    expect(Object.keys(WHY).sort()).toEqual([...shownViews].sort());
    for (const id of shownViews) {
      const w = WHY[id];
      expect(w.what.length, id).toBeGreaterThan(20);
      expect(w.why.length, id).toBeGreaterThan(0);
      for (const f of w.code) expect(exists(f), f).toBe(true);
      for (const t of [w.what, ...w.why, ...w.qa.flatMap((x) => [x.q, x.a])]) expect(balanced(t), t).toBe(true);
    }
    for (const x of GENERAL_QA) expect(balanced(x.q) && balanced(x.a)).toBe(true);
    for (const t of GENERAL_WHY) expect(balanced(t), t).toBe(true);
  });

  it('metinlerdeki sayılar çekirdekle aynı (114 durum, LALR 77, 44 kural)', () => {
    const { automaton, grammar, table } = getTable();
    expect(automaton.states.length).toBe(114);
    expect(lalrStateCount(automaton)).toBe(77);
    expect(grammar.productions.length).toBe(44);
    expect(table.conflicts).toHaveLength(0);
    expect(WHY.automaton.what).toContain('114 durum');
    expect(WHY.automaton.why.join(' ')).toContain('77 durum');
    expect(WHY.grammar.what).toContain('44 kural');
  });
});

describe('"Bu adımda ne oldu?" açıklamaları', () => {
  it('başlangıç (imleç -1) her aşamada açıklanır', () => {
    for (const stage of ['scan', 'parse', 'run'] as const) expect(explainStep(v1, stage, -1)?.title).toBe('Başlangıç');
  });

  it('her örnekte her tarama adımı tanınan bir geçişle açıklanır', () => {
    for (const path of examples) {
      const c = compiled(path);
      c.scan.steps.forEach((s, k) => {
        const e = explainStep(c, 'scan', k)!;
        expect(e, `${path} #${k}`).toBeDefined();
        expect(e.title, `${path} #${k} ${s.fromState}→${s.toState}`).not.toContain(' → '); // varsayılan dala düşmedi
        for (const t of allText(e)) expect(balanced(t), t).toBe(true);
      });
    }
  });

  it('shift: gerekçe öğesinde nokta sıradaki token\'ın önünde', () => {
    v1.parse!.steps.forEach((s, k) => {
      if (s.action.kind !== 'shift') return;
      const e = explainStep(v1, 'parse', k)!;
      expect(e.tone).toBe('shift');
      expect(e.items!.length, `adım ${k}`).toBeGreaterThan(0);
      expect(e.items!.some((it) => it.includes(`· ${s.lookahead.type}`)), `adım ${k}`).toBe(true);
    });
  });

  it('reduce: tam olarak bir tamamlanmış öğe [A → α ·, lookahead] ve doğru GOTO hedefi', () => {
    const { table } = getTable();
    v1.parse!.steps.forEach((s, k) => {
      if (s.action.kind !== 'reduce') return;
      const e = explainStep(v1, 'parse', k)!;
      expect(e.items, `adım ${k}`).toHaveLength(1);
      expect(e.items![0]).toMatch(new RegExp(`·, ${s.lookahead.type.replace(/[$()]/g, '\\$&')}\\]$`));
      const [top, lhs] = s.gotoCell!;
      expect(e.facts.find(([label]) => label === 'GOTO hücresi')?.[1]).toBe(`GOTO[${top}, ${lhs}] = ${table.goto[top].get(lhs)}`);
      for (const t of allText(e)) expect(balanced(t), t).toBe(true);
    });
  });

  it('son adım: geçerli programda kabul, hatalıda boş hücre ve beklenen token\'lar', () => {
    const last = (c: ReturnType<typeof compile>) => explainStep(c, 'parse', c.parse!.steps.length - 1)!;
    expect(last(v1).tone).toBe('accept');
    const e1 = compiled('invalid/e1_noktali_virgul.tl');
    const err = last(e1);
    expect(err.tone).toBe('error');
    expect(err.lines.join(' ')).toContain('`;`');
  });

  it('çalıştırma: her saniye açıklanır; IF kararı nedeniyle birlikte yazılır', () => {
    const v4 = compiled('valid/v4_ic_ice_if.tl');
    const T = stepCount(v4, 'run');
    let sawIf = false;
    for (let t = 0; t < T; t++) {
      const e = explainStep(v4, 'run', t)!;
      expect(e, `t=${t}`).toBeDefined();
      if (e.lines.some((l) => l.includes('IF koşulu'))) sawIf = true;
      for (const x of allText(e)) expect(balanced(x), x).toBe(true);
    }
    expect(sawIf).toBe(true);
    expect(T).toBe(runReplayOf(v4).samples.length);
  });
});

describe('kod sözlüğü', () => {
  it('adlar tekrarlanmaz; her ad belirtilen dosyada gerçekten geçer', () => {
    const terms = GLOSSARY.flatMap((g) => g.entries.map((e) => e.term));
    expect(new Set(terms).size).toBe(terms.length);
    for (const g of GLOSSARY)
      for (const e of g.entries) {
        if (!e.file) continue;
        const src = read(e.file);
        for (const name of codeNames(e.term)) expect(src.includes(name), `${name} → ${e.file}`).toBe(true);
      }
  });

  it('arama: koddaki ad, Türkçesi ve Türkçe büyük harf', () => {
    const found = (q: string) => searchGlossary(q).flatMap((g) => g.entries.map((e) => e.term));
    expect(found('greenfor')).toContain('greenFor');
    expect(found('kuyruk')).toContain('queue');
    expect(found('İNDİRGEME')).toContain('reduce');
    expect(found('')).toHaveLength(GLOSSARY.reduce((n, g) => n + g.entries.length, 0));
    expect(found('qqqq')).toEqual([]);
  });
});

describe('genel bakış: aşama durumları', () => {
  it('geçerli programda hepsi başarılı; hatalıda hatanın aşaması ve sonrası', () => {
    expect(Object.values(pipelineStatus(v1)).map((s) => s.state)).toEqual(['ok', 'ok', 'ok', 'ok']);
    const st = (path: string) => {
      const c = compiled(path);
      return Object.values(pipelineStatus(c, runReplayOf(c).error)).map((s) => s.state);
    };
    expect(st('invalid/e3_gecersiz_karakter.tl')).toEqual(['error', 'skipped', 'skipped', 'skipped']);
    expect(st('invalid/e1_noktali_virgul.tl')).toEqual(['ok', 'error', 'skipped', 'skipped']);
    expect(st('invalid/e7_catisan_yesil.tl')).toEqual(['ok', 'ok', 'error', 'skipped']);
    expect(st('invalid/e8_gecis_cakismasi.tl')).toEqual(['ok', 'ok', 'error', 'skipped']);
  });
});
