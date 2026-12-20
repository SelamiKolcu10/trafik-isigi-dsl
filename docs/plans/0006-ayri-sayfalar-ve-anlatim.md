<!-- İlerleme (her adım bitince işaretle) -->
- [x] 1. Sayfa modeli + store + hash yönlendirme
- [x] 2. Yerleşim: yan menü, sayfa başlığı, tam sayfa panel (yuvalar/bölücüler kalkar)
- [x] 3. "Neden böyle?" çekmecesi: sayfa gerekçeleri + o anki adımın Türkçe açıklaması
- [x] 4. Genel bakış ve Kod sözlüğü sayfaları
- [x] 5. Testler
- [x] 6. Doğrulama + kapanış

> Durum (2026-12-19): Milestone F tamamlandı — 119 test geçiyor (yeni `tests/presentation.test.ts`), build temiz, `src/core/` ve CLI değişmedi. Headless Chrome: 14 sayfanın hepsi açılıyor, PageDown ve geri tuşu çalışıyor, Hatalar → satır tıklaması editöre gidiyor, çekmecede shift/reduce/DFA/simülasyon açıklamaları adımla güncelleniyor, 420px'te hiçbir sayfada yatay taşma yok, konsol hatasız; koyu tema kontrol edildi.
> Plandan sapmalar: (1) Anlamsal kontroller sayfası aşamasız (imleç kullanmıyor). (2) `>=` ligatürü (≥) kapatıldı. (3) İz tablosunda "Stack" başlığı "Yığın" oldu.

# Plan — Milestone F: Ayrı sayfalar ve sunum anlatımı

## Context
Kullanıcı 4'e bölünmüş ekranı (editör + üç sekmeli yuva + bölücüler) beğenmedi: her panel **ayrı bir sayfa** olsun. Ayrıca sunumda kodu anlatırken İngilizce adlar (ör. `greenFor`) kafa karıştırıyor ve hoca "bunu neden böyle yaptınız?" diye soracak. Bu yüzden her sayfaya gerekçe/soru-cevap anlatımı ve kod adlarının Türkçe sözlüğü eklenir.
Kapsam dışı: `src/core/` ve CLI (değişmez), gramer.

## Kararlar
- **Sayfalar (`src/ui/logic/pages.ts`, saf TS):** 14 sayfa, aşamaya göre gruplu: Genel bakış · Kaynak kod · Hatalar | 1 Sözcük analizi: Tarayıcı otomatı, Sözcük birimleri | 2 Sözdizimi analizi: Gramer, LR(1) otomatı, Ayrıştırma tablosu, Ayrıştırma izi, Ayrıştırma ağacı | 3 Anlamsal: Anlamsal kontroller | 4 Çalıştırma: Simülasyon, Zaman çizelgesi | Yardım: Kod sözlüğü. Başlık Türkçe, standart terim (Scanner DFA, Parse Tree…) yanında küçük yazılır.
- **Aşama sayfadan gelir:** aşamalı bir sayfaya girilince `stage` o aşama olur ve imleç **sona** gider (tam sonuç görünür; ▶ baştan oynatır). Aynı aşamadaki sayfalar arasında imleç korunur. Adım çubuğundaki aşama düğmesi, başka aşamanın sayfasındaysan o aşamanın ana sayfasına götürür.
- **Yönlendirme:** `#/tokens` gibi hash (`src/ui/platform/router.ts`); tarayıcının geri tuşu çalışır, yenileyince sayfa korunur.
- **Editör ayrı sayfada:** "Editörde göster" (`jumpTo`) Kaynak kod sayfasına geçer; istek editörde uygulanınca tüketilir (`consumeJump`). Tablo satır başlığı Otomat sayfasına götürür. Sayfadan çıkarken bekleyen yazım hemen derlenir.
- **Neden böyle? çekmecesi (`components/WhyDrawer.tsx`):** sağda açılır (dar ekranda başlığın altında), tercih tarayıcıda hatırlanır. Bölümler: *Bu adımda ne oldu?* (`logic/explain-step.ts`: shift/reduce/accept/hata, DFA geçişi, simülasyon olayı — öğe, tablo hücresi ve gerekçesiyle Türkçe), *Bu sayfa ne gösteriyor?*, *Neden böyle yaptık?*, *Sık sorulan sorular* (açılır), *İlgili kod*. Metinler `logic/why.ts`'te veri olarak.
- **Kod sözlüğü (`logic/glossary.ts` + `panels/GlossaryPanel.tsx`):** İngilizce kod adı → Türkçe karşılık → ne işe yarar → dosya; aramalı. Kod adları değiştirilmez (literatürle aynı kalsın), test her adın belirtilen dosyada gerçekten geçtiğini doğrular.
- **Genel bakış (`panels/OverviewPanel.tsx`):** hattın dört aşaması tıklanabilir kartlar (ne yapar, neden, mevcut programın canlı özeti) + genel sorular.
- Kalkanlar: `logic/slots.ts`, `logic/split.ts`, `components/{Slot,SlotTabs,Splitter}.tsx` ve ilgili CSS/testler.

## Dokunulacak dosyalar
Yeni: `src/ui/logic/{pages,why,explain-step,glossary}.ts`, `src/ui/platform/router.ts`, `src/ui/components/{SideNav,PageView,WhyDrawer}.tsx`, `src/ui/panels/{OverviewPanel,GlossaryPanel}.tsx`, bu plan.
Değişen: `src/ui/store.ts`, `src/ui/App.tsx`, `src/ui/components/{PanelHeader,StepBar}.tsx`, `src/ui/panels/*` (başlık prop'u, Tablo/Editör küçük değişiklik), `src/ui/styles.css`, `tests/{store,ui-logic}.test.ts`, `README.md` (Arayüz bölümü), `CLAUDE.md` (tek satır).
Silinen: `src/ui/logic/{slots,split}.ts`, `src/ui/components/{Slot,SlotTabs,Splitter}.tsx`.
Dokunulmayan: `src/core/`, `cli/`.

## Doğrulama
`npm test`, `npm run build` temiz; tarayıcıda her sayfa açılıyor, geri tuşu çalışıyor, çekmece açılıp adım değiştikçe açıklama güncelleniyor, 420px'te yatay taşma yok.
