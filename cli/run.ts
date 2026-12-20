/**
 * Terminalden çalıştırma:
 *   npx tsx cli/run.ts <dosya.tl> [--tokens] [--table[=csv|md]] [--trace] [--tree] [--sem] [--sim]
 *                                 [--first-follow] [--grammar] [--seed N] [--all]
 * Bayrak verilmezse yalnızca derleme sonucu ve hatalar yazdırılır.
 */
import { readFileSync } from 'node:fs';
import { formatBNF } from '../src/core/grammar/grammar';
import { lalrStateCount } from '../src/core/lr1/automaton';
import { tableToCSV, tableToMarkdown } from '../src/core/lr1/table';
import { tokenCategory } from '../src/core/lexer/tokens';
import { printTree } from '../src/core/parser/parse-tree';
import { describeStep, formatStack, remainingInput } from '../src/core/parser/trace-format';
import { compile, formatError, getTable, run } from '../src/core/pipeline';
import type { ExecEvent } from '../src/core/runtime/executor';

const args = process.argv.slice(2);
const file = args.find((a) => !a.startsWith('--'));
const flag = (name: string) => args.includes('--all') || args.some((a) => a === `--${name}` || a.startsWith(`--${name}=`));
const flagValue = (name: string) => args.find((a) => a.startsWith(`--${name}=`))?.split('=')[1];
const seedIdx = args.indexOf('--seed');
const seed = seedIdx >= 0 ? Number(args[seedIdx + 1]) : undefined;

const section = (title: string) => console.log(`\n══ ${title} ${'═'.repeat(Math.max(0, 70 - title.length))}`);
const pad = (s: string | number, n: number) => String(s).padEnd(n);

const { grammar, firstFollow, automaton, table } = getTable();

if (flag('grammar')) {
  section('Gramer (BNF)');
  console.log(formatBNF(grammar));
}

if (flag('first-follow')) {
  section('FIRST / FOLLOW');
  for (const n of grammar.nonterminals) {
    const f = [...firstFollow.first.get(n)!].join(' ');
    const fo = [...firstFollow.follow.get(n)!].join(' ');
    console.log(`${pad(n, 12)} FIRST = { ${f} }\n${pad('', 12)} FOLLOW = { ${fo} }`);
  }
}

if (flag('table')) {
  const fmt = flagValue('table');
  section(`ACTION/GOTO — ${automaton.states.length} durum, ${table.conflicts.length} çakışma, LALR(1): ${lalrStateCount(automaton)} durum`);
  console.log(fmt === 'csv' ? tableToCSV(table) : fmt === 'md' ? tableToMarkdown(table) : tableToMarkdown(table));
  for (const c of table.conflicts) console.log(`ÇAKIŞMA durum ${c.state}, '${c.symbol}': ${c.type}`);
}

if (!file) {
  if (!args.some((a) => ['--grammar', '--first-follow', '--table'].some((f) => a.startsWith(f)))) {
    console.error('Kullanım: npx tsx cli/run.ts <dosya.tl> [--tokens --table --trace --tree --sem --sim --seed N | --all]');
    process.exit(1);
  }
  process.exit(0);
}

const source = readFileSync(file, 'utf8');
const c = compile(source);

if (flag('tokens')) {
  section(`Token listesi (${c.scan.tokens.length} token, ${c.scan.steps.length} DFA adımı)`);
  console.log(`${pad('#', 4)} ${pad('Tür', 14)} ${pad('Kategori', 20)} ${pad('Lexeme', 14)} Satır:Sütun`);
  c.scan.tokens.forEach((t, i) =>
    console.log(`${pad(i, 4)} ${pad(t.type, 14)} ${pad(tokenCategory(t.type), 20)} ${pad(t.lexeme || '—', 14)} ${t.line}:${t.col}`),
  );
}

if (flag('trace') && c.parse) {
  section(`Parse trace (${c.parse.steps.length} adım)`);
  const tokens = c.scan.tokens;
  console.log(`${pad('Adım', 5)} │ ${pad('Stack', 48)} │ ${pad('Kalan girdi', 28)} │ Eylem`);
  for (const s of c.parse.steps) {
    const stack = formatStack(s);
    const rest = remainingInput(s, tokens);
    const act = describeStep(s, table);
    const cut = (x: string, n: number) => (x.length > n ? '…' + x.slice(x.length - n + 1) : x);
    const cutEnd = (x: string, n: number) => (x.length > n ? x.slice(0, n - 1) + '…' : x);
    console.log(`${pad(s.index, 5)} │ ${pad(cut(stack, 48), 48)} │ ${pad(cutEnd(rest, 28), 28)} │ ${act}`);
  }
}

if (flag('tree') && c.parse?.tree) {
  section('Parse tree (CST)');
  console.log(printTree(c.parse.tree));
}

if (flag('sem') && c.semantic) {
  section('Anlamsal analiz');
  for (const r of c.semantic.symbols.values())
    console.log(`  ROAD ${pad(r.dir, 6)} RATE ${pad(r.rate, 3)} araç/dk${r.rateGiven ? '' : ' (varsayılan)'}  satır ${r.line}`);
  for (const ch of c.semantic.checks) console.log(`  ${ch.ok ? '✓' : '✗'} ${ch.name}`);
}

section(c.ok ? 'Derleme başarılı' : `Derleme başarısız (${c.failedAt})`);
for (const e of c.errors) console.log(`  [${e.kind}] ${formatError(e)}`);

if (c.ok && flag('sim')) {
  const r = run(c, { seed });
  section(`Simülasyon (seed ${seed ?? 'varsayılan'})`);
  const fmtQ = (q: Record<string, number | undefined>) =>
    Object.entries(q).map(([d, n]) => `${d[0]}:${n}`).join(' ');
  for (const e of r.events) console.log('  ' + formatEvent(e, fmtQ));
  if (r.error) {
    console.log(`\n  [Runtime] ${formatError(r.error)}`);
    process.exitCode = 2;
  }
}

if (!c.ok) process.exitCode = 1;

function formatEvent(e: ExecEvent, fmtQ: (q: Record<string, number | undefined>) => string): string {
  const t = (time: number) => `t=${String(time).padStart(4)}s`;
  switch (e.type) {
    case 'phase':
      return `${t(e.time)}  satır ${pad(e.line, 3)} PHASE ${e.roads.join(', ')} ${e.color} ${e.duration} sn   [${fmtQ(e.queues)}]`;
    case 'allred':
      return `${t(e.time)}  satır ${pad(e.line, 3)} ALL RED ${e.duration} sn   [${fmtQ(e.queues)}]`;
    case 'if':
      return `${t(e.time)}  satır ${pad(e.line, 3)} IF ${e.detail} → ${e.branch}`;
    case 'repeat':
      return `${t(e.time)}  satır ${pad(e.line, 3)} REPEAT ${e.iteration}/${e.total}`;
    case 'error':
      return `${t(e.time)}  satır ${pad(e.line, 3)} ÇALIŞMA ZAMANI HATASI`;
    case 'end': {
      const s = e.summary;
      const roads = s.roads.map((r) => `${r.dir}: geldi ${r.arrived}, geçti ${r.passed}, bekleyen ${r.waiting}, ort. bekleme ${r.avgWait.toFixed(1)} sn`);
      return `${t(e.time)}  BİTTİ — toplam geçen ${s.totalPassed} araç, ort. bekleme ${s.avgWait.toFixed(1)} sn\n    ${roads.join('\n    ')}`;
    }
  }
}
