# Trafik Işığı DSL

Derleyici Tasarımı dersi P2 projesi: trafik ışığı programları için küçük bir dil ve onun derleyicisi.
Lexer elle yazılmış bir DFA, parser kanonik LR(1) (tablo kendi kodumuzla üretilir, parser generator yok).
Arayüz her aşamayı adım adım oynatır: Scanner → Parser (trace, ACTION/GOTO, otomat, canlı büyüyen parse tree) → anlamsal analiz → kavşak simülasyonu.

## Gereksinimler

- **Node.js 22.12 veya üstü** (20.19+ da çalışır ama testler için 22.12+ gerekir) ve onunla gelen **npm**. Sürümü `node -v` ile görebilirsiniz.
- Güncel bir tarayıcı (Chrome, Edge, Firefox).
- Başka bir kurulum gerekmez; tüm bağımlılıklar `npm install` ile `package-lock.json`'daki sürümlerle gelir.

## Kurulum ve çalıştırma

```bash
git clone https://github.com/SelamiKolcu10/trafik-isigi-dsl.git
cd trafik-isigi-dsl
npm install          # bağımlılıkları kurar (bir kez)
npm run dev          # arayüz → http://localhost:5173 (tarayıcıda açın)
```

5173 portu doluysa Vite kendiliğinden sıradaki portu (5174, …) kullanır. Terminalde yazan `Local:` adresini açın.

Diğer komutlar:

```bash
npm test             # tüm testler (Vitest)
npm run build        # tip denetimi + üretim derlemesi (dist/)
npx tsx cli/run.ts src/examples/valid/v1_basit.tl --tokens --table --trace --tree
npx tsx cli/rapor-ekleri.ts   # docs/rapor/ekler/ dosyalarını yeniden üretir
```

## Kendi `.tl` dosyanızı çalıştırma

Kaynak koda dokunmanız gerekmez:

- **Arayüzde:** sol üstteki *Kaynak kod* başlığında **📂 Dosya aç** düğmesine basın ve bilgisayarınızdaki herhangi bir `.tl` dosyasını seçin. Dosya editöre yüklenir ve dört aşama hemen yeniden çalışır. Editörde yazarak da değiştirebilirsiniz; **💾 Kaydet** düğmesi dosyayı geri indirir. Hazır örnekler aynı yerdeki açılır listededir.
- **Komut satırında:** `npx tsx cli/run.ts <dosya-yolu.tl> --all` (dosya projenin dışında da olabilir).

Hatalı bir program simülasyona hiçbir zaman geçmez. Hata hangi aşamadaysa o aşamanın başlığı kırmızı olur, sonraki aşamalar "Çalışmadı" diye işaretlenir ve CLI 1 koduyla çıkar. Güvensiz ışık geçişi (dik yol hâlâ yeşil ya da sarıyken yeşil; örnek `e8`) ve 24 saati aşan süre de anlamsal analizde, bütün IF dalları ve REPEAT turları düşünülerek yakalanır. Bu yüzden derlemeden geçen bir program çalışırken hata vermez (`tests/guard.test.ts`).

## Bağımlılıklar

Lexer, LR(1) tablo üreteci ve parser için hiçbir kütüphane kullanılmaz. Kütüphaneler yalnızca arayüz ve geliştirme içindir.

| Paket | Ne için |
|---|---|
| `react`, `react-dom` | Arayüz |
| `zustand` | Paneller arası ortak durum (adım sayacı) |
| `codemirror`, `@codemirror/*` | Kaynak kod editörü (satır numarası, hata altı çizme) |
| `d3-selection`, `d3-zoom` | Ağaç ve otomat görünümlerinde yakınlaştırma/kaydırma |
| `vite`, `@vitejs/plugin-react` | Geliştirme sunucusu ve derleme (geliştirme) |
| `typescript`, `tsx` | Tip denetimi, CLI'ı derlemeden çalıştırma (geliştirme) |
| `vitest` | Testler (geliştirme) |
| `@types/*` | Tip tanımları (geliştirme) |

### CLI bayrakları

| Bayrak | Çıktı |
|---|---|
| `--tokens` | Token tablosu |
| `--trace` | Parse trace (`Adım │ Stack │ Kalan girdi │ Eylem`) |
| `--tree` | Parse tree (metin) |
| `--sem` | Sembol tablosu ve anlamsal kontroller |
| `--sim` | Simülasyon olayları ve özet (`--seed N` ile tohum) |
| `--grammar`, `--first-follow` | Numaralı BNF, FIRST/FOLLOW kümeleri (dosya gerekmez) |
| `--table[=csv\|md]` | ACTION/GOTO tablosu (dosya gerekmez) |
| `--all` | Hepsi |

## Arayüz

- Üstte derlemenin 4 aşaması tıklanabilir başlıklar olarak durur: **1 Sözcük analizi → 2 Sözdizimi analizi → 3 Anlamsal analiz → 4 Çalıştırma**. Her başlığın altında o aşamanın sonucu yazar; hata varsa kırmızı işaretlenir. Adres `#/scan`, `#/parse/tree` gibi; geri tuşu çalışır.
- Her aşama sayfasında solda kaynak kod durur, sağda o aşamanın işi: Sözcük analizinde DFA ve token listesi, Sözdiziminde alt sekmeler (Gramer › LR(1) otomatı › Tablo › İz › Ağaç), Anlamsalda sembol tablosu, Çalıştırmada simülasyon ve zaman çizelgesi. Hata, o aşamanın sayfasında üstte kırmızı bantta görünür ("Kodda göster").
- Adım çubuğu açık aşamayı oynatır: `⏮ ◀ ▶ ▶ ⏭`, hız; oynarken koddaki karakter/token/deyim de vurgulanır. Klavye: `←` `→` adım, boşluk oynat, `PageUp` `PageDown` anlatım sırasıyla sonraki/önceki sayfa.
- Her sayfada **Neden böyle?** çekmecesi: o anki adımın Türkçe açıklaması (shift/reduce'un hangi öğeden geldiği, DFA geçişi, simülasyon olayı), sayfanın gerekçeleri ve sık sorulan sorular. Sağ üstteki **Sözlük** koddaki İngilizce adların Türkçesini ve genel soruları verir.
- Parse Tree, LR(1) Otomatı, Scanner DFA ve Zaman çizelgesi **SVG / PNG** olarak, ACTION/GOTO tablosu **CSV / Markdown** olarak dışa aktarılır (rapor için açık temada, tam çerçeve).
- Parse Tree'de `Tam / Sade` anahtarı: sade görünüm noktalamayı gizler ve tek çocuklu zincirleri tek düğüme indirir.

## Klasörler

| Yol | İçerik |
|---|---|
| `src/core/` | Saf TypeScript çekirdek: lexer, gramer, FIRST/FOLLOW, LR(1) otomatı ve tablo, parser, anlamsal analiz, yürütücü ve simülasyon. Giriş noktası `pipeline.ts` |
| `src/ui/` | React arayüzü; oynatma mantığı `logic/`, durum `store.ts`, web API'leri `platform/` |
| `cli/run.ts` | Komut satırı arayüzü |
| `src/examples/` | `valid/` (v1–v6) ve `invalid/` (e1–e8) test programları |
| `tests/` | Vitest testleri |

## Belgeler

- [`ARCHITECTURE.md`](ARCHITECTURE.md): dil ve gramer (§3), çekirdek modüller (§6), paneller (§7), test programları (§8)
- [`docs/rapor/RAPOR.md`](docs/rapor/RAPOR.md): proje raporu; ekler (item set'ler, ACTION/GOTO, test çıktıları, çakışma deneyi) `docs/rapor/ekler/`
- [`docs/plans/`](docs/plans/): milestone planları ve ilerleme
