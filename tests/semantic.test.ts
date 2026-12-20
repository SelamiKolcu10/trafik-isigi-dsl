import { describe, expect, it } from 'vitest';
import { compile, formatError } from '../src/core/pipeline';
import { program } from './helpers';

const semErrors = (src: string) => {
  const c = compile(src);
  expect(c.failedAt === undefined || c.failedAt === 'Semantic').toBe(true);
  return c.errors.map(formatError);
};

describe('anlamsal analiz', () => {
  it('geçerli programda sembol tablosu dolar, tüm kontroller ✓', () => {
    const c = compile(program('ROAD NORTH RATE 12; ROAD EAST;', 'PHASE NORTH GREEN 10;'));
    expect(c.ok).toBe(true);
    expect(c.semantic!.symbols.get('NORTH')).toMatchObject({ rate: 12, rateGiven: true, line: 2 });
    expect(c.semantic!.symbols.get('EAST')).toMatchObject({ rate: 5, rateGiven: false });
    expect(c.semantic!.checks.every((ch) => ch.ok)).toBe(true);
  });

  it('güvensiz geçiş: sarıdan doğrudan dik yola yeşil', () => {
    expect(semErrors(program('ROAD NORTH; ROAD EAST;', 'PHASE NORTH GREEN 5;\nPHASE NORTH YELLOW 3;\nPHASE EAST GREEN 5;'))).toEqual([
      'Satır 5: NORTH hâlâ sarıken EAST yeşile geçemez (araya YELLOW ve ALL RED ekleyin)',
    ]);
  });

  it('güvensiz geçiş: yalnızca bir IF dalında olsa da yakalanır', () => {
    const src = program('ROAD NORTH; ROAD EAST;', 'IF QUEUE NORTH > 3 { PHASE NORTH GREEN 5; } ELSE { ALL RED 1; }\nPHASE EAST GREEN 5;');
    expect(semErrors(src)).toEqual(['Satır 4: NORTH hâlâ yeşilken EAST yeşile geçemez (bazı dallarda) (araya YELLOW ve ALL RED ekleyin)']);
  });

  it('güvensiz geçiş: REPEAT turunun sonu bir sonraki turun başına bağlanır', () => {
    const bad = program('ROAD NORTH; ROAD EAST;', 'REPEAT 2 {\nPHASE EAST GREEN 5;\nPHASE EAST YELLOW 2;\nALL RED 1;\nPHASE NORTH GREEN 5;\n}');
    expect(semErrors(bad)).toEqual(['Satır 4: NORTH hâlâ yeşilken EAST yeşile geçemez (bazı dallarda) (araya YELLOW ve ALL RED ekleyin)']);
    // Tek tur: ikinci tura dönülmediği için güvenli.
    expect(semErrors(bad.replace('REPEAT 2', 'REPEAT 1'))).toEqual([]);
  });

  it('ALL RED ve uyumlu yollar arasında geçiş serbesttir', () => {
    expect(semErrors(program('ROAD NORTH; ROAD SOUTH; ROAD EAST;', 'PHASE NORTH GREEN 5;\nPHASE SOUTH GREEN 5;\nPHASE NORTH YELLOW 2;\nALL RED 1;\nPHASE EAST GREEN 5;'))).toEqual([]);
  });

  it('toplam süre 24 saati aşamaz (en kötü dal × REPEAT)', () => {
    expect(semErrors(program('ROAD NORTH;', 'REPEAT 100 { REPEAT 100 { ALL RED 9; } }'))).toEqual([
      'Satır 1: programın en uzun süresi 90000 sn, sınır 86400 sn (24 saat)',
    ]);
    expect(semErrors(program('ROAD NORTH;', 'REPEAT 100 { REPEAT 100 { ALL RED 8; } }'))).toEqual([]);
  });

  it('aynı yolun iki kez tanımlanması', () => {
    expect(semErrors('INTERSECTION t {\nROAD NORTH;\nROAD EAST;\nROAD NORTH RATE 3;\nALL RED 1;\n}')).toEqual([
      'Satır 4: NORTH yolu zaten tanımlı (satır 2)',
    ]);
  });

  it('tanımsız yol: fazda ve koşulda', () => {
    expect(semErrors(program('ROAD NORTH;', 'IF QUEUE WEST > 1 { PHASE SOUTH GREEN 5; }'))).toEqual([
      'Satır 3: WEST yolu tanımlanmadı (ROAD WEST; ekleyin)',
      'Satır 3: SOUTH yolu tanımlanmadı (ROAD SOUTH; ekleyin)',
    ]);
  });

  it('sıfır ve negatif süre (PHASE ve ALL RED)', () => {
    expect(semErrors(program('ROAD NORTH;', 'PHASE NORTH GREEN 0;\nALL RED -2;'))).toEqual([
      'Satır 3: süre pozitif olmalı, 0 verildi',
      'Satır 4: süre pozitif olmalı, -2 verildi',
    ]);
  });

  it('aynı fazda dik yollar yeşil olamaz; uyumlu çiftler ve sarı serbest', () => {
    const decls = 'ROAD NORTH; ROAD SOUTH; ROAD EAST; ROAD WEST;';
    expect(semErrors(program(decls, 'PHASE NORTH, SOUTH GREEN 5;\nPHASE NORTH, SOUTH YELLOW 2;\nALL RED 1;\nPHASE EAST, WEST GREEN 5;'))).toEqual([]);
    expect(semErrors(program(decls, 'PHASE SOUTH, WEST GREEN 5;'))).toEqual([
      'Satır 3: SOUTH ve WEST aynı anda yeşil olamaz (dik yollar)',
    ]);
    expect(semErrors(program(decls, 'PHASE NORTH, EAST YELLOW 5;'))).toEqual([]);
  });

  it('REPEAT sayısı 1–100 arasında olmalı', () => {
    expect(semErrors(program('ROAD NORTH;', 'REPEAT 0 { ALL RED 1; }\nREPEAT 101 { ALL RED 1; }\nREPEAT 100 { ALL RED 1; }'))).toEqual([
      'Satır 3: REPEAT sayısı 1–100 arasında olmalı, 0 verildi',
      'Satır 4: REPEAT sayısı 1–100 arasında olmalı, 101 verildi',
    ]);
  });

  it('iç içe bloklar ve ELSE IF zinciri de kontrol edilir; kontrol listesi ✗ gösterir', () => {
    const c = compile(program('ROAD NORTH;', 'IF 1 > 2 { ALL RED 1; } ELSE IF 2 > 1 { REPEAT 2 { PHASE NORTH GREEN -1; } } ELSE { ALL RED 0; }'));
    expect(c.errors.map((e) => e.message)).toEqual(['süre pozitif olmalı, -1 verildi', 'süre pozitif olmalı, 0 verildi']);
    expect(c.semantic!.checks.find((ch) => ch.id === 'positive-duration')).toMatchObject({ ok: false, errorCount: 2 });
  });
});
