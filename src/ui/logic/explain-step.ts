/**
 * "Bu adımda ne oldu, neden?" (saf TS). Adım çubuğundaki imlecin gösterdiği adımı sade Türkçeyle anlatır:
 * DFA geçişi, shift/reduce/accept/hata (ilgili LR(1) öğesiyle birlikte) ya da simülasyon olayı.
 * Metinlerde `ters tırnak` arası kod olarak gösterilir.
 */
import {
  DISCHARGE_INTERVAL, classOf, formatItem, formatProduction, getTable, type CharClass, type Compiled, type Grammar,
  type Item,
} from '../../core/pipeline';
import type { Stage } from './replay';
import { runReplayOf, type TimedEvent } from './run-replay';

export type ExplainTone = 'info' | 'shift' | 'reduce' | 'accept' | 'error';

export interface StepExplanation {
  title: string;
  tone: ExplainTone;
  /** Kısa bilgi satırları: [etiket, değer]. */
  facts: [string, string][];
  /** Açıklama cümleleri. */
  lines: string[];
  /** Gerekçeyi gösteren LR(1) öğeleri. */
  items?: string[];
  /** Öğeler kaç satırdan sonra gösterilsin (yoksa en sonda). */
  itemsAt?: number;
}

export const showChar = (c: string) =>
  c === '' ? 'EOF' : c === '\n' ? '\\n' : c === ' ' ? 'boşluk' : c === '\t' ? '\\t' : c;

const CLASS_TR: Record<CharClass, string> = {
  LETTER: 'harf',
  DIGIT: 'rakam',
  '>': "'>' işareti",
  '<': "'<' işareti",
  '=': "'=' işareti",
  '!': "'!' işareti",
  '/': "'/' işareti",
  NEWLINE: 'satır sonu',
  SPACE: 'boşluk',
  SINGLE: 'tek karakterlik işaret',
  OTHER: 'tanınmayan karakter',
  EOF: 'dosya sonu',
};

export function explainStep(c: Compiled, stage: Stage, cursor: number): StepExplanation | undefined {
  if (cursor < 0) return start(stage);
  if (stage === 'scan') return explainScan(c, cursor);
  if (stage === 'parse') return explainParse(c, cursor);
  return explainRun(c, cursor);
}

function start(stage: Stage): StepExplanation {
  const lines = {
    scan: ['Henüz karakter okunmadı. DFA `START` durumunda, ilk karakteri bekliyor.'],
    parse: ['Yığında yalnızca 0. durum var, girdinin başındayız. Parser ilk token\'a bakıp tablodan eylem seçecek.'],
    run: ['Simülasyon t = 0 anında. Bütün ışıklar kırmızı, kuyruklar boş.'],
  }[stage];
  return { title: 'Başlangıç', tone: 'info', facts: [], lines: [...lines, '▶ ya da → ile ilk adımı uygula.'] };
}

// ───────────── Scanner ─────────────

function explainScan(c: Compiled, k: number): StepExplanation | undefined {
  const s = c.scan.steps[k];
  if (!s) return undefined;
  const ch = showChar(s.char);
  const cls = CLASS_TR[classOf(s.char === '' ? undefined : s.char)];
  const facts: [string, string][] = [
    ['Okunan', `'${ch}' (${cls})`],
    ['Geçiş', `${s.fromState} → ${s.toState}`],
  ];
  const tok = s.emitted;
  if (tok) facts.push(['Token', tok.lexeme && tok.lexeme !== tok.type ? `${tok.type} '${tok.lexeme}'` : tok.type]);
  const at = (title: string, tone: ExplainTone, lines: string[]): StepExplanation => ({ title, tone, facts, lines });

  if (s.error)
    return at('Sözcük hatası', 'error', [
      `\`${s.fromState}\` durumundan '${ch}' ile gidilecek bir geçiş yok ve bu durum kabul eden bir durum değil.`,
      `Hata: ${s.error}.`,
      'Tarama durmaz: hatalı kısım atlanır, `START`\'tan devam edilir. Böylece birden fazla sözcük hatası aynı anda raporlanır.',
    ]);

  if (!s.consumed && tok) {
    const lines = [
      `'${ch}' okunan parçaya eklenemez: \`${s.fromState}\` durumundan bu karakterle geçiş yok.`,
      `\`${s.fromState}\` kabul eden bir durum, bu yüzden şimdiye kadar okunan '${tok.lexeme}' token olur: \`${tok.type}\`.`,
    ];
    if (s.fromState === 'IN_ID')
      lines.push(
        tok.type === 'ID'
          ? `'${tok.lexeme}' ayrılmış kelime tablosunda yok → kullanıcının verdiği bir ad (\`ID\`).`
          : `'${tok.lexeme}' ayrılmış kelime tablosunda var → türü \`${tok.type}\` (anahtar kelime, yön ya da renk).`,
      );
    lines.push(
      `'${ch}' tüketilmedi (geri bırakıldı): sonraki adımda \`START\`'tan yeniden okunacak. Geçiş kalmayana kadar okumaya "en uzun eşleşme" (maximal munch) denir.`,
    );
    return at('Token üretildi', 'accept', lines);
  }

  if (!s.consumed && s.fromState === 'COMMENT')
    return at('Yorum bitti', 'info', [
      'Satır sonu geldi: yorum durumundan çıkılır, `//` ile başlayan kısım tamamen atlanır (token üretilmez).',
      'Satır sonu karakteri `START`\'tan yeniden okunacak.',
    ]);

  if (tok) {
    const lines =
      s.fromState === 'START'
        ? [`'${ch}' tek karakterlik bir işaret: başka karaktere bakmaya gerek yok, hemen kabul edilir → \`${tok.type}\`.`]
        : [`'${tok.lexeme}' iki karakterlik operatörü tamamlandı → \`${tok.type}\`. Karakter tüketildi, bir sonraki karakter yeni token'ın başı.`];
    return at('Token tamamlandı', 'accept', lines);
  }

  const key = `${s.fromState}>${s.toState}`;
  switch (key) {
    case 'START>START':
      return at('Boşluk atlandı', 'info', [`${cls[0].toUpperCase()}${cls.slice(1)} token değildir: DFA \`START\`'ta kalır, hiçbir şey üretilmez.`]);
    case 'START>IN_ID':
      return at('Kelime başladı', 'shift', [
        'Harf geldi: `IN_ID` (kelime içinde) durumuna geçildi.',
        'Anahtar kelime mi (`PHASE`, `ROAD`…) yoksa ad mı (`ID`), kelime bitince ayrılmış kelime tablosuna bakılarak karar verilecek. Bu sayede her anahtar kelime için ayrı DFA durumu gerekmiyor.',
      ]);
    case 'IN_ID>IN_ID':
      return at('Kelime sürüyor', 'shift', [`'${ch}' (${cls}) kelimeye eklendi. Geçiş olduğu sürece okumaya devam: en uzun eşleşme.`]);
    case 'START>IN_NUM':
      return at('Sayı başladı', 'shift', ['Rakam geldi: `IN_NUM` (sayı içinde) durumuna geçildi. Rakam geldikçe sayı uzayacak.']);
    case 'IN_NUM>IN_NUM':
      return at('Sayı sürüyor', 'shift', [`'${ch}' sayıya eklendi. Geçiş olduğu sürece okumaya devam: en uzun eşleşme.`]);
    case 'START>GT':
    case 'START>LT':
      return at('Bir karakter daha bakılıyor', 'shift', [
        `'${ch}' okundu ama hemen karar verilmez: ardından '=' gelirse '${ch}=' olur.`,
        `Bu yüzden \`${s.toState}\` durumunda bekleniyor. '=' gelmezse '${ch}' tek başına token olur ve gelen karakter geri bırakılır.`,
      ]);
    case 'START>EQ':
    case 'START>BANG':
      return at('Eşittir bekleniyor', 'shift', [
        `'${ch}' tek başına geçerli değil; ardından mutlaka '=' gelmeli (\`${ch}=\`). \`${s.toState}\` kabul eden bir durum değil.`,
      ]);
    case 'START>SLASH':
      return at('Yorum olabilir', 'shift', ["'/' okundu: ardından ikinci '/' gelirse yorum başlar. Tek '/' dilde geçersiz."]);
    case 'SLASH>COMMENT':
      return at('Yorum başladı', 'info', ["'//' → yorum: satır sonuna kadar okunan her şey atlanacak, token üretilmeyecek."]);
    case 'COMMENT>COMMENT':
      return at('Yorum içinde', 'info', ['Yorum içindeyiz: karakter okunup atlanıyor.']);
    default:
      return at(`${s.fromState} → ${s.toState}`, 'info', [`'${ch}' (${cls}) okundu.`]);
  }
}

// ───────────── Parser ─────────────

/** Öğenin ileri bakışsız yazımı: `[phase_stmt → PHASE · road_list color duration ;]`. */
function coreText(g: Grammar, it: Item): string {
  const p = g.productions[it.prod];
  return `[${p.lhs} → ${[...p.rhs.slice(0, it.dot), '·', ...p.rhs.slice(it.dot)].join(' ')}]`;
}

function uniqueCores(g: Grammar, items: readonly Item[]): string[] {
  return [...new Set(items.map((it) => coreText(g, it)))];
}

function explainParse(c: Compiled, k: number): StepExplanation | undefined {
  const s = c.parse?.steps[k];
  if (!s) return undefined;
  const { grammar: g, automaton, table } = getTable();
  const [state, la] = s.tableCell;
  const items = automaton.states[state].items;
  const laText = s.lookahead.lexeme && s.lookahead.lexeme !== la ? `${la} '${s.lookahead.lexeme}'` : la;
  const facts: [string, string][] = [
    ['Tepedeki durum', String(state)],
    ['Sıradaki token', laText],
    ['Tablo hücresi', `ACTION[${state}, ${la}]`],
  ];
  const a = s.action;

  if (a.kind === 'shift') {
    facts[2][1] += ` = s${a.to}`;
    return {
      title: 'Kaydırma (shift)',
      tone: 'shift',
      facts,
      lines: [
        `Tablo \`s${a.to}\` diyor: token yığına itilir ve ${a.to}. duruma geçilir. Girdide bir sonraki token'a geçilir.`,
        `Neden kaydırma? ${state}. durumdaki şu öğede nokta \`${la}\` sembolünün hemen önünde, yani parser tam bu token'ı bekliyor:`,
      ],
      items: uniqueCores(g, items.filter((it) => g.productions[it.prod].rhs[it.dot] === la)),
    };
  }

  if (a.kind === 'reduce') {
    const p = g.productions[a.prod];
    const n = p.rhs.length;
    const [top, lhs] = s.gotoCell!;
    const target = table.goto[top].get(lhs);
    facts[2][1] += ` = r${a.prod}`;
    facts.push(['GOTO hücresi', `GOTO[${top}, ${lhs}] = ${target}`]);
    return {
      title: 'İndirgeme (reduce)',
      tone: 'reduce',
      facts,
      lines: [
        n
          ? `Yığının tepesindeki \`${p.rhs.join(' ')}\`, ${a.prod} numaralı kuralın sağ tarafıyla aynı: \`${formatProduction(p)}\`.`
          : `${a.prod} numaralı kural boş (ε): \`${formatProduction(p)}\`.`,
        `Neden indirgeme? ${state}. durumda bu kural tamamlanmış (nokta sonda) ve öğenin ileri bakış sembolü sıradaki token \`${la}\` ile aynı:`,
        n
          ? `Yığından ${n} sembol (ve ${n} durum) çıkarılır, yerine \`${lhs}\` konur. Tepede ${top}. durum kalır.`
          : `Yığından bir şey çıkmaz, tepeye \`${lhs}\` eklenir.`,
        `Sonra GOTO tablosuna bakılır: \`GOTO[${top}, ${lhs}] = ${target}\` → yeni durum ${target}.`,
        `Ağaçta ${n} düğüm yeni \`${lhs}\` düğümünün ${n === 1 ? 'çocuğu' : 'çocukları'} oldu (ağaç aşağıdan yukarı büyüyor). Token tüketilmedi; sıradaki token hâlâ \`${la}\`.`,
      ],
      items: items.filter((it) => it.prod === a.prod && it.dot === n && it.la === la).map((it) => formatItem(g, it)),
      itemsAt: 2,
    };
  }

  if (a.kind === 'accept') {
    facts[2][1] += ' = acc';
    return {
      title: 'Kabul (accept)',
      tone: 'accept',
      facts,
      lines: [
        'Girdi bitti (`$`) ve yığında yalnızca `program` var.',
        `Tablo \`acc\` diyor: artırılmış başlangıç öğesi tamamlandı. Program gramere uygun, ağacın kökü \`program\`.`,
      ],
      items: [`[S' → program ·, $]`],
    };
  }

  return {
    title: 'Sözdizimi hatası',
    tone: 'error',
    facts,
    lines: [
      `\`ACTION[${state}, ${la}]\` boş: ${state}. durumdaki hiçbir öğe \`${la}\` token'ını beklemiyor.`,
      `Bu durumda beklenen token'lar, tablonun bu satırındaki dolu sütunlardır: ${a.expected.map((t) => `\`${t}\``).join(' ')}.`,
      'Ayrıştırma burada durur; hata satır ve sütunuyla raporlanır. Parser şu kuralların ortasındaydı:',
    ],
    items: uniqueCores(g, items.filter((it) => it.dot > 0)).slice(0, 4),
  };
}

// ───────────── Çalıştırma ─────────────

const COLOR_TR = { GREEN: 'yeşil', YELLOW: 'sarı', RED: 'kırmızı' } as const;

function explainRun(c: Compiled, t: number): StepExplanation | undefined {
  const r = runReplayOf(c);
  const sample = r.samples[Math.min(t, r.samples.length - 1)];
  if (!sample) return undefined;
  const facts: [string, string][] = [['Zaman', `t = ${t} sn`]];
  const queues = r.roads.map((d) => `${d} ${sample.queues[d] ?? 0}`).join(' · ');
  if (queues) facts.push(['Kuyruklar', queues]);

  const idx = r.eventIndexAt[Math.min(t, r.eventIndexAt.length - 1)] ?? -1;
  const e = idx >= 0 ? r.events[idx] : undefined;
  if (!e) return { title: 'Başlangıç', tone: 'info', facts, lines: ['Henüz deyim yürütülmedi.'] };

  // Aynı anda (süresiz) gerçekleşen IF/REPEAT olayları: bu faza neden gelindiğini anlatır.
  const before: TimedEvent[] = [];
  for (let j = idx - 1; j >= 0 && r.events[j].time === e.time; j--) before.unshift(r.events[j]);
  const why = before.flatMap(eventReason);

  const elapsed = (d: number) => `${Math.min(t - e.time, d)}/${d} sn`;
  switch (e.type) {
    case 'phase': {
      const roads = e.roads.join(', ');
      facts.push(['Deyim', `PHASE ${roads} ${e.color} ${e.duration}  (${elapsed(e.duration)})`]);
      const lines = [`Satır ${e.line}: ${roads} ${COLOR_TR[e.color]}, adı geçmeyen yollar kırmızı.`];
      if (e.color === 'GREEN')
        lines.push(
          `Yeşil yoldan her ${DISCHARGE_INTERVAL} sn'de 1 araç geçer; her saniye her yola RATE/60 olasılıkla yeni araç gelir.`,
          'Dik yolların bu noktada kırmızı olduğu anlamsal analizde her dal için önceden doğrulandı.',
        );
      else if (e.color === 'YELLOW')
        lines.push('Sarı uyarı ışığıdır: araç geçirmez (yalnızca yeşil geçirir), kavşağın boşalmasına zaman tanır.');
      return { title: `${roads} ${COLOR_TR[e.color]}`, tone: e.color === 'GREEN' ? 'accept' : 'reduce', facts, lines: [...why, ...lines] };
    }
    case 'allred':
      facts.push(['Deyim', `ALL RED ${e.duration}  (${elapsed(e.duration)})`]);
      return {
        title: 'Tüm yollar kırmızı',
        tone: 'error',
        facts,
        lines: [
          ...why,
          `Satır ${e.line}: bütün yollar kırmızı, kavşak boşalıyor (güvenlik arası).`,
          'Dik yola yeşil vermeden önce gerekli: dik yol hâlâ yeşil ya da sarıyken diğerine yeşil verilen program anlamsal analizde reddedilir.',
        ],
      };
    case 'error':
      return { title: 'Çalışma zamanı hatası', tone: 'error', facts, lines: [...why, `Satır ${e.line}: ${e.error.message}.`, 'Simülasyon burada durdu.'] };
    default:
      return { title: 'Karar', tone: 'info', facts, lines: [...why, ...eventReason(e)] };
  }
}

function eventReason(e: TimedEvent): string[] {
  if (e.type === 'repeat') return [`Satır ${e.line}: REPEAT döngüsünün ${e.iteration}/${e.total}. turu başladı.`];
  if (e.type !== 'if') return [];
  const branch = {
    then: 'IF bloğu çalışıyor',
    else: 'ELSE bloğu çalışıyor',
    'else-if': 'ELSE IF deneniyor',
    skip: 'ELSE olmadığı için blok atlandı',
  }[e.branch];
  return [
    `Satır ${e.line}: IF koşulu o anki kuyruklarla hesaplandı: \`${e.detail}\`. Sonuç: ${branch}.`,
    'Kuyruk uzunlukları derlerken bilinmez, simülasyon ilerledikçe değişir. Bu yüzden koşul çalışma anında değerlendirilir.',
  ];
}
