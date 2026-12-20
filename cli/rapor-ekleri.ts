/**
 * Rapor eklerini üretir (docs/rapor/ekler/). Elle kopyalanmaz; gramer ya da örnekler değişirse yeniden çalıştırın:
 *   npx tsx cli/rapor-ekleri.ts
 * A: tüm LR(1) item set'leri · C: 14 test programı (beklenen / gerçek çıktı) · D: parantezsiz IF çakışma deneyi.
 * ACTION/GOTO tablosu (B) arayüzdeki CSV / Markdown düğmeleriyle alınır.
 */
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { computeFirstFollow } from '../src/core/grammar/first-follow';
import { formatProduction, makeGrammar, TRAFFIC_RULES, type Grammar } from '../src/core/grammar/grammar';
import { buildAutomaton, isKernelItem, lalrStateCount, type Automaton, type ItemSet } from '../src/core/lr1/automaton';
import { coreKey, formatItem, isComplete } from '../src/core/lr1/item';
import { buildTable, formatAction } from '../src/core/lr1/table';
import { compile, formatError, getTable, run } from '../src/core/pipeline';

const OUT = 'docs/rapor/ekler';
mkdirSync(OUT, { recursive: true });

/** Aynı çekirdekli item'ları tek satırda toplar: [A → α · β, a / b / c] */
function formatItemSet(g: Grammar, s: ItemSet): string[] {
  const rows = new Map<string, { prod: number; dot: number; la: string[] }>();
  for (const it of s.items) {
    const k = coreKey(it);
    const r = rows.get(k);
    if (r) r.la.push(it.la);
    else rows.set(k, { prod: it.prod, dot: it.dot, la: [it.la] });
  }
  const kernel = (r: { prod: number; dot: number }) => isKernelItem({ prod: r.prod, dot: r.dot, la: '' });
  const list = [...rows.values()].sort((a, b) => Number(kernel(b)) - Number(kernel(a)) || a.prod - b.prod || a.dot - b.dot);
  return list.map((r) => `${kernel(r) ? '*' : ' '} ${formatItem(g, { prod: r.prod, dot: r.dot, la: r.la.join(' / ') })}`);
}

function stateBlock(a: Automaton, s: ItemSet): string {
  const g = a.grammar;
  const moves = [...a.transitions[s.id]].map(([X, j]) => `${X}→I${j}`).join(', ');
  const reduces = s.items.filter((it) => isComplete(g, it)).map((it) => (it.prod === 0 ? 'acc' : `r${it.prod} [${it.la}]`));
  return [
    `### I${s.id}${s.accessSymbol ? ` (gelinen sembol: \`${s.accessSymbol}\`)` : ' (başlangıç)'}`,
    '',
    '```',
    ...formatItemSet(g, s),
    '```',
    '',
    `Geçişler: ${moves || '—'}  `,
    `Reduce: ${reduces.length ? [...new Set(reduces)].join(', ') : '—'}`,
    '',
  ].join('\n');
}

// ── A: item set'ler ──────────────────────────────────────────────────────────
const { grammar, automaton, table } = getTable();
writeFileSync(
  path.join(OUT, 'A-item-setler.md'),
  [
    '# Ek A — Kanonik LR(1) item set\'lerinin tam listesi',
    '',
    `Gramer: ${grammar.productions.length - 1} kural (+ S' → program). Kanonik LR(1): **${automaton.states.length} durum**, ` +
      `ACTION/GOTO çakışması: **${table.conflicts.length}**. Aynı gramerin LALR(1) karşılığı: ${lalrStateCount(automaton)} durum.`,
    '',
    '`*` ile başlayan satırlar kernel item\'lardır; diğerleri closure ile eklenmiştir. Aynı çekirdekli item\'lar tek satırda, ' +
      'lookahead\'ler `/` ile ayrılarak yazılmıştır: `[A → α · β, a / b]` = `[A → α · β, a]` ve `[A → α · β, b]`.',
    '',
    'Bu dosya `npx tsx cli/rapor-ekleri.ts` ile üretilmiştir.',
    '',
    ...automaton.states.map((s) => stateBlock(automaton, s)),
  ].join('\n'),
);

// ── C: test programları ─────────────────────────────────────────────────────
interface Case {
  file: string;
  desc: string;
  expected: string;
  /** Gerçek çıktıda geçmesi gereken metin (doğrulama için). */
  mustContain: string[];
}
const CASES: Case[] = [
  { file: 'valid/v1_basit.tl', desc: 'Duyurudaki örnek program biçimi (RATE yok → varsayılan 5 araç/dk)', expected: 'Derleme başarılı. IF koşulu yanlış → ELSE dalı, N+S 15 sn yeşil; program sonuna kadar çalışır.', mustContain: ['Derleme başarılı', 'PHASE NORTH, SOUTH GREEN 15', 'BİTTİ'] },
  { file: 'valid/v2_yogun.tl', desc: 'Kuzey-güney ekseninde yüksek varış oranı', expected: 'Derleme başarılı. Kuyruk birikir, IF dalı seçilir → N+S 30 sn yeşil.', mustContain: ['Derleme başarılı', '→ then', 'PHASE NORTH, SOUTH GREEN 30', 'BİTTİ'] },
  { file: 'valid/v3_dort_yol.tl', desc: '4 yol, N+S ve E+W birlikte yeşil, REPEAT 2', expected: 'Derleme başarılı. Çakışma yok, döngü 2 kez döner (4 yeşil faz).', mustContain: ['Derleme başarılı', 'REPEAT 2/2', 'BİTTİ'] },
  { file: 'valid/v4_ic_ice_if.tl', desc: 'İç içe IF/ELSE, AND/OR, parantezli koşul', expected: 'Derleme başarılı. AND, OR\'dan sıkı bağlar: dış IF doğru (then), iç IF yanlış (else) → N+S 25 sn yeşil.', mustContain: ['Derleme başarılı', 'PHASE NORTH, SOUTH GREEN 25', 'BİTTİ'] },
  { file: 'valid/v5_else_if.tl', desc: 'ELSE IF zinciri', expected: 'Derleme başarılı. İlk koşul yanlış, ikinci (QUEUE NORTH > 5) doğru → N+S 35 sn yeşil.', mustContain: ['Derleme başarılı', 'PHASE NORTH, SOUTH GREEN 35', 'BİTTİ'] },
  { file: 'valid/v6_repeat.tl', desc: 'REPEAT 4 içinde 6 deyim', expected: 'Derleme başarılı. Döngü 4 kez döner (8 yeşil faz).', mustContain: ['Derleme başarılı', 'REPEAT 4/4', 'BİTTİ'] },
  { file: 'invalid/e1_noktali_virgul.tl', desc: '6. satırın sonunda `;` eksik', expected: "Sözdizimi hatası: `';' bekleniyordu`. Hata, eksik `;` yerine gelen ilk token'da (satır 7'deki PHASE) fark edilir.", mustContain: ["Satır 7, sütun 3: ';' bekleniyordu, 'PHASE' bulundu"] },
  { file: 'invalid/e2_eksik_blok.tl', desc: 'IF bloğunun `}` karakteri eksik', expected: "Sözdizimi hatası: `'}' bekleniyordu, dosya sonu bulundu`.", mustContain: ["'}' bekleniyordu, dosya sonu bulundu"] },
  { file: 'invalid/e3_gecersiz_karakter.tl', desc: '`@` geçersiz karakter', expected: "Sözcük hatası: `geçersiz karakter '@'`; parser çalışmaz.", mustContain: ["Satır 3, sütun 14: geçersiz karakter '@'"] },
  { file: 'invalid/e4_yanlis_kelime.tl', desc: '`PHASE` yerine `PHSE`', expected: "Sözdizimi hatası: `ID 'PHSE' beklenmiyordu` (PHSE anahtar kelime değil, ID taranır).", mustContain: ["ID 'PHSE' beklenmiyordu"] },
  { file: 'invalid/e5_negatif_sure.tl', desc: '`GREEN -5`', expected: 'Anlamsal hata: `süre pozitif olmalı, -5 verildi` (sözdizimi geçerli).', mustContain: ['Satır 4: süre pozitif olmalı, -5 verildi'] },
  { file: 'invalid/e6_tanimsiz_yol.tl', desc: 'WEST tanımlanmadan kullanılıyor', expected: 'Anlamsal hata: `WEST yolu tanımlanmadı`.', mustContain: ['Satır 5: WEST yolu tanımlanmadı'] },
  { file: 'invalid/e7_catisan_yesil.tl', desc: '`PHASE NORTH, EAST GREEN 20`', expected: 'Anlamsal hata: dik yollar aynı anda yeşil olamaz.', mustContain: ['Satır 5: NORTH ve EAST aynı anda yeşil olamaz (dik yollar)'] },
  { file: 'invalid/e8_gecis_cakismasi.tl', desc: 'Sarı ya da ALL RED olmadan NORTH → EAST geçişi', expected: 'Anlamsal hata (güvenli geçiş kontrolü): `NORTH hâlâ yeşilken EAST yeşile geçemez`; simülasyon hiç başlamaz.', mustContain: ['Derleme başarısız (Semantic)', 'Satır 6: NORTH hâlâ yeşilken EAST yeşile geçemez'] },
];

const tsxCli = path.resolve('node_modules/tsx/dist/cli.mjs');
const runCli = (file: string) => {
  const r = spawnSync(process.execPath, [tsxCli, 'cli/run.ts', file, '--sim'], { encoding: 'utf8' });
  return { out: (r.stdout + r.stderr).replace(/\r\n/g, '\n').trim(), code: r.status };
};

const rows: string[] = [];
const sections: string[] = [];
let allPass = true;
for (const [i, c] of CASES.entries()) {
  const file = `src/examples/${c.file}`;
  const source = readFileSync(file, 'utf8').replace(/\r\n/g, '\n').trimEnd();
  const { out, code } = runCli(file);
  const compiled = compile(source);
  const runtime = compiled.ok ? run(compiled).error : undefined;
  const pass = c.mustContain.every((m) => out.includes(m));
  allPass &&= pass;
  const name = path.basename(c.file, '.tl');
  const valid = c.file.startsWith('valid/');
  const stage = compiled.ok ? (runtime ? 'Runtime (çalışma zamanı)' : '—') : compiled.failedAt;
  const msg = compiled.ok ? (runtime ? formatError(runtime) : '—') : compiled.errors.map(formatError).join('; ');
  rows.push(`| ${i + 1} | \`${c.file}\` | ${c.desc} | ${stage} | ${pass ? '✓' : '✗'} |`);
  sections.push(
    [
      `## ${i + 1}. \`${c.file}\``,
      '',
      `**İçerik:** ${c.desc}  `,
      `**Beklenen çıktı:** ${c.expected}  `,
      valid ? `**Parse tree:** [sade (SVG)](../img/${name}-parse-tree-sade.svg) · [sade (PNG)](../img/${name}-parse-tree-sade.png) · [tam CST (SVG)](../img/${name}-parse-tree.svg)` : `**Hata mesajı:** \`${msg}\`  \n**Arayüz görüntüsü:** [hata-${name.slice(0, 2)}.png](../img/hata-${name.slice(0, 2)}.png)`,
      '',
      '```',
      source,
      '```',
      '',
      `**Gerçek çıktı** (\`npx tsx cli/run.ts ${file} --sim\`, çıkış kodu ${code}):`,
      '',
      '```',
      out,
      '```',
      '',
      `**Sonuç:** ${pass ? '✓ beklenen ile aynı' : '✗ beklenenden farklı'}`,
      '',
    ].join('\n'),
  );
}
writeFileSync(
  path.join(OUT, 'C-test-programlari.md'),
  [
    '# Ek C — Test programları: beklenen ve gerçek çıktılar',
    '',
    '6 geçerli ve 8 hatalı program. "Gerçek çıktı" komut satırı arayüzünün çıktısıdır; arayüzde aynı mesajlar ilgili aşamanın hata bandında görünür. ' +
      'Simülasyon sabit tohumla (seed) çalışır, bu yüzden çıktı her çalıştırmada aynıdır. Aynı beklentiler `tests/examples.test.ts` içinde otomatik denetlenir.',
    '',
    '| # | Dosya | İçerik | Hata aşaması | Sonuç |',
    '|---|---|---|---|---|',
    ...rows,
    '',
    ...sections,
  ].join('\n'),
);

// ── D: parantezsiz IF çakışma deneyi ────────────────────────────────────────
type Rule = readonly [string, string];
const withoutIf = TRAFFIC_RULES.filter(([lhs]) => lhs !== 'if_stmt') as Rule[];

/** Varyant 1: süslü parantezsiz IF (klasik dangling-else). */
const danglingRules: Rule[] = [...withoutIf, ['if_stmt', 'IF cond stmt'], ['if_stmt', 'IF cond stmt ELSE stmt']];
/** Varyant 2: aynı dil, matched/unmatched ayrımıyla yeniden yazılmış gramer. */
const matchedRules: Rule[] = [
  ...withoutIf.filter(([lhs]) => lhs !== 'stmt'),
  ['stmt', 'matched'],
  ['stmt', 'unmatched'],
  ['matched', 'phase_stmt'],
  ['matched', 'allred_stmt'],
  ['matched', 'repeat_stmt'],
  ['matched', 'IF cond matched ELSE matched'],
  ['unmatched', 'IF cond stmt'],
  ['unmatched', 'IF cond matched ELSE unmatched'],
];

function analyse(name: string, rules: Rule[]) {
  const g = makeGrammar(name, 'program', rules);
  const ff = computeFirstFollow(g);
  const a = buildAutomaton(g, ff);
  const t = buildTable(a);
  return { g, ff, a, t, slr: slrConflicts(g, ff, a) };
}

/** SLR(1): LR(0) çekirdekleri + reduce için FOLLOW(A). Kaç hücrede çakışma çıkar? */
function slrConflicts(g: Grammar, ff: ReturnType<typeof computeFirstFollow>, a: Automaton): number {
  const seen = new Set<string>();
  let n = 0;
  for (const s of a.states) {
    const core = [...new Set(s.items.map(coreKey))].sort().join('|');
    if (seen.has(core)) continue;
    seen.add(core);
    const cell = new Map<string, Set<string>>();
    const add = (sym: string, act: string) => {
      if (!cell.has(sym)) cell.set(sym, new Set());
      cell.get(sym)!.add(act);
    };
    for (const [X] of a.transitions[s.id]) if (!g.isNonterminal(X)) add(X, 'shift');
    for (const it of s.items) {
      if (!isComplete(g, it) || it.prod === 0) continue;
      for (const f of ff.follow.get(g.productions[it.prod].lhs)!) add(f, `r${it.prod}`);
    }
    for (const acts of cell.values()) if (acts.size > 1) n++;
  }
  return n;
}

const base = analyse('Trafik Işığı DSL', TRAFFIC_RULES as unknown as Rule[]);
const dangling = analyse('Parantezsiz IF', danglingRules);
const matched = analyse('Matched/unmatched', matchedRules);

const conflictLines = dangling.t.conflicts.map((c) => {
  const st = dangling.a.states[c.state];
  return [
    `### Çakışma: durum I${c.state}, sembol \`${c.symbol}\` (${c.type})`,
    '',
    `Hücredeki eylemler: ${c.actions.map(formatAction).join(' ve ')} → tabloda kalan (shift tercihi): **${formatAction(c.chosen)}**`,
    '',
    ...c.actions
      .filter((x) => x.kind === 'reduce')
      .map((x) => `- \`r${(x as { prod: number }).prod}\`: ${formatProduction(dangling.g.productions[(x as { prod: number }).prod])}`),
    '',
    `I${c.state} durumunun item'ları:`,
    '',
    '```',
    ...formatItemSet(dangling.g, st),
    '```',
    '',
  ].join('\n');
});

const summary = (label: string, x: ReturnType<typeof analyse>) =>
  `| ${label} | ${x.g.productions.length - 1} | ${x.a.states.length} | ${x.t.conflicts.length} | ${lalrStateCount(x.a)} | ${x.slr} |`;

// Shift tercihiyle çözülen tabloda ELSE'in en yakın IF'e bağlandığını göster.
const ambiguous = 'INTERSECTION t { ROAD NORTH; IF QUEUE NORTH > 1 IF QUEUE NORTH > 2 PHASE NORTH GREEN 5; ELSE PHASE NORTH RED 5; }';

writeFileSync(
  path.join(OUT, 'D-cakisma-deneyi.md'),
  [
    '# Ek D — Parantezsiz IF varyantında çakışma deneyi',
    '',
    'Kendi LR(1) üretecimiz üç gramerle çalıştırıldı. Yalnızca IF (ve matched/unmatched yeniden yazımında `stmt`) kuralları farklıdır; diğer kurallar projedeki gramerle aynıdır. Varyantlarda kural numaraları kaydığı için buradaki numaralar projedekiyle eşleşmez.',
    '',
    '| Gramer | Kural | LR(1) durum | LR(1) çakışma | LALR(1) durum | SLR(1) çakışma |',
    '|---|---|---|---|---|---|',
    summary('Projedeki gramer (bloklar `{ }` ile)', base),
    summary('Parantezsiz IF: `IF cond stmt [ELSE stmt]`', dangling),
    summary('Parantezsiz IF, matched/unmatched yeniden yazımı', matched),
    '',
    'Parantezsiz varyantın kuralları:',
    '',
    '```',
    ...dangling.g.productions.filter((p) => p.lhs === 'if_stmt').map((p) => `${String(p.id).padStart(2)}  ${formatProduction(p)}`),
    '```',
    '',
    'Matched/unmatched varyantının kuralları:',
    '',
    '```',
    ...matched.g.productions.filter((p) => ['stmt', 'matched', 'unmatched'].includes(p.lhs)).map((p) => `${String(p.id).padStart(2)}  ${formatProduction(p)}`),
    '```',
    '',
    ...conflictLines,
    '## Belirsiz örnek',
    '',
    '```',
    ambiguous,
    '```',
    '',
    '`ELSE` okunduğunda yığının tepesinde `IF cond stmt` vardır. Reduce seçilirse içteki IF kapanır ve ELSE dıştaki IF\'e bağlanır; ' +
      'shift seçilirse ELSE içteki (en yakın) IF\'e bağlanır. Shift tercihi C, Java ve Pascal\'daki kuralın aynısıdır.',
    '',
    'Bu dosya `npx tsx cli/rapor-ekleri.ts` ile üretilmiştir.',
    '',
  ].join('\n'),
);

console.log(`A: ${automaton.states.length} durum · C: ${CASES.length} program, ${allPass ? 'hepsi beklenen gibi' : 'FARK VAR'} · ` +
  `D: parantezsiz ${dangling.t.conflicts.length} çakışma, matched/unmatched ${matched.t.conflicts.length}, temel SLR ${base.slr}`);
if (!allPass) process.exitCode = 1;
