import { describe, expect, it } from 'vitest';
import { allErrors, createAppStore, lastIndex } from '../src/ui/store';
import { runReplayOf } from '../src/ui/logic/run-replay';
import { example } from './helpers';

const make = (path: string) => createAppStore(example(path), path);

describe('adım kontrolcüsü (store)', () => {
  it('açılışta 1. Sözcük analizi sayfasında ve son DFA adımında (tam token listesi görünür)', () => {
    const s = make('valid/v1_basit.tl').getState();
    expect(s).toMatchObject({ page: 'scan', stage: 'scan', parseView: 'grammar' });
    expect(s.cursor).toBe(s.compiled.scan.steps.length - 1);
    expect(allErrors(s)).toEqual([]);
  });

  it('imleç [-1, N-1] aralığına kenetlenir', () => {
    const store = make('valid/v1_basit.tl');
    const st = store.getState;
    st().first();
    expect(st().cursor).toBe(-1);
    st().prev();
    expect(st().cursor).toBe(-1);
    st().next();
    expect(st().cursor).toBe(0);
    st().seek(1e6);
    expect(st().cursor).toBe(lastIndex(st()));
    st().next();
    expect(st().cursor).toBe(lastIndex(st()));
  });

  it('oynatma: sondaysa baştan başlar, son adımda kendiliğinden durur', () => {
    const store = make('valid/v1_basit.tl');
    const st = store.getState;
    st().togglePlay();
    expect(st()).toMatchObject({ playing: true, cursor: -1 });
    st().seek(lastIndex(st()) - 1);
    expect(st().playing).toBe(true);
    st().next();
    expect(st().playing).toBe(false);
  });

  it('aşama değişince imleç sona gider (tam sonuç görünür); parse aşaması shift/reduce adımlarını sayar', () => {
    const store = make('valid/v1_basit.tl');
    store.getState().seek(3);
    store.getState().setStage('parse');
    const s = store.getState();
    expect(s.page).toBe('parse');
    expect(lastIndex(s)).toBe(s.compiled.parse!.steps.length - 1);
    expect(s.cursor).toBe(lastIndex(s));
  });

  it('setSource yeniden derler, oynatmayı durdurur, imleci yeni sona alır', () => {
    const store = make('valid/v1_basit.tl');
    store.getState().setPage('parse');
    store.getState().togglePlay();
    store.getState().setSource(example('invalid/e1_noktali_virgul.tl'), 'e1.tl');
    const s = store.getState();
    expect(s).toMatchObject({ playing: false, fileName: 'e1.tl' });
    expect(s.compiled.failedAt).toBe('Syntax');
    expect(s.cursor).toBe(s.compiled.parse!.steps.length - 1);
    expect(s.replay.forests).toHaveLength(s.compiled.parse!.steps.length);
  });

  it('hata türleri: e3 Lexical, e7 Semantic, e8 Semantic (güvensiz geçiş derleme anında)', () => {
    expect(allErrors(make('invalid/e3_gecersiz_karakter.tl').getState())[0].kind).toBe('Lexical');
    expect(allErrors(make('invalid/e7_catisan_yesil.tl').getState())[0].kind).toBe('Semantic');
    const e8 = make('invalid/e8_gecis_cakismasi.tl').getState();
    expect(e8.compiled.ok).toBe(false);
    expect(e8.runtimeError).toBeUndefined();
    expect(allErrors(e8).map((e) => e.kind)).toEqual(['Semantic']);
  });

  it('jumpTo her çağrıda yeni istek üretir; kod sütunlu sayfada kalır, sözlükten Sözcük analizine geçer', () => {
    const store = make('valid/v1_basit.tl');
    store.getState().setPage('parse', 'tree');
    store.getState().jumpTo(3, 1);
    store.getState().jumpTo(3, 1);
    expect(store.getState().jump).toEqual({ line: 3, col: 1, seq: 2 });
    expect(store.getState()).toMatchObject({ page: 'parse', parseView: 'tree' });
    store.getState().setPage('glossary');
    store.getState().jumpTo(5, 2);
    expect(store.getState()).toMatchObject({ page: 'scan', stage: 'scan' });
    store.getState().consumeJump();
    expect(store.getState().jump).toBeUndefined();
  });
});

describe('sayfalar ve otomat seçimi (store)', () => {
  it('aşama sayfası aşamayı değiştirir ve imleci sona alır', () => {
    const store = make('valid/v1_basit.tl');
    const st = store.getState;
    st().setPage('parse');
    expect(st()).toMatchObject({ page: 'parse', stage: 'parse', playing: false });
    expect(st().cursor).toBe(lastIndex(st()));
  });

  it('Sözdizimi alt görünümleri arasında imleç korunur; alt görünüm hatırlanır', () => {
    const store = make('valid/v1_basit.tl');
    const st = store.getState;
    st().setPage('parse', 'tree');
    st().seek(10);
    st().setPage('parse', 'trace');
    st().setPage('parse', 'table');
    expect(st()).toMatchObject({ stage: 'parse', cursor: 10, parseView: 'table' });
    st().setPage('scan');
    st().setPage('parse');
    expect(st().parseView).toBe('table');
  });

  it('aşamasız sayfa (anlamsal, sözlük) aşamayı ve imleci değiştirmez', () => {
    const store = make('valid/v1_basit.tl');
    const st = store.getState;
    st().seek(5);
    for (const p of ['semantic', 'glossary'] as const) {
      st().setPage(p);
      expect(st()).toMatchObject({ page: p, stage: 'scan', cursor: 5 });
    }
  });

  it('setStage o aşamanın sayfasına gider; aynı aşamada imleç korunur', () => {
    const store = make('valid/v1_basit.tl');
    const st = store.getState;
    st().setPage('parse', 'trace');
    st().setStage('run');
    expect(st()).toMatchObject({ page: 'run', stage: 'run' });
    st().setStage('scan');
    expect(st()).toMatchObject({ page: 'scan', stage: 'scan' });
    st().seek(2);
    st().setStage('scan');
    expect(st().cursor).toBe(2);
  });

  it('selectState durumu seçer ve temizler', () => {
    const store = make('valid/v1_basit.tl');
    store.getState().selectState(7);
    expect(store.getState().selectedState).toBe(7);
    store.getState().selectState(undefined);
    expect(store.getState().selectedState).toBeUndefined();
  });
});

describe("çalıştırma aşaması (store)", () => {
  it("Çalıştırma sayfası 'run' aşamasını açar; imleç t = 0..T", () => {
    const store = make('valid/v1_basit.tl');
    const st = store.getState;
    st().setPage('run');
    expect(st().stage).toBe('run');
    st().first();
    st().last();
    expect(st().cursor).toBe(runReplayOf(st().compiled).duration);
  });

  it('derleme hatalıysa çalıştırma adımı yok, çalışma zamanı hatası da yok', () => {
    for (const p of ['invalid/e1_noktali_virgul.tl', 'invalid/e8_gecis_cakismasi.tl']) {
      const s = make(p).getState();
      expect(lastIndex({ ...s, stage: 'run' })).toBe(-1);
      expect(runReplayOf(s.compiled).events).toHaveLength(0);
      expect(s.runtimeError).toBeUndefined();
    }
  });
});

describe('görünüm tercihleri (store)', () => {
  it('treeMode ve "Neden böyle?" çekmecesi imleci bozmaz', () => {
    const store = make('valid/v1_basit.tl');
    const st = store.getState;
    st().seek(10);
    st().setWhyOpen(true);
    expect(st().whyOpen).toBe(true);
    st().setTreeMode('simple');
    expect(st().treeMode).toBe('simple');
    expect(st().cursor).toBe(10);
  });
});
