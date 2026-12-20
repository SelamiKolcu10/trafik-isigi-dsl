<!-- İlerleme (her adım bitince işaretle) -->
- [x] 1. Çekirdek dışa aktarımları + stepView genişletmesi
- [x] 2. Saf UI mantığı (dfa-layout, automaton-layout, scan-replay, yuva/preset)
- [x] 3. Yerleşim: sekmeli yuvalar + store
- [x] 4. Paneller (Gramer, Scanner, Otomat, ACTION/GOTO)
- [x] 5. Testler
- [x] 6. Doğrulama + kapanış

> Durum (2026-12-15): Milestone C tamamlandı — 90 test geçiyor, build temiz, çekirdek davranışı ve CLI değişmedi; arayüz headless Chrome ile sürülüp (v1 scan/parse, e1 hata adımı, 420px dar ekran) konsol hatasız doğrulandı. Sıradaki: Milestone D → `docs/plans/0004-anlamsal-simulasyon-zaman.md` (tamamlandı).
> Plandan sapmalar: (1) `platform/files.ts`'e yeni fonksiyon gerekmedi, mevcut `saveTextFile` kullanıldı. (2) Ortak `components/useZoom.ts` kancası eklendi (Otomat kullanıyor; TreePanel'e dokunulmadı). (3) Yuva bağlamı döngüsel import olmasın diye `SlotTabs.tsx` (bağlam + sekmeler) ve `Slot.tsx` (panel kaydı) olarak ikiye ayrıldı; `PanelHeader` yuvadaysa başlık yerine sekme şeridi çizer. (4) DFA'da GT/LT → ACCEPT hem tablo (`=`) hem örtük (`↩`) geçiş olduğundan tek kenarda birleştirildi; örtük kenarlar kesikli + `↩` etiketli, lejantlı. (5) Otomat açılışta okunabilir ölçekte aktif duruma odaklanır, bütün graf "Sığdır" ile. (6) Gramer'de kurala tıklamak, o kuralla yapılan sonraki reduce adımına gider; "Semboller" sekmesinde programda kullanılan kurallar ×sayı ile listelenir. (7) Tabloda yalnızca ACTION hücresine kaydırılır, GOTO hücresi vurgulanır.

# Plan — Milestone C: Gramer + Scanner DFA + LR(1) Otomatı + ACTION/GOTO Tablosu

## Context
Milestone B tamam (`0002-…`): Editör, Hatalar, Parse Tree, Parse Trace, adım çubuğu; 75 test.
ARCHITECTURE §7 panelleri 2–5 ve §10.5'in ikinci turu. Hedef (sunum akışı §7): Scanner adım adım çalıştırılır (DFA'da aktif durum yanar, token tablosu büyür) → Parse trace ile ACTION/GOTO tablosu ve ağaç birlikte ilerler (kullanılan hücre ve otomattaki aktif durum yanar, reduce'ta gramerdeki kural yanar).
Kapsam dışı: Simülasyon/zaman çizelgesi/Anlamsal paneli (D), SVG/PNG dışa aktarma ve sürüklenebilir bölücüler (E).

## Kararlar
- **Çekirdeğe dokunulmaz (davranış):** Gerekli veri zaten var — `ScanStep.fromState/toState`, `ParseStep.stateStack/tableCell/gotoCell`, `Automaton.states/transitions`, `FirstFollow`, `ParseTable.conflicts`. Yalnızca `pipeline.ts`'ye yeniden dışa aktarımlar eklenir (`getTable`, `formatItem`, `isKernelItem`, `lalrStateCount`, `formatAction`, `tableToCSV/Markdown`, `DFA_STATES/DELTA/FINAL_STATES/SKIP_STATES/CHAR_CLASSES`, `EPSILON`).
- **stepView genişler:** parse → `activeState` (eylemdeki durum), `tableCell`, `gotoCell`, `reduceProd`; scan → `dfaFrom/dfaTo`, `tokenCount` (imlece kadar üretilen token sayısı).
- **Scanner DFA diyagramı:** 11 durum için elle verilmiş sabit koordinatlar (`src/ui/logic/dfa-layout.ts`, saf TS). Aynı kaynak→hedef geçişleri tek kenarda birleşir, etiket karakter sınıflarıdır (`LETTER, DIGIT`). Kabul durumları çift halka, COMMENT kesikli. Aktif durum ve son kenar yanar; ACCEPT'e geçişte üretilen token rozetle gösterilir.
- **Otomat grafı (114 durum):** Kendi katmanlı yerleşimimiz (`automaton-layout.ts`): BFS derinliği = sütun, sütun içi sıra 2 tur barycenter ile. Kenarlar soluk, aktif durumun giden kenarları belirgin. d3-zoom ile kaydır/yakınlaştır (TreePanel'deki gibi). Tıklanan/aktif durumun item'ları yan listede: kernel item'lar üstte koyu, closure item'ları altta; aynı çekirdekli item'lar lookahead'leri birleştirilerek `[A → α·β, a/b/c]` biçiminde. Başlık metası: `114 durum · LALR 77 · 0 çakışma`.
- **ACTION/GOTO tablosu:** Düz HTML tablo (~114 × ~50 hücre, sanallaştırma gerekmez), sabit başlık + sabit ilk sütun, ACTION ve GOTO grupları ayrı başlıklı. Aktif hücre ve reduce'tan sonraki GOTO hücresi vurgulanır, satır/sütun hafif gölgelenir, görünür alana kaydırılır. Çakışmalı hücre kırmızı + tooltip (bizim gramerde 0, ama göstergesi var). CSV/Markdown dışa aktarma `platform/files.ts`'e eklenen `downloadText()` ile.
- **Gramer paneli:** Numaralı BNF (`P16  phase_stmt → PHASE id_list …`), terminal/nonterminal listesi, FIRST/FOLLOW/nullable tablosu. Parse aşamasında reduce adımında kullanılan kural yanar ve görünür alana kayar; kurala tıklayınca o kuralla oluşmuş ilk düğüm ağaçta seçilir.
- **Yerleşim — sekmeli yuvalar:** Yeni 4 panel için üç yuva sekmeli olur; hangi panelin hangi yuvada görüneceği store'da (`slots`) tutulur, aşama değişince ön ayar uygulanır, kullanıcı sekmeyle değiştirebilir:
  - sol-alt: **Hatalar** | Gramer
  - sağ-üst: **Parse Tree** | Otomat | Scanner DFA
  - sağ-alt: **Parse Trace** | ACTION/GOTO | Token'lar
  - Ön ayar `scan` → sağ-üst Scanner DFA, sağ-alt Token'lar; `parse` → Parse Tree + ACTION/GOTO (trace sol-alta değil, tablo hücresi trace satırını zaten gösteriyor; isteyen sekmeyi değiştirir).
- **Mobil uyum:** Yerleşimler ve yuva/ön ayar mantığı saf TS (`src/ui/logic/`), indirme web API'si `platform/files.ts` arkasında.

## Adımlar
### 1. Çekirdek tarafı
- `src/core/pipeline.ts`: yukarıdaki yeniden dışa aktarımlar.
- `src/ui/logic/replay.ts`: `StepView`'a yeni alanlar; `scanTokensAt(compiled, cursor)`.

### 2. Saf UI mantığı — `src/ui/logic/`
- `dfa-layout.ts`: `DFA_LAYOUT` (durum → x,y), `dfaEdges()` → `{from,to,labels[],self}[]` (DELTA'dan türetilir, birleşik).
- `automaton-layout.ts`: `layoutAutomaton(automaton) → { nodes:{id,x,y,depth}[], edges:{from,to,symbol}[], width, height }`; `groupItems(state, g)` → kernel/closure, lookahead birleşik satırlar.
- `slots.ts`: `PanelId`, `SLOT_PANELS`, `presetFor(stage)`.

### 3. Store + yerleşim
- `store.ts`: `slots`, `setSlot(slot, panel)`, `selectedState?`, `selectState(id)`; `setStage` ön ayarı uygular.
- `components/SlotTabs.tsx` + `App.tsx`: üç yuva sekme şeridiyle; mevcut paneller yuvaya sarılır (davranış değişmez).

### 4. Paneller — `src/ui/panels/`
- `GrammarPanel.tsx`, `ScannerPanel.tsx` (DFA SVG + mevcut karakter/durum şeridi), `TokensPanel.tsx`, `AutomatonPanel.tsx` (+ `ItemList`), `TablePanel.tsx`; `styles.css` ekleri (açık/koyu tema değişkenleriyle). UI kodu yazmadan önce `frontend-design` skill'i okunur.

### 5. Testler — `tests/`
- `ui-logic.test.ts` ek: DFA yerleşimi tüm durumları kapsar, her DELTA geçişi bir kenarda; otomat yerleşimi 114 düğüm, kenar sayısı = toplam geçiş, sütun = BFS derinliği; `groupItems` I0'da kernel = `[S' → ·program, $]`; stepView parse adımında `tableCell === step.tableCell`, reduce'ta `reduceProd`; scan'de `tokenCount` monoton artar ve sonda `tokens.length`.
- `store.test.ts` ek: `setStage('scan')` yuva ön ayarını uygular, `setSlot` korunur.

### 6. Doğrulama + kapanış
- `npm test`, `npm run build` temiz; CLI çıktısı değişmez.
- `npm run dev` + headless tarayıcı: v1'de scan aşaması → DFA'da durum yanıyor, token tablosu büyüyor; parse aşaması → tablo hücresi + otomat durumu + gramer kuralı trace ile senkron; e1'de hata adımında tablo satırı kırmızı ve beklenen sütunlar vurgulu. Ekran görüntüsü alınır.
- Kutucuklar işaretlenir, 0002'deki "Sıradaki" notu 0003'ü gösterir.

## Dokunulacak dosyalar
Yeni: `src/ui/logic/{dfa-layout,automaton-layout,slots}.ts`, `src/ui/components/SlotTabs.tsx`, `src/ui/panels/{GrammarPanel,ScannerPanel,TokensPanel,AutomatonPanel,TablePanel}.tsx`, bu plan dosyası.
Değişen: `src/core/pipeline.ts` (yalnızca export), `src/ui/logic/replay.ts`, `src/ui/store.ts`, `src/ui/App.tsx`, `src/ui/platform/files.ts`, `src/ui/styles.css`, `tests/{ui-logic,store}.test.ts`, `docs/plans/0002-…` (durum notu).
Dokunulmayan: gramer, lexer, LR(1) üreteci, parser sürücüsü, anlamsal analiz, yürütücü, CLI.
