import { describe, expect, it } from 'vitest';
import type { ExecEvent } from '../src/core/runtime/executor';
import { compile, formatError, run } from '../src/core/pipeline';
import { example } from './helpers';

type Phase = Extract<ExecEvent, { type: 'phase' }>;
const greens = (events: ExecEvent[]) =>
  events.filter((e): e is Phase => e.type === 'phase' && e.color === 'GREEN');
const nsGreen = (events: ExecEvent[]) => greens(events).filter((e) => e.roads.includes('NORTH') && e.roads.includes('SOUTH'));

/** ARCHITECTURE.md §8 — geçerli programlar ve beklenen çalışma davranışı. */
describe('geçerli örnekler (§8)', () => {
  const cases: Array<[string, (events: ExecEvent[]) => void]> = [
    ['v1_basit', (ev) => expect(nsGreen(ev).map((e) => e.duration)).toEqual([15])],
    ['v2_yogun', (ev) => expect(nsGreen(ev).map((e) => e.duration)).toEqual([30])],
    ['v3_dort_yol', (ev) => {
      expect(ev.filter((e) => e.type === 'repeat')).toHaveLength(2);
      expect(greens(ev)).toHaveLength(4);
    }],
    ['v4_ic_ice_if', (ev) => {
      expect(ev.filter((e) => e.type === 'if').map((e) => (e as { branch: string }).branch)).toEqual(['then', 'else']);
      expect(nsGreen(ev).map((e) => e.duration)).toEqual([25]);
    }],
    ['v5_else_if', (ev) => {
      expect(ev.filter((e) => e.type === 'if').map((e) => (e as { branch: string }).branch)).toEqual(['else-if', 'then']);
      expect(nsGreen(ev).map((e) => e.duration)).toEqual([35]);
    }],
    ['v6_repeat', (ev) => {
      expect(ev.filter((e) => e.type === 'repeat').map((e) => (e as { iteration: number }).iteration)).toEqual([1, 2, 3, 4]);
      expect(greens(ev)).toHaveLength(8);
    }],
  ];

  it.each(cases)('%s', (name, check) => {
    const c = compile(example(`valid/${name}.tl`));
    expect(c.errors.map(formatError)).toEqual([]);
    const r = run(c);
    expect(r.error).toBeUndefined();
    expect(r.events.at(-1)!.type).toBe('end');
    check(r.events);
  });
});

/** ARCHITECTURE.md §8 — hatalı programlar: hangi aşamada ve hangi mesajla durduğu. */
describe('hatalı örnekler (§8)', () => {
  const cases: Array<[string, string, string]> = [
    ['e1_noktali_virgul', 'Syntax', "Satır 7, sütun 3: ';' bekleniyordu, 'PHASE' bulundu"],
    ['e2_eksik_blok', 'Syntax', "'}' bekleniyordu, dosya sonu bulundu"],
    ['e3_gecersiz_karakter', 'Lexical', "Satır 3, sütun 14: geçersiz karakter '@'"],
    ['e4_yanlis_kelime', 'Syntax', "ID 'PHSE' beklenmiyordu"],
    ['e5_negatif_sure', 'Semantic', 'Satır 4: süre pozitif olmalı, -5 verildi'],
    ['e6_tanimsiz_yol', 'Semantic', 'Satır 5: WEST yolu tanımlanmadı'],
    ['e7_catisan_yesil', 'Semantic', 'Satır 5: NORTH ve EAST aynı anda yeşil olamaz (dik yollar)'],
    ['e8_gecis_cakismasi', 'Semantic', 'Satır 6: NORTH hâlâ yeşilken EAST yeşile geçemez'],
  ];

  it.each(cases)('%s → %s', (name, kind, message) => {
    const c = compile(example(`invalid/${name}.tl`));
    if (kind === 'Runtime') {
      expect(c.ok).toBe(true);
      const r = run(c);
      expect(r.error?.kind).toBe('Runtime');
      expect(formatError(r.error!)).toContain(message);
      return;
    }
    expect(c.ok).toBe(false);
    expect(c.failedAt).toBe(kind);
    // Hata varsa sonraki aşamalar çalışmaz.
    if (kind === 'Lexical') expect(c.parse).toBeUndefined();
    if (kind === 'Syntax') expect(c.semantic).toBeUndefined();
    expect(c.errors.map(formatError).join('\n')).toContain(message);
  });
});
