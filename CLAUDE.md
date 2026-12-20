# Trafik Işığı DSL — proje notları

Derleyici Tasarımı dersi P2 projesi: elle yazılmış DFA lexer + kanonik LR(1) parser + simülasyon. TypeScript, Vite, React, Vitest.

## Belgeler (gerektiğinde sadece ilgili bölümü oku)
- `ARCHITECTURE.md`: §3 dil ve gramer, §6 çekirdek modüller, §7 arayüz panelleri, §8 test programları, §10 çalışma sırası
- `docs/plans/`: milestone planları ve ilerleme kutucukları (yeni oturumda önce buraya bak)

## Komutlar
- `npm test`: Vitest (tests/)
- `npm run typecheck`: tsc --noEmit
- `npx tsx cli/run.ts <dosya.tl> --tokens --table --trace --tree --sem --sim`
- `npm run dev`: arayüz (http://localhost:5173)
- `npx tsx cli/rapor-ekleri.ts`: `docs/rapor/ekler/` A, C, D eklerini yeniden üretir (rapor: `docs/rapor/RAPOR.md`)

## Kurallar
- **Parser generator kullanılmaz.** Lexer, FIRST/FOLLOW, closure/goto, ACTION/GOTO ve sürücü bizim kodumuzdur.
- `src/core/` saf TypeScript'tir: React, DOM ve `window` import edilmez. CLI ve UI çekirdeğe `src/core/pipeline.ts` üzerinden erişir.
- UI mantığı (adım oynatma, ağaç yerleşimi, store) `src/ui/logic/` + `src/ui/store.ts` içinde saf TS kalır (DOM yok, `zustand/vanilla`); web API'leri `src/ui/platform/` arkasında.
- Üstte 4 aşama sayfası + sözlük (`src/ui/logic/pages.ts`, hash adres `#/parse/tree`); her aşama sayfasında solda editör. Sunum metinleri `logic/why.ts` ve `logic/glossary.ts`'te; sözlükteki her ad belirtilen dosyada geçmeli (test denetler).
- Gramer donduruldu (`src/core/grammar/grammar.ts`, 44 kural). Değişirse 114 durum / 0 çakışma / LALR 77 testi bozulur.
- Terminal adı = token türü (`PHASE`, `{`, `>=`, `ID`, `NUMBER`, `$`).
- Hata mesajları Türkçe yazılır ve `Satır L, sütun C: …` biçimini kullanır.
- `node_modules/`, `dist/` okunmaz.
