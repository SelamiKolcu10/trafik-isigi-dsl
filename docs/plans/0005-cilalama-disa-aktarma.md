<!-- İlerleme (her adım bitince işaretle) -->
- [x] 1. Dışa aktarma (SVG/PNG) — platform katmanı + panel butonları
- [x] 2. Sadeleştirilmiş ağaç görünümü
- [x] 3. Sürüklenebilir bölücüler
- [x] 4. README
- [x] 5. Testler
- [x] 6. Doğrulama + kapanış

> Durum (2026-12-15): Milestone E tamamlandı — 106 test geçiyor, build temiz, `src/core/` ve CLI değişmedi (trace çıktısı aynı). Headless Chrome: Parse Tree (tam + sade), Otomat, DFA, Zaman için SVG/PNG indirildi; dosyalar açık temada, tam çerçeve ve okunur. Sade görünüm v1'de 165 → 84 düğüm; bölücü sürüklenip sayfa yenilenince oran korundu; konsol hatasız. §10'daki geliştirme adımları (1–6) tamamlandı; kalan §10.7 rapor ve sunum provası ekip işi (görseller bu dışa aktarmalarla üretilir).
> Plandan sapmalar: (1) Koyu tema blokları `:root:not([data-theme='light'])` oldu; dışa aktarma sırasında `data-theme="light"` senkron olarak konup stiller okunur. (2) Zaman çizelgesi dışa aktarmasında imleç çizgisi o anki saniyede kalır (raporda "t" işareti olarak). (3) Tek yapraklı iç düğümler (`dir → NORTH`) sade görünümde yaprağa iner.

# Plan — Milestone E: Cilalama (dışa aktarma, sade ağaç, bölücüler, README)

## Context
Milestone D tamam (`0004-…`, 100 test); §7'deki 11 panelin hepsi var. ARCHITECTURE §10.6 "Cilalama" ve önceki planlarda E'ye bırakılanlar: Parse Tree'nin SVG/PNG olarak dışa aktarılması (§7 tablo satırı 7), sadeleştirilmiş ağaç görünümü, sürüklenebilir bölücüler. §10.7 (rapor/sunum) için gerekli görseller bu dışa aktarmalarla üretilir; §11 komutları README'ye eklenir.
Kapsam dışı: raporun kendisi ve sunum provası (ekip işi), yeni dil özelliği, gramer değişikliği.

## Kararlar
- **Dışa aktarma (`src/ui/platform/svg-export.ts`, web API'leri burada):** `svgToString(svg, { bbox })` — SVG klonlanır, CSS değişkenine bağlı görünüm (fill, stroke, stroke-width, stroke-dasharray, opacity, font-*) her öğeye satır içi stil olarak kopyalanır (dosya tek başına açılınca da aynı görünsün), arka plan dikdörtgeni eklenir. Zoom'lu panellerde (Ağaç, Otomat) dönüşüm kaldırılıp içerik `getBBox()` ile tam çerçevelenir: o anki görünüm değil **bütün ağaç/graf** dışa aktarılır. `svgToPng(…, scale = 2)` canvas üzerinden. İndirme mevcut `saveTextFile` yanına eklenen `saveBlob` ile.
- **Butonlar:** Parse Tree, LR(1) Otomatı, Scanner DFA, Zaman çizelgesi başlıklarında `SVG` / `PNG`. Dosya adı örnek adından türetilir (`v1_basit-parse-tree.png`). Açık temada dışa aktarılır (rapor beyaz sayfa) — koyu temadaysa da açık tema değişkenleri uygulanır.
- **Sade ağaç (saf TS, `src/ui/logic/simplify-tree.ts`):** Noktalama yaprakları (`; , { } ( )`) gizlenir, tek çocuklu iç düğüm zincirleri tek düğüme iner (`stmt › phase_stmt` etiketiyle, alt etikette en alttaki kural no). Düğüm id'leri korunur (zincirin en üstündeki düğümün id'si), böylece adım vurgusu, seçim ve editör aralığı aynı çalışır; vurgulanan düğüm sade görünümde gizliyse onu içeren düğüm vurgulanır. Parse Tree başlığında `Tam / Sade` anahtarı; adım adım büyüme sade görünümde de çalışır (orman her adımda sadeleştirilir).
- **Bölücüler:** Sütunlar arası bir dikey, her sütunda bir yatay bölücü. Oranlar store'da (`split: { cols, left, right }`, %20–%80 kenetli), saf TS; sürükleme işaretçi olaylarıyla, klavyeyle (←/→, ↑/↓ odaktayken ±%2) ve çift tıkla varsayılana dönüş. Oranlar `platform/storage.ts` (try/catch'li localStorage sarmalayıcı) ile tarayıcıda hatırlanır. <900px'te bölücüler gizli (paneller zaten alt alta).
- **README.md:** Kısa: proje tanımı, §11 komutları, CLI bayrakları, klasör haritası, belgelere bağlantılar (ARCHITECTURE, docs/plans). Uzun açıklama yok.

## Adımlar
### 1. Dışa aktarma
- `platform/svg-export.ts` + `platform/files.ts`'e `saveBlob`; `components/ExportButtons.tsx` (SVG/PNG çifti, `svgRef` + dosya adı + `fullBBox?` alır); dört panelde başlığa eklenir.

### 2. Sade ağaç
- `logic/simplify-tree.ts`: `simplifyForest(rootIds, nodes) → { rootIds, nodes, alias: Map<gizliId, görünürId> }`; `layoutForest` aynen kullanılır. `TreePanel`: anahtar + alias ile vurgu eşlemesi; store'da `treeMode: 'full' | 'simple'`.

### 3. Bölücüler
- `logic/split.ts` (`clampSplit`, `DEFAULT_SPLIT`), store'da `split` + `setSplit`; `components/Splitter.tsx`; `App.tsx` grid şablonları oranlarla; `platform/storage.ts`.

### 4. README
- `README.md` (kök, ~50 satır).

### 5. Testler
- `ui-logic.test.ts`: sade ormanda noktalama yaprağı yok; v1 sade düğüm sayısı < tam; her gizli düğümün alias'ı görünür bir ataya gider; kök id'si korunur; adım ormanlarında da hata vermez (e1 kısmi orman dahil). `clampSplit` sınırları.
- `store.test.ts`: `setSplit` kenetler; `treeMode` değişimi imleci bozmaz.
- (Dışa aktarma DOM'a bağlı; tarayıcıda doğrulanır.)

### 6. Doğrulama + kapanış
- `npm test`, `npm run build` temiz; CLI değişmez.
- Headless Chrome: Ağaç/Otomat/DFA/Zaman için SVG ve PNG indirilip açılır (tam çerçeve, açık tema, yazılar doğru); sade ağaç v1'de daha az düğüm ve ▶ ile büyüyor; bölücü sürüklenip sayfa yenilenince oran korunuyor; 420px'te taşma yok.
- Kutucuklar, 0004'teki "Sıradaki" notu; proje `CLAUDE.md`'ye yalnızca README ve `platform/` kuralına dair gerekirse tek satır.

## Dokunulacak dosyalar
Yeni: `src/ui/platform/{svg-export,storage}.ts`, `src/ui/logic/{simplify-tree,split}.ts`, `src/ui/components/{ExportButtons,Splitter}.tsx`, `README.md`, bu plan.
Değişen: `src/ui/platform/files.ts`, `src/ui/store.ts`, `src/ui/App.tsx`, `src/ui/panels/{TreePanel,AutomatonPanel,ScannerPanel,TimelinePanel}.tsx`, `src/ui/styles.css`, `tests/{ui-logic,store}.test.ts`, `docs/plans/0004-…`.
Dokunulmayan: `src/core/` tamamı, CLI.
