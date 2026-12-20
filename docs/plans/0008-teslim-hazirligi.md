<!-- İlerleme (her adım bitince işaretle) -->
- [x] 1. Temiz klon denemesi (boş klasör → `npm ci` → test/build/dev)
- [x] 2. README: gereksinimler, kurulum, kendi `.tl` dosyasını çalıştırma, bağımlılıklar; `package.json` engines
- [x] 3. "Hatalı program asla çalışmaz" testleri (e1–e7 + tek karakter silme taraması)
- [x] 4. Tam item set listesi → `cli/rapor-ekleri.ts` (ayrı `--items` bayrağı gerekmedi)
- [x] 5. Rapor ekleri: test çıktıları (14 program), item set'ler, ACTION/GOTO; görseller dışa aktarma düğmeleriyle
- [x] 6. Parantezsiz IF varyantında çakışma deneyi (kendi üretecimizle)
- [x] 7. Rapor (`docs/rapor/RAPOR.md`), bölümler kişi etiketli
- [x] 8. Doğrulama: test, typecheck, build

> Durum (2026-12-20): tamamlandı — 139 test, typecheck, build temiz. Depo GitHub'a (özel: SelamiKolcu10/trafik-isigi-dsl) gönderildi ve oradan boş klasöre `git clone` ile alındı: `npm install → test → build → dev` ve başsız Chrome denetimleri (Dosya aç + kendi `.tl`, e1–e8 simülasyona geçmiyor, dışa aktarma) o klonda geçti. e8 artık anlamsal analizde yakalanıyor (güvensiz geçiş + 24 sa sınırı, soyut yürütme); rastgele 800 programla sağlamlık testi var.

# Plan — Milestone H: Teslim hazırlığı

## Context
Teslim için üç iş: kod temiz klondan çalışsın, testler belgelensin (6 geçerli + 8 hatalı), rapor yazılsın.
Kapsam dışı: `src/core/` ve gramer (donduruldu), arayüz düzeni.

## Kararlar
- Rapor repoda Markdown: `docs/rapor/RAPOR.md`, görseller `docs/rapor/img/`, uzun ekler `docs/rapor/ekler/`.
  Ekler `npx tsx cli/rapor-ekleri.ts` ile yeniden üretilir (elle kopyalanmaz).
- Görev dağılımı ARCHITECTURE.md §9'daki üç kişiye göre; bölüm başlıklarında sorumlu kişi yazar, adlar `[Ad Soyad]` yer tutucusu.
- e8 bilinçli olarak çalışma zamanı hatası: derlemeden geçer, simülasyon ilk çakışan geçişte, yeşil uygulanmadan durur. Raporda açıkça yazılır.

## Dokunulacak dosyalar
Yeni: bu plan, `cli/rapor-ekleri.ts`, `tests/guard.test.ts`, `docs/rapor/**`.
Değişen: `README.md`, `package.json` (engines).

## Doğrulama
`npm test`, `npm run typecheck`, `npm run build` temiz; temiz klonda `npm ci && npm run dev` sayfayı sunuyor.
