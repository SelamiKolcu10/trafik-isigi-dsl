import { describe, expect, it } from 'vitest';
import { compile, execute, formatError, run } from '../src/core/pipeline';
import { runToEnd } from '../src/core/runtime/executor';
import { example, program } from './helpers';

const runSrc = (src: string, opts = {}) => {
  const c = compile(src);
  expect(c.errors).toEqual([]);
  return run(c, opts);
};

/**
 * Yürütücünün kendi (ikinci katman) kontrolünü denemek için anlamsal analizi atlayarak çalıştırır.
 * Normal akışta bu programlar anlamsal analizde reddedilir ve buraya hiç gelmez.
 */
const runUnchecked = (src: string) => {
  const c = compile(src);
  expect(c.failedAt).toBe('Semantic');
  return runToEnd(c.parse!.tree!, c.semantic!.symbols);
};

describe('simülasyon', () => {
  it('RATE 60 → her saniye bir varış; yeşilde 2 saniyede bir araç geçer', () => {
    const r = runSrc(program('ROAD NORTH RATE 60;', 'ALL RED 10;\nPHASE NORTH GREEN 10;'));
    expect(r.error).toBeUndefined();
    expect(r.summary.roads[0]).toMatchObject({ arrived: 20, passed: 5, waiting: 15 });
    expect(r.sim.history).toHaveLength(21); // t=0..20
    expect(r.sim.history[10].queues.NORTH).toBe(10);
  });

  it('aynı seed ile sonuç birebir aynıdır', () => {
    const src = example('ornek.tl');
    const a = runSrc(src, { seed: 7 });
    const b = runSrc(src, { seed: 7 });
    expect(a.events).toEqual(b.events);
    expect(a.summary).toEqual(b.summary);
  });

  it('IF koşulu o anki kuyruk değerleriyle değerlendirilir', () => {
    const r = runSrc(program('ROAD NORTH RATE 60;', 'ALL RED 5;\nIF QUEUE NORTH >= 5 { PHASE NORTH GREEN 4; } ELSE { PHASE NORTH GREEN 8; }'));
    const ifEv = r.events.find((e) => e.type === 'if')!;
    expect(ifEv).toMatchObject({ result: true, branch: 'then', detail: 'QUEUE NORTH(5) >= 5 → doğru' });
    expect(r.events.find((e) => e.type === 'phase')).toMatchObject({ duration: 4, time: 5 });
  });

  it('fazda adı geçmeyen yollar kırmızı olur', () => {
    const r = runSrc(program('ROAD NORTH; ROAD SOUTH; ROAD EAST;', 'PHASE NORTH GREEN 3;'));
    expect(r.events[0]).toMatchObject({ type: 'phase', lights: { NORTH: 'GREEN', SOUTH: 'RED', EAST: 'RED' } });
  });

  it('ikinci katman: dik yol sarıyken yeşile geçişi yürütücü de durdurur (ALL RED gerekir)', () => {
    const r = runUnchecked(program('ROAD NORTH; ROAD EAST;', 'PHASE NORTH GREEN 5;\nPHASE NORTH YELLOW 3;\nPHASE EAST GREEN 5;'));
    expect(r.error && formatError(r.error)).toBe(
      'Satır 5: NORTH hâlâ sarıken EAST yeşile geçemez (araya YELLOW ve ALL RED ekleyin)',
    );
    expect(r.events.at(-1)).toMatchObject({ type: 'error', time: 8 });
  });

  it('ALL RED ile geçiş serbesttir', () => {
    const r = runSrc(program('ROAD NORTH; ROAD EAST;', 'PHASE NORTH GREEN 5;\nPHASE NORTH YELLOW 3;\nALL RED 1;\nPHASE EAST GREEN 5;'));
    expect(r.error).toBeUndefined();
    expect(r.events.at(-1)).toMatchObject({ type: 'end', time: 14 });
  });

  it('simülasyon süresi sınırı aşılırsa durur', () => {
    const r = runSrc(program('ROAD NORTH;', 'REPEAT 100 { ALL RED 50; }'), { maxTime: 1000 });
    expect(r.error?.message).toBe('simülasyon süresi 1000 sn sınırını aştı');
  });

  it('generator adım adım ilerletilebilir (arayüz için)', () => {
    const { sim, events } = execute(compile(example('valid/v6_repeat.tl')));
    const first = events.next().value;
    expect(first).toMatchObject({ type: 'repeat', iteration: 1, total: 4, time: 0 });
    events.next(); // PHASE NORTH GREEN 10 (olay başta üretilir, süre sonra ilerler)
    expect(sim.time).toBe(0);
    events.next();
    expect(sim.time).toBe(10);
  });
});
