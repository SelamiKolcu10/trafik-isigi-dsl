import { describe, expect, it } from 'vitest';
import { compile, execute, run } from '../src/core/pipeline';
import { runReplayOf } from '../src/ui/logic/run-replay';
import { example } from './helpers';

/** Hatalı bir program hiçbir yoldan (CLI, testler, arayüz oynatması) simülasyona geçmemeli. */
const mustNotRun = (source: string) => {
  const c = compile(source);
  expect(c.ok).toBe(false);
  expect(() => run(c)).toThrow('Hatalı program çalıştırılamaz');
  expect(() => execute(c)).toThrow('Hatalı program çalıştırılamaz');
  const replay = runReplayOf(c);
  expect(replay.events).toHaveLength(0);
  expect(replay.duration).toBe(0);
};

describe('hatalı program simülasyona geçmez', () => {
  it.each([
    'e1_noktali_virgul',
    'e2_eksik_blok',
    'e3_gecersiz_karakter',
    'e4_yanlis_kelime',
    'e5_negatif_sure',
    'e6_tanimsiz_yol',
    'e7_catisan_yesil',
    'e8_gecis_cakismasi',
  ])('%s', (name) => mustNotRun(example(`invalid/${name}.tl`)));

  it('boş ve anlamsız girdiler', () => {
    for (const s of ['', '   ', '// yalnızca yorum', 'INTERSECTION', '}}}', 'INTERSECTION x { }']) mustNotRun(s);
  });

  /**
   * Tarama: geçerli programlardan tek bir karakter silinerek üretilen her sürüm.
   * Derleme hata veriyorsa hiçbir çalıştırma yolu açılmamalı; derlemeden geçiyorsa çalışırken hata vermemeli.
   */
  it.each(['v1_basit', 'v3_dort_yol', 'v4_ic_ice_if', 'v5_else_if'])('%s: tek karakter silme taraması', (name) => {
    const src = example(`valid/${name}.tl`);
    let broken = 0;
    for (let i = 0; i < src.length; i++) {
      if (/\s/.test(src[i])) continue;
      const c = compile(src.slice(0, i) + src.slice(i + 1));
      if (c.ok) {
        expect(run(c).error).toBeUndefined();
        continue;
      }
      broken++;
      expect(() => run(c)).toThrow();
      expect(runReplayOf(c).events).toHaveLength(0);
    }
    expect(broken).toBeGreaterThan(50);
  });
});

/**
 * Sağlamlık: rastgele üretilmiş programlar. Derlemeden geçen her program, hangi seed ile çalışırsa
 * çalışsın çalışma zamanı hatası vermemeli (anlamsal analiz güvensiz geçişi ve süre sınırını önceden yakalar).
 */
describe('derlemeden geçen program çalışırken hata vermez (rastgele programlar)', () => {
  const DIRS = ['NORTH', 'SOUTH', 'EAST', 'WEST'];
  const GROUPS = [['NORTH'], ['SOUTH'], ['EAST'], ['WEST'], ['NORTH', 'SOUTH'], ['EAST', 'WEST']];
  const COLORS = ['GREEN', 'GREEN', 'YELLOW', 'RED'];

  // mulberry32: küçük, tekrarlanabilir sayı üreteci
  let state = 12345;
  const rnd = (n: number) => {
    let t = (state = (state + 0x6d2b79f5) | 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) % n;
  };
  const pick = <T,>(xs: T[]) => xs[rnd(xs.length)];

  const phase = () => {
    // Çoğunlukla uyumlu yollar; arada bir rastgele (dik olabilecek) çift.
    const roads = [...new Set(rnd(5) ? pick(GROUPS) : [pick(DIRS), pick(DIRS)])];
    return `PHASE ${roads.join(', ')} ${pick(COLORS)} ${1 + rnd(20)};`;
  };

  const stmts = (depth: number, n: number): string =>
    Array.from({ length: n }, () => {
      const k = depth > 2 ? pick(['phase', 'allred']) : pick(['phase', 'phase', 'allred', 'allred', 'if', 'repeat']);
      if (k === 'phase') return phase();
      if (k === 'allred') return `ALL RED ${1 + rnd(3)};`;
      if (k === 'if') {
        const other = rnd(2) ? ` ELSE { ${stmts(depth + 1, 1 + rnd(3))} }` : '';
        return `IF QUEUE ${pick(DIRS)} > ${rnd(6)} { ${stmts(depth + 1, 1 + rnd(3))} }${other}`;
      }
      return `REPEAT ${1 + rnd(4)} { ${stmts(depth + 1, 1 + rnd(4))} }`;
    }).join('\n');

  it('800 rastgele program × 3 seed', () => {
    let accepted = 0;
    let rejected = 0;
    for (let i = 0; i < 800; i++) {
      const decls = DIRS.map((d) => `ROAD ${d} RATE ${5 + rnd(40)};`).join('\n');
      const src = `INTERSECTION r {\n${decls}\n${stmts(0, 1 + rnd(5))}\n}`;
      const c = compile(src);
      if (!c.ok) {
        rejected++;
        expect(() => run(c)).toThrow();
        continue;
      }
      accepted++;
      for (const seed of [1, 7, 42]) expect(run(c, { seed }).error, src).toBeUndefined();
    }
    // Üretici iki tarafı da yeterince denemeli.
    expect(accepted).toBeGreaterThan(50);
    expect(rejected).toBeGreaterThan(50);
  });
});
