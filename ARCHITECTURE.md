# Trafik Işığı DSL — Mimari Plan

**Ders:** Derleyici Tasarımı (2026-2027 Güz) · **Konu:** P2 – Smart Traffic Light Programming
**Parser yöntemi:** Kanonik LR(1) (Bottom-Up, Shift-Reduce) · **Ekip:** 3 kişi

---

## 1. Amaç ve puanlamada öne çıkacak yerler

Hocanın vurguladığı dört şey projenin merkezinde duruyor:

| Hocanın istediği | Projede karşılığı |
|---|---|
| Scanner + Parser | Hazır araç kullanmadan elle yazılmış DFA tabanlı lexer ve LR(1) parser |
| LR(1) | Item set'leri, ACTION/GOTO tablosunu **kendi kodumuzla üretiyoruz** ve ekranda gösteriyoruz |
| Parse tree gösterimi | Ağaç her reduce adımında aşağıdan yukarı **canlı olarak büyüyor**, her düğümde hangi kuraldan geldiği yazıyor |
| Gramer tanımı | Numaralı BNF, FIRST/FOLLOW kümeleri ve çakışma raporu arayüzde ve raporda yer alıyor |

**Ana tasarım fikri:** Derleyicinin her aşaması sadece sonuç üretmekle kalmıyor, adım adım bir **kayıt (trace)** da üretiyor. Arayüz bu kayıtları baştan sona oynatıyor. Böylece her aşamada "ileri", "geri" ve "oynat" butonları çalışıyor ve neyin nasıl olduğu ekranda görünüyor.

---

## 2. Teknoloji seçimi

| Katman | Seçim | Neden |
|---|---|---|
| Dil | **TypeScript** | Derleyici çekirdeği ve arayüz aynı dilde yazılıyor, tipler hataları erken yakalıyor |
| Derleme ve sunucu | **Vite** | VS Code'da `npm run dev` ile tek komutla çalışıyor |
| Arayüz | **React** | Çok panelli ve senkronize çalışan bir ekran için en rahat seçenek |
| Kod editörü | **CodeMirror 6** | Satır numarası, hata altı çizme ve token vurgulama hazır geliyor |
| Parse tree | **d3-hierarchy + d3-zoom** | Ağacı yerleştirme, yakınlaştırma ve kaydırma için |
| LR(1) otomat grafiği | **Cytoscape.js + dagre** | 114 durumlu grafı düzenli çizip yakınlaştırabilmek için |
| Ortak durum | **Zustand** | Tüm panellerin aynı adım sayacına bağlanması için |
| Test | **Vitest** | Çekirdek modüllerin birim testleri ve örnek programların testleri için |

> Hocanın kuralı: Arayüz ve görselleştirme için kütüphane kullanılabilir. **Lexer, parser ve LR(1) tablo üretimi tamamen bizim kodumuz olacak.** Hiçbir parser generator (ANTLR, Bison, yacc, Lark vb.) kullanılmayacak.

---

## 3. Dil tasarımı

### 3.1 Örnek program (`ornek.tl`)

```
// 3 yollu kavşak, yoğunluğa göre değişen yeşil süresi
INTERSECTION main {
  ROAD NORTH RATE 12;
  ROAD SOUTH RATE 8;
  ROAD EAST  RATE 10;

  REPEAT 3 {
    IF QUEUE NORTH > 10 OR QUEUE SOUTH > 10 {
      PHASE NORTH, SOUTH GREEN 30;
    } ELSE {
      PHASE NORTH, SOUTH GREEN 15;
    }
    PHASE NORTH, SOUTH YELLOW 3;
    ALL RED 2;
    PHASE EAST GREEN 20;
    PHASE EAST YELLOW 3;
    ALL RED 2;
  }
}
```

Duyurudaki örnek program da bu dilde **değiştirilmeden** geçerli (`ROAD NORTH;`, `PHASE NORTH GREEN 30;`).

### 3.2 Token türleri

| Tür | Desen (regex) | Örnek |
|---|---|---|
| Anahtar kelime | `INTERSECTION ROAD RATE PHASE ALL IF ELSE REPEAT QUEUE AND OR` | `PHASE` |
| Yön | `NORTH SOUTH EAST WEST` | `EAST` |
| Renk | `GREEN YELLOW RED` | `GREEN` |
| ID | `[A-Za-z_][A-Za-z0-9_]*` | `main` |
| NUMBER | `[0-9]+` | `30` |
| İlişkisel operatör | `>= <= == != > <` | `>=` |
| Noktalama | `{ } ( ) ; , -` | `;` |
| Yorum (atlanır) | `//[^\n]*` | `// not` |
| Boşluk (atlanır) | `[ \t\r\n]+` | |

- Anahtar kelimeler önce ID olarak taranıyor, ardından **anahtar kelime tablosundan** kontrol ediliyor. Bu yöntem raporda ayrıca anlatılacak.
- **En uzun eşleşme (maximal munch)** kuralı uygulanıyor: `>=` tek token olarak okunuyor, `>` ve `=` diye ikiye bölünmüyor.
- Her token için şu bilgiler tutuluyor: `{ type, lexeme, line, col }`.

### 3.3 Gramer (BNF, numaralı kurallar)

```
 0  S'          → program
 1  program     → INTERSECTION ID { decl_list stmt_list }
 2  decl_list   → decl_list decl
 3              | decl
 4  decl        → ROAD dir ;
 5              | ROAD dir RATE NUMBER ;
 6  dir         → NORTH        7 | SOUTH      8 | EAST     9 | WEST
10  stmt_list   → stmt_list stmt
11              | stmt
12  stmt        → phase_stmt  13 | allred_stmt  14 | if_stmt  15 | repeat_stmt
16  phase_stmt  → PHASE road_list color duration ;
17  road_list   → road_list , dir
18              | dir
19  color       → GREEN       20 | YELLOW     21 | RED
22  duration    → NUMBER
23              | - NUMBER
24  allred_stmt → ALL RED duration ;
25  if_stmt     → IF cond block
26              | IF cond block ELSE block
27              | IF cond block ELSE if_stmt
28  block       → { stmt_list }
29  repeat_stmt → REPEAT NUMBER block
30  cond        → cond OR and_cond
31              | and_cond
32  and_cond    → and_cond AND rel
33              | rel
34  rel         → operand relop operand
35              | ( cond )
36  operand     → QUEUE dir
37              | NUMBER
38  relop       → >  39 | <  40 | >=  41 | <=  42 | ==  43 | !=
```

**Gramer kontrolü (taslak test kodu ile yapıldı):** 43 kural, **114 kanonik LR(1) durumu, 0 çakışma**. Aynı gramerin LALR(1) karşılığı 77 durum çıkıyor. Bu karşılaştırma raporda kullanılabilir.

Tasarımla ilgili notlar (raporda yer alacak):
- **Sol özyineleme bilerek kullanıldı** (`stmt_list → stmt_list stmt`). LR parser'larda bu sorun değil, hatta stack'in daha az büyümesini sağlıyor. LL(1) kullansaydık bu özyinelemeyi kaldırmamız gerekirdi. Bu durum "neden LR(1)?" sorusunun cevaplarından biri.
- **Operatör önceliği gramere gömülü:** `OR` < `AND` < ilişkisel operatörler. Bu yüzden önceliği tablo üzerinden ayrıca çözmeye gerek kalmıyor.
- **Dangling-else sorunu yok:** Bloklar süslü parantezle yazıldığı için yaşanmıyor. Raporda parantezsiz bir varyant gösterilip aracın bulduğu shift/reduce çakışması ve çözümü anlatılacak. Ödev "çakışmalar ve nasıl çözüldükleri" diye özellikle soruyor.
- **Negatif süreler** sözdizimsel olarak kabul ediliyor (`duration → - NUMBER`), ardından anlamsal analizde anlaşılır bir mesajla reddediliyor. Bu, "beklenmeyen '-' token'ı" gibi bir hatadan çok daha açıklayıcı oluyor.

---

## 4. Sistem akışı

```
.tl dosyası
   │
   ▼
┌─────────┐  token listesi   ┌────────────┐  parse tree  ┌───────────┐  onaylı ağaç  ┌──────────────┐
│ Scanner │ ───────────────▶ │ LR(1)      │ ───────────▶ │ Anlamsal  │ ────────────▶ │ Yürütücü     │──▶ Simülasyon
│ (DFA)   │  + scan trace    │ Parser     │ + parse trace│ Analiz    │  + sembol tbl │ (ağaç gezme) │   + zaman çizelgesi
└─────────┘                  └────────────┘              └───────────┘               └──────────────┘
                                   ▲
                     ┌─────────────┴─────────────┐
                     │ LR(1) Tablo Üreteci        │  (gramerden bir kez üretilir)
                     │ FIRST → closure/goto →     │
                     │ item set'ler → ACTION/GOTO │
                     └───────────────────────────┘
```

**Herhangi bir aşamada hata çıkarsa sonraki aşamalara geçilmez.** Lexer hatası olursa parse yapılmaz. Parse hatası olursa ağaç üretilmez ve program çalıştırılmaz. Anlamsal hata olursa simülasyon başlamaz.

---

## 5. Klasör yapısı

```
traffic-dsl/
├── package.json · tsconfig.json · vite.config.ts · README.md · ARCHITECTURE.md
├── src/
│   ├── core/                      ← saf TypeScript, arayüzden bağımsız, test edilebilir
│   │   ├── lexer/
│   │   │   ├── tokens.ts          TokenType enum'u, anahtar kelime tablosu
│   │   │   ├── dfa.ts             DFA durumları ve geçiş tablosu (çizim için de kullanılır)
│   │   │   └── lexer.ts           tarama işlemi → Token[] + ScanStep[] + LexError[]
│   │   ├── grammar/
│   │   │   ├── grammar.ts         kurallar veri olarak (Production[])
│   │   │   └── first-follow.ts    FIRST ve FOLLOW kümeleri (hesaplama adımlarıyla)
│   │   ├── lr1/
│   │   │   ├── item.ts            LR(1) item: [A → α·β, a]
│   │   │   ├── closure-goto.ts    closure(I), goto(I, X)
│   │   │   ├── automaton.ts       kanonik item set koleksiyonu + geçişler
│   │   │   └── table.ts           ACTION/GOTO tablosu + çakışma tespiti + CSV/Markdown dışa aktarma
│   │   ├── parser/
│   │   │   ├── parse-tree.ts      ParseNode tipi
│   │   │   ├── lr1-parser.ts      shift/reduce sürücüsü → ağaç + ParseStep[]
│   │   │   └── errors.ts          beklenen token kümesinden hata mesajı üretimi
│   │   ├── semantic/
│   │   │   ├── symbol-table.ts
│   │   │   └── analyzer.ts        ağaç üzerinde kontroller
│   │   └── runtime/
│   │       ├── executor.ts        ağacı gezen generator → olay akışı
│   │       └── simulation.ts      kavşak modeli: kuyruklar, varışlar, ışık durumları
│   ├── ui/
│   │   ├── store.ts               ortak adım kontrolcüsü (Zustand)
│   │   ├── App.tsx                kabuk: üstte 4 aşama başlığı + açık aşamanın sayfası
│   │   └── panels/                (bkz. bölüm 7)
│   └── examples/
│       ├── valid/   v1..v6.tl
│       └── invalid/ e1..e8.tl
├── cli/run.ts                     terminalden çalıştırma: token, tablo, trace çıktısı (testler ve rapor için)
├── tests/                         Vitest
└── docs/                          rapor için dışa aktarılan tablolar, ağaç SVG'leri, ekran görüntüleri
```

**Kural:** `core/` klasörü React'i hiç import etmez. Böylece çekirdek, arayüz olmadan CLI'dan çalıştırılıp test edilebilir.

---

## 6. Çekirdek modüller

### 6.1 Scanner (Lexer)
- Elle yazılmış ve **tabloyla çalışan bir DFA** kullanılacak. Durumlar: `START, IN_ID, IN_NUM, GT, LT, EQ, BANG, SLASH, COMMENT, ACCEPT, ERROR`.
- Her karakter işlendiğinde bir `ScanStep { pos, char, fromState, toState, emitted? }` kaydı üretilecek. Arayüz bu kayıtları kullanarak DFA'yı adım adım canlandıracak.
- Hata mesajı örneği: `Satır 4, sütun 18: geçersiz karakter '@'`. Hatadan sonra tarama devam edecek, böylece birden fazla lexer hatası aynı anda raporlanabilecek.

### 6.2 LR(1) tablo üreteci
1. **FIRST** kümeleri hesaplanacak (closure adımındaki lookahead'ler için gerekli). FOLLOW kümeleri de rapor ve karşılaştırma amacıyla üretilecek.
2. `closure(I)`: `[A → α·Bβ, a]` biçimindeki her item için, her `B → γ` kuralı ve FIRST(βa) içindeki her `b` için `[B → ·γ, b]` item'ı eklenecek.
3. `goto(I, X)`: noktayı `X`'in üzerinden kaydırıp closure alınacak.
4. Kanonik koleksiyon: `I0 = closure([S' → ·program, $])` durumundan başlanıp yeni durum kalmayana kadar genişletilecek.
5. **ACTION/GOTO** tablosu:
   - Terminal geçişi varsa `shift j`.
   - `[A → α·, a]` varsa, `a` sütununa `reduce k`.
   - `[S' → program·, $]` varsa `accept`.
   - Nonterminal geçişi varsa GOTO.
6. **Çakışma tespiti:** Aynı hücreye iki farklı eylem düşerse çakışma listesine eklenecek ve arayüzde kırmızıyla gösterilecek. Tablo **uygulama açılırken gramerden üretilecek**, elle yazılmayacak. Tablo ayrıca CSV veya Markdown olarak dışa aktarılabilecek ve rapora doğrudan eklenecek.

### 6.3 LR(1) parser sürücüsü
- Stack'te durum numaraları ve semboller (ağaç düğümleriyle birlikte) tutulacak.
- **Shift** adımında token için bir yaprak düğüm oluşturulup stack'e eklenecek.
- **Reduce k** adımında `|β|` kadar düğüm stack'ten çıkarılacak. Bu düğümler, `A` sembolünden oluşturulan yeni ebeveyn düğümün çocukları olacak. Ebeveyn düğümde kural numarası tutulacak. Ağaç bu şekilde **aşağıdan yukarı** büyüyecek.
- Her adımda bir kayıt üretilecek: `ParseStep { stateStack, symbolStack, inputPos, action, tableCell: [state, symbol], newNodeId? }`.
- **Hata mesajı:** ACTION satırındaki dolu sütunlardan beklenen token'lar listelenecek. Örnek: `Satır 6, sütun 3: ';' bekleniyordu, 'PHASE' bulundu`.
- **Opsiyonel:** `;` ve `}` token'larında panik modu kurtarma yapılarak birden fazla sözdizimi hatası raporlanabilir.

### 6.4 Parse tree
```ts
type ParseNode = {
  id: number;
  symbol: string;            // 'phase_stmt' veya 'NUMBER'
  production?: number;       // iç düğümlerde kural numarası (ör. 16)
  token?: Token;             // yapraklarda
  children: ParseNode[];
  span: { from: Pos; to: Pos };  // kaynak koddaki aralık (tıklayınca vurgulamak için)
};
```
Bu yapı **somut parse tree (CST)**: Gramerdeki her kural ağaçta bir düğüm olarak yer alıyor. Hoca da "ağaç gerçek kurallara karşılık gelmeli" diyor. Arayüzde ayrıca sadeleştirilmiş bir görünüm (zincir kuralları gizlenmiş hali) açılıp kapatılabilecek.

### 6.5 Anlamsal analiz
Ağaç üzerinde gezinerek şu kontroller yapılacak:

| Kontrol | Mesaj örneği |
|---|---|
| Tanımsız yol | `Satır 9: WEST yolu tanımlanmadı (ROAD WEST; ekleyin)` |
| Aynı yolun iki kez tanımlanması | `Satır 4: NORTH yolu zaten tanımlı (satır 2)` |
| Negatif veya sıfır süre | `Satır 7: süre pozitif olmalı, -5 verildi` |
| Aynı fazda çakışan yeşil | `Satır 8: NORTH ve EAST aynı anda yeşil olamaz (dik yollar)` |
| REPEAT sayısı | `Satır 5: REPEAT sayısı 1–100 arasında olmalı, 0 verildi` |
| Güvensiz geçiş (her dalda) | `Satır 6: NORTH hâlâ yeşilken EAST yeşile geçemez (araya YELLOW ve ALL RED ekleyin)` |
| Toplam süre ≤ 24 saat | `Satır 1: programın en uzun süresi 90000 sn, sınır 86400 sn (24 saat)` |

Uyumlu yön çiftleri: NORTH ile SOUTH, EAST ile WEST. Dik yönlerin aynı anda yeşil yanması çakışma sayılır.

**Güvensiz geçiş** soyut yürütmeyle denetlenir: her yol için ışığın alabileceği renk kümesi tutulur. IF'te dallar birleştirilir, REPEAT'te turun sonu bir sonraki turun başına eklenir (sabit nokta). Dik yol herhangi bir yolda kırmızı değilken yeşile geçiş hatadır. Analiz sağlamdır: derlemeden geçen program bu hatayı çalışırken veremez. Böylece hatalı hiçbir program simülasyona geçmez.

### 6.6 Yürütücü ve simülasyon
- `executor.ts` bir **generator** olarak ağacı geziyor ve her deyim için bir olay (`yield`) üretiyor. Arayüz o sırada aktif olan düğümü ağaçta vurguluyor.
- `IF` koşulu, simülasyonun **o anki** kuyruk değerleriyle değerlendiriliyor. Yani yoğunluk değiştiğinde program farklı dala girebiliyor.
- Simülasyon modeli:
  - Varışlar `RATE` değerine göre (araç/dakika) oluşuyor. Testlerin tekrarlanabilir olması için sabit bir rastgelelik tohumu (seed) kullanılıyor.
  - Yeşil yanan yoldan her 2 saniyede 1 araç geçiyor.
  - Fazda adı geçmeyen yollar kırmızı oluyor.
- **Çalışma zamanı kontrolü (ikinci katman):** Yürütücü de güvensiz geçişi ve süre sınırını denetler. Anlamsal analiz bunları önceden yakaladığı için normal akışta hiç tetiklenmez.

---

## 7. Arayüz: Her adımın gösterildiği paneller

Aşama başlıklarının altında, o sayfadaki tüm panelleri yöneten tek bir **adım çubuğu** var: `⏮ ◀ ▶ ⏭ ▶︎Oynat` ve hız ayarı. Oynatılan aşama açık sayfadan gelir.

Sayfa düzeni (Milestone G): üstte derlemenin **4 aşaması** tıklanabilir başlıklar olarak durur (numara, o anki sonuç, hata varsa kırmızı). Her aşama bir sayfadır ve **solda hep kaynak kod** vardır: *Sözcük analizi* = editör + DFA + token listesi; *Sözdizimi analizi* = editör + alt sekmeler (Gramer › LR(1) otomatı › Tablo › İz › Ağaç); *Anlamsal analiz* = editör + sembol tablosu; *Çalıştırma* = editör + simülasyon + zaman çizelgesi. Sayfaya girilince adım çubuğu o aşamayı oynatır; hatalar o aşamanın sayfasında üstte bantta gösterilir (ayrı Hatalar paneli yok). Sağ üstte **Sözlük** (İngilizce kod adlarının Türkçesi + genel sorular) ve o anki adımı Türkçe anlatan **"Neden böyle?"** çekmecesi vardır.

| # | Panel | Ne gösteriyor | Adım modu |
|---|---|---|---|
| 1 | **Editör** | Kaynak kod, dosya açma/kaydetme, örnek seçici, hataların altı çizili | Aktif token veya düğümün kaynak koddaki aralığı vurgulanır |
| 2 | **Gramer** | Numaralı BNF, terminal ve nonterminal listesi, FIRST/FOLLOW tablosu | Reduce adımında kullanılan kural yanar |
| 3 | **Scanner** | DFA diyagramı ve token tablosu (tür, lexeme, satır, sütun) | Karakter karakter ilerlenir: DFA'daki aktif durum yanar, token oluştuğunda tabloya eklenir |
| 4 | **LR(1) Otomatı** | 114 durumun grafı, tıklanan durumun item'ları (`[A → α·β, a]`) | Parse sırasında aktif durum yanar |
| 5 | **ACTION/GOTO Tablosu** | Tam tablo, sabit başlıklar, çakışmalı hücreler kırmızı | O an kullanılan hücre vurgulanır |
| 6 | **Parse Trace** | `Adım │ Stack │ Kalan Girdi │ Eylem` (shift 5 / reduce 16: phase_stmt → … / accept) | Satır satır ilerlenir |
| 7 | **Parse Tree** ⭐ | Yakınlaştırılabilir ağaç. Düğümde sembol ve kural no (`phase_stmt · P16`), yapraklarda lexeme | Her reduce adımında yeni ebeveyn düğüm çocuklarının üstünde **animasyonla oluşur**. Düğüme tıklanınca kural ve kaynak kod aralığı gösterilir. SVG/PNG olarak dışa aktarılabilir |
| 8 | **Anlamsal** | Sembol tablosu (yollar, varış oranları), kontrol listesi (✓/✗) | |
| 9 | **Simülasyon** | 4 kollu kavşak, hareket eden araçlar, ışıklar, kuyruk sayıları | Ağaçta çalışan deyim ve editördeki satır aynı anda vurgulanır |
| 10 | **Zaman çizelgesi ve rapor** | Her yol için faz Gantt şeması, zamana göre kuyruk grafiği, olay günlüğü, özet (geçen araç, ortalama bekleme) | |
| 11 | **Hata bandı** | Açık aşamanın hataları: satır, sütun ve mesaj. "Kodda göster" soldaki editörde ilgili yere gider | |

**Sunumdaki gösterim sırası:** 1. Sözcük analizinde `.tl` dosyası açılır, ▶ ile kod ve DFA birlikte adım adım izlenir → 2. Sözdizimi analizinde alt sekmeler soldan sağa gezilir (gramer → otomat → tablo → iz → ağaç), aynı adım her sekmede korunur → 3. Anlamsal kontroller → 4. Simülasyon oynatılır → hatalı bir dosya açılıp kırmızı aşama ve hata bandı gösterilir. `PageDown` bu sırayı izler. Sorulara karşı "Neden böyle?" çekmecesi açılır.

---

## 8. Test programları

| Dosya | İçerik | Beklenen sonuç |
|---|---|---|
| `valid/v1_basit.tl` | Duyurudaki örnek program | Düşük yoğunlukta 15 sn yeşil |
| `valid/v2_yogun.tl` | Yüksek varış oranı | IF dalı seçilir, 30 sn yeşil |
| `valid/v3_dort_yol.tl` | 4 yol, N+S ve E+W birlikte | Çakışma yok, döngü tamamlanır |
| `valid/v4_ic_ice_if.tl` | İç içe IF/ELSE, `AND`/`OR`, parantezli koşul | Öncelik doğru uygulanır |
| `valid/v5_else_if.tl` | `ELSE IF` zinciri | Doğru dal seçilir |
| `valid/v6_repeat.tl` | `REPEAT` içinde birden fazla faz | Döngü sayısı kadar tekrar |
| `invalid/e1_noktali_virgul.tl` | `;` eksik | Syntax: `';' bekleniyordu` |
| `invalid/e2_eksik_blok.tl` | `}` eksik | Syntax: `'}' bekleniyordu, dosya sonu bulundu` |
| `invalid/e3_gecersiz_karakter.tl` | `@` karakteri | Lexical hata |
| `invalid/e4_yanlis_kelime.tl` | `PHSE` yazım hatası | Syntax: `ID` beklenmiyordu |
| `invalid/e5_negatif_sure.tl` | `GREEN -5` | Semantic: süre pozitif olmalı |
| `invalid/e6_tanimsiz_yol.tl` | `PHASE WEST` (WEST tanımsız) | Semantic hata |
| `invalid/e7_catisan_yesil.tl` | `PHASE NORTH, EAST GREEN 20` | Semantic: dik yollar aynı anda yeşil |
| `invalid/e8_gecis_cakismasi.tl` | Sarı ya da ALL RED olmadan N → E geçişi | Semantic: güvensiz geçiş (simülasyon başlamaz) |

Her test için rapora şunlar konacak: beklenen çıktı, gerçek çıktı, hata mesajı ve geçerli testlerde parse tree görüntüsü. Bu testler Vitest ile otomatik de çalıştırılacak.

---

## 9. Görev dağılımı

| Kişi | Teknik sorumluluk | Arayüzdeki payı | Rapordaki bölümü |
|---|---|---|---|
| **1 – Dil ve Scanner** | Token tasarımı, BNF gramer, DFA ve lexer, lexer hataları | Editör, Gramer ve Scanner panelleri | Problem tanımı, sözcük kuralları, gramer, scanner algoritması |
| **2 – LR(1) Motoru** | FIRST/FOLLOW, closure/goto, item set'ler, ACTION/GOTO, çakışma tespiti, parser sürücüsü, ağaç oluşturma, sözdizimi hataları | Otomat, Tablo ve Parse Trace panelleri | Parser algoritması, item set'ler, tablo, çakışmalar, "neden LR(1)?" |
| **3 – Ağaç, Anlam ve Çalıştırma** | Parse tree görselleştirme, anlamsal analiz, yürütücü, simülasyon | Parse Tree, Anlamsal, Simülasyon ve Zaman çizelgesi panelleri | Parse tree yapısı, çalıştırma yöntemi, simülasyon |

**Ortak işler:** Gramer birlikte dondurulacak. Herkes kendi modülünün testlerini yazacak. Sunum provası birlikte yapılacak. Hoca "herkes sistemin genel mantığını anlatabilmeli" dediği için her kişi diğer iki modülü de en az bir kez CLI'da çalıştırıp anlamalı.

---

## 10. Çalışma sırası

1. **Kurulum:** Vite + React + TS projesi, klasör yapısı, Vitest, Git reposu.
2. **Grameri dondurmak** ⚠️ En kritik adım. Gramer değişirse tablo, testler ve rapor da değişir. Önce bölüm 3'teki gramer üzerinde anlaşın.
3. **Çekirdeği CLI üzerinden geliştirmek** (üç kişi paralel çalışır):
   - Kişi 1: lexer
   - Kişi 2: LR(1) tablo üreteci ve parser
   - Kişi 3: ağaç tipleri, anlamsal analiz ve simülasyon modeli
   - Hedef: `npx tsx cli/run.ts ornek.tl` komutu token listesini, trace'i ve ağacı metin olarak yazdırsın.
4. **Birleştirme:** Uçtan uca akış CLI'da çalışır hale gelsin, test dosyaları eklensin.
5. **Arayüz panelleri:** Önce Editör, Hatalar, Parse Tree ve Trace. Sonra Tablo, Otomat ve Scanner DFA. En son Simülasyon.
6. **Cilalama:** Animasyonlar, dışa aktarma butonları, örnek seçici.
7. **Rapor ve sunum:** Dışa aktarılan tablo ve ağaçları rapora ekleyin, canlı gösterimi prova edin.

---

## 11. Çalıştırma (README'ye de eklenecek)

```bash
npm install
npm run dev          # arayüz → http://localhost:5173
npm test             # tüm testler
npx tsx cli/run.ts src/examples/valid/v1_basit.tl --tokens --table --trace --tree
```
