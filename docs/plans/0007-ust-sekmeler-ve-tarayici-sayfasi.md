<!-- İlerleme (her adım bitince işaretle) -->
- [x] 1. Sayfa modeli: 4 aşama sekmesi + Parser alt görünümleri + sözlük; store + adres
- [x] 2. Üst şerit: 4 tıklanabilir aşama başlığı (numara + durum), Neden böyle? ve Sözlük sağda; yan menü kalkar
- [x] 3. Sayfa düzenleri: Sözcük analizi = kaynak kod + DFA + token'lar; Çalıştırma = simülasyon + zaman çizelgesi
- [x] 4. Hata bandı (Hatalar sayfası yerine), çekmece metinlerinin yeni sayfalara bağlanması
- [x] 5. Testler + belgeler
- [x] 6. Doğrulama (tarayıcı, 420px, koyu tema)

> Durum (2026-12-19): Milestone G tamamlandı — 120 test, typecheck ve build temiz; `src/core/` ve CLI değişmedi. Headless Chrome (1440, 1366×768, 1100, 420 px, koyu tema): 4 aşama ve sözlük açılıyor, alt sekmeler ve `#/parse` → `#/parse/<son görünüm>` düzeltmesi çalışıyor, PageDown/geri doğru, e1/e3 hata bantları ve "Kodda göster" çalışıyor, yatay taşma yok, konsol hatasız.
> Plandan sapmalar / ekler: kullanıcı isteğiyle kaynak kod yalnızca Sözcük analizinde değil **dört aşama sayfasının hepsinde solda**; Anlamsal sayfasında adım çubuğu yerine kısa açıklama; editörde satır kaydırma açık; dar sütunda token tablosu kategori sütununu gizler.

# Plan — Milestone G: Üst sekmeler ve tek sayfada tarayıcı

## Context
Kullanıcı 14 maddelik yan menüyü karmaşık buldu. İsteği: sayfanın üstünde yalnızca **4 tıklanabilir başlık** olsun, tasarım sade ve göze hoş görünsün. Bir de **kaynak kod ile Scanner DFA aynı sayfada** olsun ki tarama adım adım izlenebilsin.
Kapsam dışı: `src/core/`, CLI, gramer, "Bu adımda ne oldu?" açıklama mantığı (`explain-step.ts`).

## Kararlar
- **Üst şerit:** marka · `① Sözcük analizi → ② Sözdizimi analizi → ③ Anlamsal analiz → ④ Çalıştırma` · sağda "Neden böyle?" ve "Sözlük". Her başlıkta aşama numarası, altında kısa durum (ör. "64 token", hata varsa kırmızı). Başlıklar bir boru hattı gibi okla bağlanır. Dar ekranda 4 sütunluk kısa etiketler.
- **Sayfalar (4 + sözlük):**
  1. *Sözcük analizi:* solda kaynak kod (üstte) ve sözcük birimleri (altta), sağda büyük DFA. Adım ilerledikçe editörde okunan karakter, DFA'da durum ve geçiş, listede yeni token aynı anda vurgulanır.
  2. *Sözdizimi analizi:* sayfa içinde küçük alt sekmeler, teori sırasıyla: Gramer · LR(1) otomatı · Tablo · İz · Ağaç.
  3. *Anlamsal analiz:* mevcut panel.
  4. *Çalıştırma:* simülasyon ve zaman çizelgesi aynı sayfada.
  - *Sözlük* (sağ üstteki düğmeyle açılır): genel sorular + kod sözlüğü.
- **Kalkanlar:** yan menü, Genel bakış sayfası (aşama durumu artık sekmelerde), Hatalar sayfası (yerine o aşamanın sayfasında hata bandı + "Kodda göster"), sayfa başlığı bloğu, önceki/sonraki düğmeleri, adım çubuğundaki aşama düğmeleri (aşama sekmeden gelir).
- **Kalanlar:** adım çubuğu (sekme altındaki araç satırında), imleç kuralı (aşamaya girince sona), PageUp/PageDown (Sözcük → Gramer → … → Ağaç → Anlamsal → Çalıştırma), "Neden böyle?" çekmecesi (aşama özeti + o sayfadaki görünümlerin gerekçeleri), adres (`#/scan`, `#/parse/tree`, `#/run`, `#/glossary`).

## Dokunulacak dosyalar
Yeni: `components/StageTabs.tsx`, `components/StageNotice.tsx`, bu plan.
Değişen: `logic/pages.ts`, `store.ts`, `App.tsx`, `components/{PageView,StepBar,WhyDrawer,PanelHeader}.tsx`, `panels/{Editor,Scanner,Tokens,Simulation,Timeline,Table,Glossary}.tsx` (küçük), `logic/why.ts` (anahtarlar), `styles.css`, `tests/{store,presentation}.test.ts`, `README.md`, `ARCHITECTURE.md`, `CLAUDE.md` (tek satır).
Silinen: `components/SideNav.tsx`, `panels/{OverviewPanel,ErrorsPanel}.tsx`.

## Doğrulama
`npm test`, `npm run typecheck`, `npm run build` temiz. Tarayıcıda 4 sekme ve sözlük açılıyor; Sözcük analizi sayfasında ▶ ile editör, DFA ve token listesi birlikte ilerliyor; hata bandından editöre gidiliyor; 420px'te yatay taşma yok; koyu tema düzgün.
