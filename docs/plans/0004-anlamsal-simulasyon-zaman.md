<!-- İlerleme (her adım bitince işaretle) -->
- [x] 1. Saf mantık: run-replay + stepView('run')
- [x] 2. Store: çalışma sonucu, 'run' aşaması, yuva ön ayarı
- [x] 3. Paneller (Anlamsal, Simülasyon, Zaman çizelgesi) + ağaç/editör vurgusu
- [x] 4. Testler
- [x] 5. Doğrulama + kapanış

> Durum (2026-12-15): Milestone D tamamlandı — 100 test geçiyor, build temiz, çekirdek davranışı ve CLI değişmedi; headless Chrome ile v1 çalıştırma (t=20: ışık/kuyruk, editör + ağaç vurgusu, günlük), v2 IF, e8 çalışma zamanı durması, e7 anlamsal ✗ ve 420px dar ekran konsol hatasız doğrulandı. Sıradaki: Milestone E → `docs/plans/0005-cilalama-disa-aktarma.md` (tamamlandı).
> Plandan sapmalar: (1) Store'a `runResult` alanı eklenmedi; çalıştırma sonucu `runReplayOf(compiled)` ile `compiled`'a bağlı WeakMap önbelleğinden alınır — `stepView`/`stepCount` imzaları değişmedi, `runtimeError` aynı kaynaktan türetilir. (2) Yol renkleri dataviz referans paletinden slot 1, 2, 7, 5 (sarı/yeşil/kırmızı ışık anlamıyla karışmasın diye); `validate_palette` açık ve koyu temada geçti, açık temadaki pembe için kontrast uyarısı çizgi sonu etiketleri + yol bazında özet tablosuyla karşılandı. (3) Kuyruk grafiğinde çizgi sonu etiketleri çakışmasın diye dikeyde aralıklanır. (4) Kavşakta araçlar index ile anahtarlanır (simülasyon geçen araç kimliği tutmuyor); kuyruk değişince belirme animasyonu var, kol boyunca kayma yok.

# Plan — Milestone D: Anlamsal + Simülasyon + Zaman çizelgesi ve rapor

## Context
Milestone C tamam (`0003-…`, 90 test). ARCHITECTURE §7 panelleri 8–10 ve §10.5'in son turu. Adım çubuğundaki "Çalıştırma" aşaması şu an pasif.
Hedef (sunum akışı §7): "Simülasyon oynatılır" — kavşakta ışıklar ve kuyruklar zamanla değişir; o an çalışan deyim ağaçta ve editörde vurgulanır; zaman çizelgesinde Gantt + kuyruk grafiği + olay günlüğü imleçle birlikte ilerler; e8'de çalışma zamanı hatası anında simülasyon kırmızıyla durur.
Kapsam dışı (E): SVG/PNG dışa aktarma, sürüklenebilir bölücüler, cilalama.

## Kararlar
- **Çekirdeğe dokunulmaz (davranış):** `run(c)` zaten `{ sim.history (saniye başına ışık+kuyruk), events, error, summary }` döndürüyor. `pipeline.ts`'ye yalnızca tip/sabit dışa aktarımları (`ExecEvent`, `RunResult`, `SimSample`, `SimSummary`, `Light`, `DISCHARGE_INTERVAL`, `CHECKS`, `SymbolTable`, `RoadInfo`, `DIRECTIONS`).
- **Çalıştırma adımı = 1 simülasyon saniyesi:** `cursor = t ∈ [-1, T]` (`history[t]`). Bir deyim birden çok saniye sürer; o saniyedeki aktif olay = zamanı ≤ t olan son olay (aynı saniyedeki IF/REPEAT/PHASE olayları sıra korunarak gruplanır, günlükte hepsi görünür). Saniye adımı animasyonu akıcı yapar; olay sınırlarına atlamak için adım çubuğuna "◀◀ önceki deyim / sonraki deyim ▶▶" eklenmez — olay günlüğünde satıra tıklamak o saniyeye gider.
- **Store:** `derive` artık `runtimeError` yerine tüm `runResult`'ı saklar (`runtimeError` = `runResult.error`, Hatalar paneli aynı kalır). 'run' aşaması derleme başarılıysa etkin; ön ayar: sol-alt **Anlamsal**, sağ-üst **Simülasyon**, sağ-alt **Zaman çizelgesi**.
- **Yuvalar:** sol-alt `Hatalar | Gramer | Anlamsal`; sağ-üst `Parse Tree | Otomat | Scanner DFA | Simülasyon`; sağ-alt `Parse Trace | ACTION/GOTO | Token'lar | Zaman`.
- **Ağaç ve editör:** 'run' aşamasında Parse Tree son ağacı gösterir ve aktif deyim düğümünü vurgular (mevcut `is-new` sınıfı); editörde deyimin aralığı vurgulanır (`stepView('run')` → `range`, `activeNodeId`).
- **Simülasyon paneli (SVG, kendi çizimimiz):** 4 kollu kavşak; tanımlı yollarda sinyal kafası (kırmızı/sarı/yeşil), kuyruktaki araçlar kolda dizili küçük dikdörtgenler (fazlası `+n`), geçen araç sayısı. Tanımsız yol soluk. Üstte o anki deyim (`PHASE NORTH, SOUTH GREEN 30 · 12/30 sn`) ya da IF detayı (`QUEUE NORTH(7) > 10 → yanlış → ELSE`). Hata saniyesinde kırmızı şerit + mesaj. Hareket: kuyruk sayısı değişince araçlar CSS transform ile kayar; `prefers-reduced-motion`'da kapalı.
- **Zaman çizelgesi paneli:** Grafik kodundan önce `dataviz` skill'i okunur. (a) Gantt: yol başına satır, `history`'den türetilen ışık aralıkları (yeşil/sarı/kırmızı). (b) Kuyruk grafiği: yol başına çizgi (yol renkleri tutarlı, lejantlı). İkisi aynı zaman ekseninde, imleç dikey çizgisi; grafiğe tıklamak o saniyeye gider. (c) Olay günlüğü (zaman, satır, açıklama; aktif satır vurgulu, tıklanınca seek). (d) Özet kartı: toplam süre, geçen araç, ortalama bekleme, yol bazında tablo.
- **Anlamsal paneli:** Sembol tablosu (yol, tanım satırı, oran, `RATE` verildi mi / varsayılan 5) + kontrol listesi (✓/✗, hata sayısı). Anlamsal hata varsa ilgili kontroller kırmızı, satıra tıklayınca editöre gidilir. Sözdizimi hatasında "Anlamsal analiz yapılmadı" boş durumu.
- **Mobil uyum:** Gantt aralıkları, kuyruk serileri, aktif olay hesabı, kavşak geometrisi saf TS (`src/ui/logic/run-replay.ts`, `intersection-layout.ts`).

## Adımlar
### 1. Saf mantık — `src/ui/logic/`
- `run-replay.ts`: `buildRunReplay(run?) → { samples, events (zamanlı, 'end' hariç), eventIndexAt[t], lightSpans: Record<dir, {from,to,light}[]>, maxQueue, error? }`; `activeEventsAt(replay, t)`.
- `replay.ts`: `stepCount('run') = samples.length` (derleme başarısızsa 0); `stepView(c, 'run', t, runReplay)` → `range`, `activeNodeId`, `isError`.
- `intersection-layout.ts`: kol yönleri, sinyal ve kuyruk yuvası koordinatları.
- `slots.ts`: yeni paneller + `presetFor('run')`.

### 2. Store — `src/ui/store.ts`
- `runResult?`, `runReplay`; `runtimeError` türetilmiş kalır. `StepBar`: 'run' etkin (derleme başarısızsa pasif + açıklama), başlık satırı `t = 12 sn · PHASE NORTH GREEN 30`.

### 3. Paneller — `src/ui/panels/`
- `SemanticPanel.tsx`, `SimulationPanel.tsx`, `TimelinePanel.tsx`; `TreePanel.tsx` ve `EditorPanel.tsx`'te 'run' aşaması vurgusu (küçük değişiklik); `styles.css` ekleri (açık/koyu).

### 4. Testler — `tests/`
- `ui-logic.test.ts`: v1'de `samples.length === summary.time + 1`; her saniyede aktif olay zamanı ≤ t; `lightSpans` aralıkları bitişik ve `[0, T]`'yi kaplar; v2'de IF olayı `then`; e8'de son saniyede `isError` ve hata satırı; `stepView('run')` aralığı aktif deyim düğümünün `span`'i.
- `store.test.ts`: 'run' aşaması ön ayarı; derleme hatalıysa `stepCount('run') === 0`; `runtimeError === runResult.error`.

### 5. Doğrulama + kapanış
- `npm test`, `npm run build` temiz; CLI çıktısı değişmez.
- Headless Chrome: v1 'run' oynatılır → ışıklar/kuyruklar değişir, Gantt imleci ilerler, ağaçta ve editörde deyim vurgulu; v2 IF dalı; e8'de kırmızı durma; e7'de Anlamsal kontrol listesinde ✗; 420px'te taşma yok. Ekran görüntüsü.
- Kutucuklar işaretlenir, 0003'teki "Sıradaki" notu 0004'ü gösterir.

## Dokunulacak dosyalar
Yeni: `src/ui/logic/{run-replay,intersection-layout}.ts`, `src/ui/panels/{SemanticPanel,SimulationPanel,TimelinePanel}.tsx`, bu plan dosyası.
Değişen: `src/core/pipeline.ts` (yalnızca export), `src/ui/logic/{replay,slots}.ts`, `src/ui/store.ts`, `src/ui/components/{StepBar,Slot}.tsx`, `src/ui/panels/{TreePanel,EditorPanel}.tsx`, `src/ui/styles.css`, `tests/{ui-logic,store}.test.ts`, `docs/plans/0003-…` (durum notu).
Dokunulmayan: gramer, lexer, LR(1), parser, anlamsal analiz, yürütücü, simülasyon modeli, CLI.
