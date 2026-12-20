<!-- İlerleme (her adım bitince işaretle) -->
- [x] 1. Hazırlık (bağımlılıklar, plan kopyası)
- [x] 2. Çekirdek: trace-format + pipeline dışa aktarımları
- [x] 3. Saf UI mantığı (replay, tree-layout)
- [x] 4. Store + örnekler
- [x] 5. Bileşenler (StepBar, Editör, Hatalar, Trace, Tree, App)
- [x] 6. Testler
- [x] 7. Doğrulama + kapanış

> Durum (2026-12-15): Milestone B tamamlandı — 75 test geçiyor, build temiz, CLI çıktısı değişmedi; arayüz headless Chrome ile sürülüp ekran görüntüleriyle doğrulandı. Sıradaki: Milestone C → `docs/plans/0003-gramer-scanner-otomat-tablo.md` (tamamlandı).
> Plandan sapmalar: (1) `d3-hierarchy` kullanılmadı; kendi yerleşim kuralımız (yapraklar altta, ebeveyn çocukların ortasında) reduce sırasında düğümleri kıpırdatmıyor. (2) Kaynak değişince imleç -1 yerine son adıma gider (yazarken ağaç boşalmasın); sondayken ▶ baştan oynatır. (3) Açık temaya ek olarak koyu tema da var (CSS değişkenleri). (4) Ağaç açılışta okunabilir ölçekte (0.9) açılır, tam görünüm "Sığdır" butonunda.

# Plan — Milestone B: Editör + Hatalar + Parse Tree + Parse Trace + Adım Çubuğu

## Context
Milestone A tamam (`docs/plans/0001-cekirdek-ve-cli.md`): çekirdek + CLI + 54 test. Arayüz şu an yer tutucu (`src/ui/App.tsx`).
Mimari §10.5'e göre ilk arayüz turu: **Editör, Hatalar, Parse Tree, Parse Trace** ve hepsini aynı adım sayacına bağlayan **Zustand adım çubuğu** (§7).
Hedef: örnek bir `.tl` seçilir, ▶ ile parse adım adım oynatılır; trace satırı, ağacın aşağıdan yukarı büyümesi ve editördeki vurgu birlikte ilerler. Hatalı dosyada hatalar listelenir, tıklayınca editörde ilgili yere gidilir.
Kapsam dışı (sonraki milestone'lar): Gramer, Scanner DFA, Otomat, ACTION/GOTO tablosu (C), Simülasyon/zaman çizelgesi (D), SVG/PNG dışa aktarma, sadeleştirilmiş ağaç görünümü, sürüklenebilir bölücüler (E).

## Kararlar
- **Mobil uyum:** Adım mantığı ve ağaç yerleşimi DOM'suz saf TS (`src/ui/logic/`), store `zustand/vanilla` ile React'siz kurulur (Node'da test edilir, RN'de yeniden kullanılır). Dosya aç/kaydet gibi web API'leri `src/ui/platform/files.ts` arkasında.
- **İmleç anlamı:** `cursor ∈ [-1, N-1]`; `-1` = başlangıç, `k` = k. adım uygulandı. Ağaç k. adımdan sonraki yığını gösterir, trace k. satırı vurgular.
- **Aşamalar:** `parse` (tam) ve `scan` (yalnızca editörde o anki karakter/lexeme vurgusu; Scanner paneli C'de). `Çalıştırma` seçeneği D'ye kadar pasif görünür.
- **Ağaç büyümesi:** Her adım için yığındaki düğüm id'leri (orman) derleme anında bir kez önceden hesaplanır. Orman, gizli sanal kök altında d3-hierarchy `tree()` ile yerleşir. Düğümler id ile anahtarlanır, CSS `transform` geçişiyle kayar; reduce'ta yeni ebeveyn "belirme" animasyonu alır, çocukları vurgulanır.
- **Sözdizimi renklendirme kendi lexer'ımızla** (`scan()` + `tokenCategory()` → CodeMirror dekorasyonu). Hatalar `@codemirror/lint` ile altı çizili.
- **Runtime hatası Hatalar panelinde:** derleme başarılıysa `run(c)` bir kez çalıştırılır, `error` varsa listeye `Runtime` olarak eklenir (e8 gösterimi).
- **Trace biçimlendirme tek yerde:** CLI'daki stack/kalan girdi biçimlendirmesi `src/core/parser/trace-format.ts`'ye taşınır; CLI ve UI ortak kullanır.
- **Tema:** tek açık tema (sınıf projektöründe okunaklı), CSS değişkenleriyle düz CSS. UI kodu yazmadan önce `frontend-design` skill'i okunur.
- **Yerleşim:** üstte başlık + adım çubuğu; sol sütun Editör (üst) / Hatalar (alt); sağ sütun Parse Tree (üst, büyük) / Parse Trace (alt). <900px'te dikey yığılır.

## Adımlar

### 1. Hazırlık
- Bağımlılıklar: `codemirror @codemirror/state @codemirror/view @codemirror/lint d3-hierarchy d3-zoom d3-selection`, dev: `@types/d3-hierarchy @types/d3-zoom @types/d3-selection`.
- Bu planın kopyası `docs/plans/0002-arayuz-editor-agac-trace.md` (ilerleme kutucuklarıyla); 0001'deki "Sıradaki" notu 0002'yi gösterecek şekilde güncellenir.

### 2. Çekirdek tarafı (küçük)
- `src/core/parser/trace-format.ts`: `formatStack(step)`, `remainingInput(step, tokens)`, `describeStep(step, table)` (`HATA: beklenen …` dahil). `cli/run.ts` bunları kullanacak şekilde sadeleşir (çıktı aynı kalır).
- `src/core/pipeline.ts`: UI'ın ihtiyaç duyduğu tip ve yardımcıları yeniden dışa aktarır (`ParseNode`, `ParseStep`, `Token`, `CompileError`, `formatProduction`, `tokenCategory`, `findNode`, trace-format). UI çekirdeğe yalnızca buradan erişir.

### 3. Saf UI mantığı — `src/ui/logic/`
- `replay.ts`: `buildParseReplay(parse) → { forests: number[][] }` (adım başına yığın düğüm id'leri; shift → push, reduce → `childNodeIds` kadar pop + push). `stepView(compiled, stage, cursor) → { range?: {from,to}, activeNodeId?, childNodeIds?, traceRow? }` (offset aralığı: parse'ta yeni düğümün `span`'i, scan'de `emitted` lexeme'i veya o anki karakter).
- `tree-layout.ts`: `layoutForest(rootIds, nodes) → { nodes: {id,x,y,label,sub,leaf}[], links, width, height }` — iç düğüm etiketi `phase_stmt`, alt etiket `P16`; yaprakta tür + lexeme.

### 4. Store — `src/ui/store.ts`
- `createStore` (vanilla) + `useApp(selector)` kancası. Durum: `source, fileName, compiled, runtimeError?, replay, stage, cursor, playing, speed, selectedNodeId?, jump?` (editöre git isteği).
- Eylemler: `setSource` (yeniden derler, imleci sıfırlar), `loadExample`, `setStage`, `first/prev/next/last`, `seek(k)`, `togglePlay`, `setSpeed`, `selectNode`, `jumpTo(line,col)`. İmleç sınırlara kenetlenir; son adımda oynatma durur.
- `src/ui/examples.ts`: `import.meta.glob('../examples/**/*.tl', { query: '?raw', import: 'default', eager: true })` → `{ group: 'Geçerli'|'Hatalı'|'Örnek', name, source }[]`. Varsayılan açılış: `valid/v1_basit.tl`.

### 5. Bileşenler — `src/ui/`
- `components/StepBar.tsx`: `⏮ ◀ ▶/⏸ ▶ ⏭`, `adım k / N`, hız kaydırıcısı, aşama seçici. Oynatma `setInterval` ile (kancada). Klavye: ←/→ adım, boşluk oynat.
- `panels/EditorPanel.tsx` + `panels/editor/extensions.ts`: CodeMirror; lexer tabanlı renklendirme (ViewPlugin), aktif aralık (StateField + `Decoration.mark`, görünür alana kaydırma), lint teşhisleri, değişiklikte 250 ms gecikmeli `setSource`. Araç çubuğu: örnek seçici, Aç, Kaydet.
- `panels/ErrorsPanel.tsx`: tür rozeti / satır / sütun / `formatError` mesajı; tıklayınca `jumpTo`. Hata yoksa "Derleme başarılı ✓" ve aşama özeti (token, adım, düğüm sayısı).
- `panels/TracePanel.tsx`: `Adım │ Stack │ Kalan Girdi │ Eylem`; aktif satır vurgulu ve görünür alana kayar; satıra tıklayınca `seek`. Hata adımı kırmızı.
- `panels/TreePanel.tsx`: SVG + d3-zoom (kaydır/yakınlaştır, "Sığdır" butonu). Parse aşamasında imleçteki orman, diğer aşamalarda son ağaç. Düğüme tıklayınca bilgi kutusu: sembol, kural `P16: phase_stmt → …`, `Satır a:b – c:d`; editörde aralık vurgulanır.
- `App.tsx` (yer tutucu yerine yerleşim), `styles.css`, `main.tsx` CSS import.

### 6. Testler — `tests/`
- `ui-logic.test.ts`: v1 için `forests[-1]` boş, ilk shift tek yaprak, her reduce yığını `|β|-1` kısaltır, accept'te orman = `[tree.id]`; e1'de kısmi orman hata vermeden üretilir; `layoutForest` düğüm sayısı = görünür düğüm, ebeveyn `y` < çocuk `y`; `stepView` scan/parse aralıkları; trace-format örnek satırı.
- `store.test.ts`: imleç kenetleme, `setSource` sonrası sıfırlama, aşama değişimi, e8'de `runtimeError` dolu, e1'de `compiled.failedAt === 'Syntax'`.

### 7. Doğrulama + kapanış
- `npm test` (eski 54 + yeni testler), `npm run build` (tsc + vite build) temiz.
- CLI regresyonu: `npx tsx cli/run.ts src/examples/valid/v1_basit.tl --trace` çıktısı refaktör öncesiyle aynı.
- `npm run dev` → tarayıcıda: v1'de ▶ ile ağaç büyüyor, trace satırı ve editör vurgusu senkron; e1 seçilince Syntax hatası altı çizili ve tıklanınca satıra gidiliyor; e3 Lexical, e7 Semantic, e8 Runtime listede. Mümkünse `run` skill'i ile ekran görüntüsü alınır.
- Plan dosyasında kutucuklar işaretlenir; proje `CLAUDE.md`'ye tek satır kural (UI mantığı `src/ui/logic/` saf TS) görev sonunda eklenir.

## Dokunulacak dosyalar
Yeni: `src/core/parser/trace-format.ts`, `src/ui/{store.ts,examples.ts,styles.css}`, `src/ui/logic/{replay.ts,tree-layout.ts}`, `src/ui/platform/files.ts`, `src/ui/components/StepBar.tsx`, `src/ui/panels/{EditorPanel,ErrorsPanel,TracePanel,TreePanel}.tsx`, `src/ui/panels/editor/extensions.ts`, `tests/{ui-logic,store}.test.ts`, `docs/plans/0002-arayuz-editor-agac-trace.md`.
Değişen: `package.json`, `src/core/pipeline.ts`, `cli/run.ts`, `src/ui/App.tsx`, `src/main.tsx`, `docs/plans/0001-…` (durum notu), `CLAUDE.md` (1 satır).
Dokunulmayan: gramer, lexer, LR(1) üreteci, parser sürücüsü, anlamsal analiz, yürütücü.
