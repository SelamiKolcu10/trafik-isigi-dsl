<!-- İlerleme (her adım bitince işaretle) -->
- [x] 1. Kurulum
- [x] 2. Lexer
- [x] 3. Gramer + LR(1) üreteci
- [x] 4. Parser
- [x] 5. Anlamsal analiz
- [x] 6. Yürütücü + simülasyon + pipeline
- [x] 7. Örnekler + CLI
- [x] 8. Testler + doğrulama

> Durum (2026-12-15): Milestone A tamamlandı — 54 test geçiyor, tsc ve vite build temiz. Sıradaki: Milestone B (UI) → `docs/plans/0002-arayuz-editor-agac-trace.md`.
> Not: `.claude/settings.json` (node_modules/dist okuma engeli) Katman kancası nedeniyle ajan tarafından yazılamadı; kullanıcı ekleyecek.

# Plan — Trafik Işığı DSL: Kurulum + Çekirdek + CLI (Milestone A)

## Context
`ARCHITECTURE.md` (P2 Smart Traffic Light, kanonik LR(1)) tamamlanmış bir tasarım; proje dizininde başka dosya yok, git deposu da yok.
Bu oturumda mimari §10'daki 1–4. adımlar uygulanacak: kurulum, gramerin veri olarak dondurulması, tüm çekirdek
(lexer → LR(1) üreteci → parser → anlamsal analiz → yürütücü/simülasyon), CLI ve Vitest testleri.
Arayüz panelleri (§7) sonraki milestone'lara kalıyor (her biri `/clear` sonrası ayrı oturumda yapılacak).
Hedef: `npx tsx cli/run.ts src/examples/valid/v1_basit.tl --tokens --table --trace --tree --sim` uçtan uca çalışsın, `npm test` geçsin.

## Kararlar / varsayımlar
- Proje kökü: `CompilerProje/` (ARCHITECTURE.md zaten burada; `traffic-dsl/` alt klasörü açılmaz).
- **Hiçbir parser generator yok**; lexer, FIRST/FOLLOW, closure/goto, tablo ve sürücü tamamen elle yazılır.
- Terminal adı = token türü: anahtar kelimeler kendi adıyla (`PHASE`), noktalama kendi karakteriyle (`{`, `;`, `>=`), ayrıca `ID`, `NUMBER`, `$`. Böylece BNF, tablo ve token aynı isimleri kullanır.
- Tablo üreteci gramere bağımlı değil (`Grammar` parametresi alır). Bu sayede dangling-else varyantı çakışma demosunda kullanılabilir.
- CST üzerinde doğrudan çalışılır (ayrı AST yok). Liste düzleştirme gibi küçük yardımcılar `parse-tree.ts` içinde yer alır.
- İlk sürümde parser ilk sözdizimi hatasında durur (panik modu §6.3'te opsiyonel, sonraya bırakılır). Lexer ise hatadan sonra taramaya devam eder.
- Hata mesajlarında beklenen küme ACTION satırından alınır. Öncelik sezgisi şöyle: EOF ile `}` bekleniyorsa → `'}' bekleniyordu, dosya sonu bulundu`; `;` bekleniyorsa önce o yazılır. Diğer beklenenler parantez içinde listelenir.
- Çalışma zamanı kuralı (§6.6 metni esas alınır): bir yol yeşile geçerken dik yol **yeşil ya da sarı** durumdaysa hata verilir. Yani ALL RED gereklidir. Başlangıçta tüm ışıklar kırmızıdır.
- Simülasyon 1 saniyelik tick'lerle ilerler. Varış olasılığı her saniye `rate/60` olur ve mulberry32 ile seed'lenir. Yeşil yoldan 2 saniyede 1 araç geçer; sarıda geçiş olmaz. RATE yazılmamışsa varsayılan 5 araç/dk kullanılır.
- Mobil uyumluluk: `src/core/` saf TS olarak kalır, React/DOM import etmez (mimari kuralıyla aynı).
- Commit yalnızca istenirse yapılır. `git init` + `.gitignore` kurulumun parçasıdır.

## Adımlar

### 1. Kurulum
- Elle yazılacak dosyalar (interaktif `npm create` kullanılmaz): `package.json` (`type: module`, scriptler `dev`, `build`, `test`, `cli`), `tsconfig.json` (strict, bundler resolution), `vite.config.ts` (react plugin + vitest bloğu), `index.html`, `src/main.tsx`, `src/ui/App.tsx` (yer tutucu), `.gitignore`.
- Bağımlılıklar: `react react-dom zustand`; geliştirme için `typescript vite @vitejs/plugin-react vitest tsx @types/react @types/react-dom @types/node`. CodeMirror, d3 ve cytoscape UI milestone'unda eklenecek.
- `git init`, `.claude/settings.json` içinde `permissions.deny`: `Read(node_modules/**)`, `Read(dist/**)`.
- Kalıcı kayıt: bu planın kopyası `docs/plans/0001-cekirdek-ve-cli.md` dosyasına (ilerleme checkbox'larıyla), ayrıca yalın bir proje `CLAUDE.md` (~30 satır: komutlar, kurallar, belge yolları).

### 2. Lexer — `src/core/lexer/`
- `tokens.ts`: `TokenType` union + `KEYWORDS` tablosu, `Token {type, lexeme, line, col}`, `Pos`.
- `dfa.ts`: durumlar `START, IN_ID, IN_NUM, GT, LT, EQ, BANG, SLASH, COMMENT, ACCEPT, ERROR`, karakter sınıfları ve geçiş tablosu (veri olarak dışa açık; UI'da çizilecek).
- `lexer.ts`: `scan(src) → { tokens, steps: ScanStep[], errors: CompileError[] }`. Maximal munch uygulanır, ID taranınca anahtar kelime tablosuna bakılır, tek başına `=`/`!` hata sayılır, hatadan sonra tarama sürer, sonda `$` eklenir.
- Ortak hata tipi `src/core/errors.ts`: `CompileError {kind: 'Lexical'|'Syntax'|'Semantic'|'Runtime', line, col, message}`.

### 3. Gramer + LR(1) üreteci — `src/core/grammar/`, `src/core/lr1/`
- `grammar.ts`: §3.3'teki 44 kural (0–43) `Production {id, lhs, rhs}` olarak tutulur, terminal ve nonterminal kümeleri türetilir. Ayrıca `formatBNF()`.
- `variants.ts`: parantezsiz if içeren dangling-else demo grameri (rapor için).
- `first-follow.ts`: FIRST ve FOLLOW sabit nokta iterasyonuyla hesaplanır, adım kayıtları da tutulur. `firstOfSeq(β, a)`.
- `item.ts` (`{prod, dot, la}` + string anahtar), `closure-goto.ts`, `automaton.ts` (BFS ile deterministik numaralı kanonik koleksiyon + geçişler + `lalrCoreCount()`), `table.ts` (ACTION/GOTO, çakışma listesi, `toCSV()`/`toMarkdown()`).

### 4. Parser — `src/core/parser/`
- `parse-tree.ts`: §6.4'teki `ParseNode` (id, symbol, production, token, children, span), `flattenList()`, `printTree()` (CLI için ASCII, `phase_stmt · P16`).
- `lr1-parser.ts`: `parse(tokens, table) → { tree?, steps: ParseStep[], errors }`. ParseStep alanları §6.3'teki gibidir. Reduce sırasında span çocuklardan hesaplanır.
- `errors.ts`: beklenen token kümesinden yukarıdaki sezgiyle Türkçe mesaj üretir.

### 5. Anlamsal analiz — `src/core/semantic/`
- `symbol-table.ts`: `Map<Dir, {line, rate}>`.
- `analyzer.ts`: tanımsız yol, aynı yolun iki kez tanımlanması, süre ≤ 0 (PHASE ve ALL RED için), aynı fazda dik yolların yeşil olması, REPEAT değerinin 1–100 dışında kalması. Çıktı: `{symbols, checks: {name, ok, message?}[], errors}`. Mesajlar §6.5'teki örneklerle aynı biçimde.

### 6. Yürütücü + simülasyon — `src/core/runtime/`
- `simulation.ts`: `createSim(symbols, seed)`, `step(sim, seconds, lights)`, kuyruklar (varış zamanlı FIFO), geçen araç sayısı, ortalama bekleme.
- `executor.ts`: `function* execute(tree, symbols, opts)` → olaylar `phase | allred | if | repeat | runtime-error | end`, her olayda `nodeId`, `line`, `time`, `lights`, `queues` bulunur. IF koşulu o anki kuyruklarla değerlendirilir. Çalışma zamanı geçiş kontrolü burada yapılır.
- `src/core/pipeline.ts`: `compile(src)` sırasıyla scan → parse → analyze çalıştırır ve ilk hatalı aşamada durur (§4). Tablo modül düzeyinde bir kez üretilip önbelleğe alınır. CLI ve UI bu dosyayı kullanır.

### 7. Örnekler + CLI
- `src/examples/ornek.tl` (§3.1), `valid/v1..v6`, `invalid/e1..e8`: §8 tablosundaki beklentileri karşılayacak şekilde yazılır.
- `cli/run.ts`: bayraklar `--tokens --table[=csv|md] --trace --tree --sem --sim --first-follow --seed N`.

### 8. Testler — `tests/` (Vitest)
- `lexer.test.ts`: maximal munch, yorum atlama, `@` hatasından sonra taramanın sürmesi, satır/sütun bilgisi.
- `lr1.test.ts`: 44 kural, **114 durum, 0 çakışma, LALR 77 çekirdek**, örnek FIRST kümeleri, dangling-else varyantında ≥1 shift/reduce çakışması.
- `parser.test.ts`: ağaç kökü, kural numaraları, span.
- `semantic.test.ts`, `runtime.test.ts`: aynı seed ile aynı sonuç (determinizm), IF dal seçimi.
- `examples.test.ts`: tüm v*/e* dosyaları tablo güdümlü test edilir (beklenen aşama, hata türü ve mesaj parçası).

## Sonraki milestone'lar (bu planın kapsamı dışında, `/clear` sonrası)
B: Editör + Hatalar + Parse Tree + Trace paneli + Zustand adım çubuğu · C: Tablo + Otomat + Scanner DFA · D: Simülasyon + zaman çizelgesi · E: cilalama ve dışa aktarma.

## Doğrulama
1. `npm test`: tüm testler geçmeli (özellikle 114/0/77 sayıları).
2. `npx tsx cli/run.ts src/examples/valid/v1_basit.tl --tokens --trace --tree --sim` ile token listesi, trace, ağaç ve simülasyon özeti görülmeli.
3. `npx tsx cli/run.ts src/examples/invalid/e1_noktali_virgul.tl` → `Satır …: ';' bekleniyordu, '…' bulundu`; e3 → Lexical, e5/e6/e7 → Semantic, e8 → Runtime.
4. `npx tsc --noEmit` temiz olmalı. `npm run dev` açıldığında yer tutucu sayfa görünmeli.
