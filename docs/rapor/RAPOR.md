# Trafik Işığı DSL — Proje Raporu

**Ders:** Derleyici Tasarımı (2026-2027 Güz) · **Proje:** P2 – Smart Traffic Light Programming
**Parser yöntemi:** Kanonik LR(1) (bottom-up, shift-reduce) · **Uygulama dili:** TypeScript

| Kişi | Ad Soyad | Öğrenci No | Raporda yazdığı bölümler |
|---|---|---|---|
| Kişi 1 – Dil ve Scanner | [Ad Soyad] | [No] | 1, 2, 3, 4 |
| Kişi 2 – LR(1) motoru | [Ad Soyad] | [No] | 5 |
| Kişi 3 – Ağaç, anlam ve çalıştırma | [Ad Soyad] | [No] | 6, 7, 9 |
| Ortak | | | 8, 10 (biçim ve dil birleştirmesi: [Ad Soyad]) |

> **Ekip için not (teslimden önce silin):** Her bölümün başlığında sorumlu kişi yazar. Bu taslak koddan ve araçların gerçek çıktılarından derlendi. Herkes kendi bölümünü okuyup kendi cümleleriyle düzeltsin, birleştiren kişi de dili ve biçimi en sonda eşitlesin. Ekler `npx tsx cli/rapor-ekleri.ts` ile, görseller de arayüzdeki SVG/PNG/CSV düğmeleriyle yeniden üretilebilir.

## İçindekiler

1. [Problem tanımı](#1-problem-tanımı)
2. [Sözcük kuralları](#2-sözcük-kuralları)
3. [Gramer](#3-gramer)
4. [Scanner algoritması](#4-scanner-algoritması)
5. [Parser algoritması: kanonik LR(1)](#5-parser-algoritması-kanonik-lr1)
6. [Parse tree yapısı](#6-parse-tree-yapısı)
7. [Anlamsal analiz ve çalıştırma](#7-anlamsal-analiz-ve-çalıştırma)
8. [Test programları](#8-test-programları)
9. [Çalıştırma yöntemi](#9-çalıştırma-yöntemi)
10. [Görev dağılımı](#10-görev-dağılımı)
- [Ekler](#ekler)

---

## 1. Problem tanımı

*Sorumlu: Kişi 1*

Bir kavşaktaki trafik ışıklarının hangi sırayla ve ne kadar süre yanacağını tarif eden küçük bir programlama dili (DSL) tasarladık ve bu dil için bir derleyici yazdık. Bir program önce kavşaktaki yolları tanımlar (`ROAD NORTH;`). Sonra ışık fazlarını sıralar (`PHASE NORTH GREEN 30;`, `ALL RED 2;`). Kuyruk uzunluğuna göre karar verebilir (`IF QUEUE NORTH > 10 { … } ELSE { … }`) ve bir bloğu tekrarlayabilir (`REPEAT 3 { … }`).

Derleyici dört aşamadan oluşur. Bir aşamada hata çıkarsa sonraki aşamalar çalışmaz:

```
kaynak (.tl) ──► Scanner (DFA) ──► token listesi ──► LR(1) parser ──► parse tree (CST)
                                                                          │
                     simülasyon ◄── yürütücü ◄── sembol tablosu ◄── anlamsal analiz
```

1. **Sözcük analizi:** Elle yazılmış, tabloyla çalışan bir DFA karakterleri token'lara ayırır.
2. **Sözdizimi analizi:** Kanonik LR(1) parser token'ları gramere göre ayrıştırır ve somut parse tree'yi kurar. ACTION/GOTO tablosu, açılışta gramerden kendi kodumuzla üretilir. Hiçbir parser generator (ANTLR, Bison, yacc vb.) kullanılmadı.
3. **Anlamsal analiz:** Ağaç gezilir: tanımsız ya da iki kez tanımlanmış yol, pozitif olmayan süre, aynı fazda dik yolların yeşil yanması, REPEAT sınırı. Ayrıca bütün IF dalları ve REPEAT turları üzerinden güvensiz ışık geçişi ve 24 saatlik süre sınırı denetlenir. Böylece derlemeden geçen bir program çalışırken hata vermez.
4. **Çalıştırma:** Ağaç bir kavşak simülasyonu üzerinde yürütülür. IF koşulları simülasyonun o anki kuyruk değerleriyle değerlendirilir.

Ödevin istediği her ara ürün ekranda adım adım izlenebilir: token tablosu, DFA geçişleri, item set'ler, ACTION/GOTO tablosu, parse trace ve aşağıdan yukarı büyüyen parse tree.

Örnek program (duyurudaki program bu dilde değiştirilmeden geçerlidir):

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

---

## 2. Sözcük kuralları

*Sorumlu: Kişi 1*

| Token türü | Desen (regex) | Örnek |
|---|---|---|
| Anahtar kelime | `INTERSECTION ROAD RATE PHASE ALL IF ELSE REPEAT QUEUE AND OR` | `PHASE` |
| Yön | `NORTH SOUTH EAST WEST` | `EAST` |
| Renk | `GREEN YELLOW RED` | `GREEN` |
| `ID` | `[A-Za-z_][A-Za-z0-9_]*` | `main` |
| `NUMBER` | `[0-9]+` | `30` |
| İlişkisel operatör | `>=  <=  ==  !=  >  <` | `>=` |
| Noktalama | `{ } ( ) ; , -` | `;` |
| Yorum (atlanır) | `//[^\n]*` | `// not` |
| Boşluk (atlanır) | `[ \t\r\n]+` | |

- **Terminal adı = token türü.** Gramerdeki terminaller token türleriyle birebir aynıdır (`PHASE`, `{`, `>=`, `ID`, `NUMBER`). Dosya sonu `$` token'ıdır.
- **Anahtar kelimeler:** Bir kelime önce `ID` olarak taranır, sonra ayrılmış kelime tablosunda (`RESERVED`, `src/core/lexer/tokens.ts`) aranır. Tabloda varsa kendi türünü alır, yoksa `ID` kalır. Böylece DFA'da her anahtar kelime için ayrı bir dal gerekmez. DFA 11 durumda kalır. Bu yüzden `PHSE` gibi bir yazım hatası sözcük hatası vermez: `ID` olarak taranır ve parser'da yakalanır (test e4).
- **Büyük/küçük harf:** Anahtar kelimeler büyük harfle yazılır. `phase` bir `ID` olur.
- **En uzun eşleşme (maximal munch):** `>=` tek token'dır, `>` ve `=` diye ikiye bölünmez. `PHASE1` bir `ID`'dir, `PHASE` + `1` değildir.
- **Negatif sayı** sözcük düzeyinde yoktur. `-5` iki token'dır (`-`, `NUMBER`). Negatif süreyi gramer kabul eder, anlamsal analiz anlaşılır bir mesajla reddeder (§3.2).
- Her token `{ type, lexeme, line, col }` bilgisini taşır. Satır ve sütun 1'den başlar.
- **Hata:** Tanınmayan karakter için `Satır L, sütun C: geçersiz karakter '@'` verilir. Tarama hatadan sonra devam eder, bu yüzden birden fazla sözcük hatası aynı anda raporlanabilir.

---

## 3. Gramer

*Sorumlu: Kişi 1*

### 3.1 BNF (numaralı kurallar)

Gramer `src/core/grammar/grammar.ts` dosyasında veri olarak tutulur. Tablo üreteci bu veriyle çalışır. Kural 0 artırılmış başlangıç kuralıdır.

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

43 kural (+ kural 0), 33 terminal (+ `$`), 20 nonterminal (`S'` dahil). Kendi üretecimizin sonucu: **114 kanonik LR(1) durumu, 0 çakışma.**

### 3.2 Tasarım kararları

- **Sol özyineleme bilerek kullanıldı** (`stmt_list → stmt_list stmt`, `road_list → road_list , dir`). LR parser'da bu bir sorun değildir, aksine yığın kısa kalır: her deyimden sonra hemen reduce yapılır. LL(1) kullansaydık bu özyinelemeyi kaldırmamız gerekirdi (§5.8).
- **Operatör önceliği gramere gömülü:** `OR` < `AND` < ilişkisel operatörler. Her öncelik düzeyi ayrı bir nonterminal olduğu için (`cond`, `and_cond`, `rel`) tabloda öncelik ve birleşme kuralıyla ayrıca çakışma çözmek gerekmez. Parantez `rel → ( cond )` ile önceliği değiştirir (test v4).
- **Bloklar zorunlu olarak süslü parantezlidir.** Bu sayede dangling-else belirsizliği hiç oluşmaz. Parantezsiz bir varyantta ne olduğunu §5.7'de kendi üretecimizle gösterdik.
- **`ELSE IF` zinciri** ayrı bir anahtar kelime gerektirmez: kural 27 (`IF cond block ELSE if_stmt`).
- **Negatif süreler** sözdizimsel olarak kabul edilir (`duration → - NUMBER`). Bunu bilerek yaptık: anlamsal analiz `süre pozitif olmalı, -5 verildi` diye açık bir mesaj verir. Gramer bunu reddetseydi kullanıcı yalnızca "beklenmeyen '-'" görürdü.

### 3.3 FIRST ve FOLLOW kümeleri

FIRST kümeleri closure adımındaki lookahead hesabı için gerekir (`FIRST(βa)`). FOLLOW kümeleri kanonik LR(1)'de kullanılmaz. Onları yalnızca SLR(1) karşılaştırması (§5.8) ve arayüzdeki Gramer paneli için ürettik. Kümelerin hepsi gramerden hesaplanır (`npx tsx cli/run.ts --first-follow`).

| Nonterminal | FIRST | FOLLOW |
|---|---|---|
| `program` | INTERSECTION | $ |
| `decl_list` | ROAD | PHASE ALL IF REPEAT ROAD |
| `decl` | ROAD | PHASE ALL IF REPEAT ROAD |
| `dir` | NORTH SOUTH EAST WEST | ; RATE GREEN YELLOW RED , > < >= <= == != { OR AND ) |
| `stmt_list` | PHASE ALL IF REPEAT | } PHASE ALL IF REPEAT |
| `stmt` | PHASE ALL IF REPEAT | } PHASE ALL IF REPEAT |
| `phase_stmt` | PHASE | } PHASE ALL IF REPEAT |
| `road_list` | NORTH SOUTH EAST WEST | GREEN YELLOW RED , |
| `color` | GREEN YELLOW RED | NUMBER - |
| `duration` | NUMBER - | ; |
| `allred_stmt` | ALL | } PHASE ALL IF REPEAT |
| `if_stmt` | IF | } PHASE ALL IF REPEAT |
| `block` | { | } PHASE ALL IF REPEAT ELSE |
| `repeat_stmt` | REPEAT | } PHASE ALL IF REPEAT |
| `cond` | ( QUEUE NUMBER | { OR ) |
| `and_cond` | ( QUEUE NUMBER | { OR AND ) |
| `rel` | ( QUEUE NUMBER | { OR AND ) |
| `operand` | QUEUE NUMBER | > < >= <= == != { OR AND ) |
| `relop` | > < >= <= == != | QUEUE NUMBER |

Grammarde ε-kural yoktur, bu yüzden hiçbir FIRST kümesinde ε bulunmaz.

---

## 4. Scanner algoritması

*Sorumlu: Kişi 1*

Scanner (`src/core/lexer/dfa.ts`, `lexer.ts`) **tabloyla çalışan bir DFA**'dır. Geçiş tablosu kodda veri olarak durur, arayüz de diyagramı aynı tablodan çizer.

**Karakter sınıfları:** `LETTER` (`[A-Za-z_]`), `DIGIT`, `>`, `<`, `=`, `!`, `/`, `NEWLINE`, `SPACE` (boşluk, `\t`, `\r`), `SINGLE` (`{}();,-`), `OTHER`, `EOF`.

**Durumlar ve geçişler:**

| Durum | Geçişler | Kabul eder mi? |
|---|---|---|
| `START` | LETTER→`IN_ID`, DIGIT→`IN_NUM`, `>`→`GT`, `<`→`LT`, `=`→`EQ`, `!`→`BANG`, `/`→`SLASH`, SINGLE→`ACCEPT`, SPACE/NEWLINE→`START` | — |
| `IN_ID` | LETTER, DIGIT→`IN_ID` | ✓ ID ya da anahtar kelime |
| `IN_NUM` | DIGIT→`IN_NUM` | ✓ NUMBER |
| `GT` / `LT` | `=`→`ACCEPT` | ✓ `>` / `<` |
| `EQ` / `BANG` | `=`→`ACCEPT` | ✗ (`=` ve `!` tek başına geçersiz) |
| `SLASH` | `/`→`COMMENT` | ✗ (`/` tek başına geçersiz) |
| `COMMENT` | NEWLINE ve EOF dışındaki her şey→`COMMENT` | atlanır, token üretilmez |
| `ACCEPT` | — | ✓ lexeme'in kendisi (`;`, `>=` …) |
| `ERROR` | — | sözcük hatası |

![Scanner DFA](img/v1_basit-scanner-dfa.svg)

*Şekil 1. Scanner DFA'sı (arayüzden SVG olarak dışa aktarıldı).*

**Algoritma** (her token için):

```
state ← START; başlangıç ← pos
döngü:
    c ← kaynak[pos]                       (dosya sonunda EOF)
    sonraki ← DELTA[state][sınıf(c)]
    eğer sonraki varsa:
        pos ← pos + 1; state ← sonraki     (START'a dönen boşlukta başlangıç ← pos)
        devam
    eğer state kabul eden durumsa:          (en uzun eşleşme: c tüketilmez, geri bırakılır)
        lexeme ← kaynak[başlangıç..pos)
        tür ← state = IN_ID ? RESERVED[lexeme] ?? ID : (IN_NUM ? NUMBER : lexeme)
        token üret; state ← START
    değilse eğer state = COMMENT:
        okunanı at; state ← START
    değilse:
        "geçersiz karakter" hatası; bir karakter atla; state ← START   (tarama sürer)
```

En uzun eşleşme kendiliğinden sağlanır: geçiş varken token kesilmez. `>=` girdisinde `GT` durumundan `=` ile `ACCEPT`'e gidilir. `> 5` girdisinde ise `GT`'den boşluk için geçiş yoktur, bu yüzden `>` üretilir ve boşluk bir sonraki token'a bırakılır.

Her karakter için bir `ScanStep { pos, char, fromState, toState, emitted? }` kaydı tutulur. Arayüzün Sözcük analizi sayfası bu kayıtları oynatır: editörde okunan karakter, DFA'da etkin durum ve geçiş, listede yeni token aynı anda vurgulanır (Şekil 2).

![Sözcük analizi sayfası](img/ui-sozcuk-analizi.png)

*Şekil 2. Arayüzde sözcük analizi: solda kaynak kod, sağda DFA ve token listesi.*

Küçük bir örnek. `INTERSECTION t { ROAD NORTH; PHASE NORTH GREEN 5; }` girdisi 64 DFA adımında 13 token üretir:

```
#    Tür            Kategori             Lexeme         Satır:Sütun
0    INTERSECTION   Anahtar kelime       INTERSECTION   1:1
1    ID             ID                   t              1:14
2    {              Noktalama            {              1:16
3    ROAD           Anahtar kelime       ROAD           2:3
4    NORTH          Yön                  NORTH          2:8
5    ;              Noktalama            ;              2:13
6    PHASE          Anahtar kelime       PHASE          3:3
7    NORTH          Yön                  NORTH          3:9
8    GREEN          Renk                 GREEN          3:15
9    NUMBER         NUMBER               5              3:21
10   ;              Noktalama            ;              3:22
11   }              Noktalama            }              4:1
12   $              Dosya sonu           —              5:1
```

---

## 5. Parser algoritması: kanonik LR(1)

*Sorumlu: Kişi 2*

### 5.1 Genel akış

Tablo, uygulama açılırken gramerden bir kez üretilir ve önbelleğe alınır (`src/core/pipeline.ts → getTable()`):

```
gramer ──► FIRST kümeleri ──► kanonik LR(1) item set koleksiyonu ──► ACTION/GOTO ──► sürücü
            first-follow.ts       closure-goto.ts, automaton.ts          table.ts       lr1-parser.ts
```

Bu adımların hiçbirinde hazır bir araç kullanılmadı. Tablo elle de yazılmadı: gramer değişirse tablo da kendiliğinden yeniden üretilir.

### 5.2 Item, closure ve goto

Bir LR(1) item'ı `[A → α · β, a]` biçimindedir. Kural `A → αβ`'dır, nokta o ana kadar ne kadarının görüldüğünü gösterir, `a` ise lookahead terminalidir: reduce yalnızca girdideki sıradaki token `a` ise yapılır. Kodda `{ prod, dot, la }` olarak tutulur.

```
closure(I):
    tekrarla, I değişmeyene kadar:
        I'daki her [A → α · B β, a] için (B nonterminal):
            her B → γ kuralı ve FIRST(β a) içindeki her b için:
                [B → · γ, b] item'ını I'ya ekle
    döndür I

goto(I, X):
    J ← { [A → α X · β, a]  |  [A → α · X β, a] ∈ I }
    döndür closure(J)
```

### 5.3 Kanonik koleksiyon

```
I0 ← closure({ [S' → · program, $] })
durumlar ← [I0]
her durum I için (sırayla, BFS):
    noktadan sonra gelen her X sembolü için:
        J ← goto(I, X)
        J daha önce görülmediyse yeni numarayla ekle
        geçiş[I][X] ← J
```

Durumlar item kümesinin anahtarıyla (`kural.nokta.lookahead` listesi) tekilleştirilir. Numaralar keşif sırasına göre verilir, bu yüzden her çalıştırmada aynıdır. Gramerimiz için sonuç **114 durumdur**.

### 5.4 Örnek item set'ler

Aşağıda birkaç örnek var. 114 durumun tam listesi geçişleri ve reduce eylemleriyle birlikte [Ek A](ekler/A-item-setler.md)'dadır. `*` kernel item'ları gösterir, diğerleri closure ile eklenmiştir. Aynı çekirdekli item'lar tek satırda toplanmıştır: `[A → α · β, a / b]`, `[A → α · β, a]` ve `[A → α · β, b]` item'larının kısaltmasıdır.

**I0: başlangıç durumu.** Closure, `program` kuralını `$` lookahead'iyle ekler:

```
* [S' → · program, $]
  [program → · INTERSECTION ID { decl_list stmt_list }, $]
```
Geçişler: `program`→I1 (accept), `INTERSECTION`→I2.

**I20, I26, I67, I97, I109: aynı çekirdek, farklı lookahead.** `dir → NORTH ·` item'ı beş ayrı durumda geçer. Her durum, `NORTH`'tan sonra o bağlamda gelebilecek token'ları bilir:

| Durum | Item | Geldiği bağlam |
|---|---|---|
| I20 | `[dir → NORTH ·, ; / RATE]` | `ROAD NORTH` (tanım) |
| I26 | `[dir → NORTH ·, , / GREEN / RED / YELLOW]` | `PHASE NORTH` (faz) |
| I67 | `[dir → NORTH ·, != / < / <= / == / > / >=]` | `QUEUE NORTH` (koşulun solu) |
| I97 | `[dir → NORTH ·, AND / OR / {]` | `… > QUEUE NORTH` (koşulun sağı) |
| I109 | `[dir → NORTH ·, ) / AND / OR]` | parantez içindeki koşul |

Kanonik LR(1) ile LALR(1) arasındaki fark tam olarak budur. LALR bu beş durumu tek durumda birleştirir ve lookahead'leri birleşime çevirir. Sonuç olarak gramerin LALR(1) karşılığı 114 yerine **77 durum**dur (§5.8).

**I51: IF bloğundan sonra.** Bloklar parantezli olduğu için `ELSE` hiçbir zaman reduce lookahead'i değildir:

```
* [if_stmt → IF cond block ·, ALL / IF / PHASE / REPEAT / }]
* [if_stmt → IF cond block · ELSE block, ALL / IF / PHASE / REPEAT / }]
* [if_stmt → IF cond block · ELSE if_stmt, ALL / IF / PHASE / REPEAT / }]
```
Geçişler: `ELSE`→I79 (shift). Reduce 25 yalnızca `ALL IF PHASE REPEAT }` için yapılır. Tek hücrede çakışma yoktur. Parantezsiz varyantta aynı yerde çakışma çıkar (§5.7).

**I48: süre okunduktan sonra.** Tek item, tek lookahead:

```
* [duration → NUMBER ·, ;]
```
Bu durumda `;` dışındaki her token hatadır. Test e1'in hata mesajı tam olarak buradan gelir (`ACTION[48, PHASE]` boş, beklenen `;`).

![LR(1) otomatı](img/v1_basit-lr1-otomat.svg)

*Şekil 3. 114 durumlu LR(1) otomatı (arayüzden SVG olarak dışa aktarıldı; büyütmek için dosyayı açın).*

### 5.5 ACTION/GOTO tablosu

Tablo item set'lerden şu kurallarla doldurulur (`src/core/lr1/table.ts`):

| Durum I'da | Tabloya yazılan |
|---|---|
| terminal `a` ile `I → J` geçişi | `ACTION[I, a] = shift J` (`sJ`) |
| `[A → α ·, a]`, `A ≠ S'` | `ACTION[I, a] = reduce k` (`rk`, k = `A → α` kuralının numarası) |
| `[S' → program ·, $]` | `ACTION[I, $] = accept` (`acc`) |
| nonterminal `A` ile `I → J` geçişi | `GOTO[I, A] = J` |
| hiçbiri | boş hücre = sözdizimi hatası |

Aynı hücreye iki farklı eylem düşerse çakışma olarak kaydedilir ve arayüzde kırmızıyla gösterilir. Bizim gramerimizde **çakışma yoktur**.

Boyut: 114 durum × (34 terminal + 19 nonterminal) = 6042 hücre. Bunların 124'ü shift, 248'i reduce, 1'i accept, 77'si GOTO.

Aşağıda §4'teki küçük programın ayrıştırılmasında kullanılan satırlardan bir kesit var. Sütunların yalnızca bir kısmı gösterildi. Tam tablo arayüzdeki **CSV / Markdown** düğmeleriyle dışa aktarıldı: [Ek B — `lr1-tablo.md`](ekler/lr1-tablo.md), [`lr1-tablo.csv`](ekler/lr1-tablo.csv).

| Durum | `INTERSECTION` | `ID` | `{` | `}` | `ROAD` | `;` | `RATE` | `NORTH` | `PHASE` | `IF` | `ELSE` | `$` | `program` | `decl_list` | `decl` | `dir` | `stmt_list` | `stmt` |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 0 | s2 |  |  |  |  |  |  |  |  |  |  |  | 1 |  |  |  |  |  |
| 2 |  | s3 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 3 |  |  | s4 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 4 |  |  |  |  | s7 |  |  |  |  |  |  |  |  | 5 | 6 |  |  |  |
| 5 |  |  |  |  | s7 |  |  |  | s15 | s17 |  |  |  |  | 9 |  | 8 | 10 |
| 6 |  |  |  |  | r3 |  |  |  | r3 | r3 |  |  |  |  |  |  |  |  |
| 7 |  |  |  |  |  |  |  | s20 |  |  |  |  |  |  |  | 19 |  |  |
| 9 |  |  |  |  | r2 |  |  |  | r2 | r2 |  |  |  |  |  |  |  |  |
| 15 |  |  |  |  |  |  |  | s26 |  |  |  |  |  |  |  | 31 |  |  |
| 19 |  |  |  |  |  | s41 | s42 |  |  |  |  |  |  |  |  |  |  |  |
| 20 |  |  |  |  |  | r6 | r6 |  |  |  |  |  |  |  |  |  |  |  |
| 41 |  |  |  |  | r4 |  |  |  | r4 | r4 |  |  |  |  |  |  |  |  |
| 51 |  |  |  | r25 |  |  |  |  | r25 | r25 | s79 |  |  |  |  |  |  |  |

![ACTION/GOTO tablosu arayüzde](img/ui-tablo.png)

*Şekil 4. Arayüzde ACTION/GOTO tablosu. Ayrıştırma sırasında o an kullanılan hücre vurgulanır.*

### 5.6 Parser sürücüsü

```
yığın ← [0]; düğümler ← []; a ← ilk token
döngü:
    s ← yığının tepesi
    eylem ← ACTION[s, a.tür]
    shift J:   a için yaprak düğüm oluştur; J'yi ve düğümü yığına it; a ← sonraki token
    reduce k:  (A → β) ← kural k
               |β| durumu ve düğümü yığından çıkar
               bu düğümler çocuk olacak şekilde yeni A düğümü oluştur (kural no = k)
               J ← GOTO[yeni tepe, A]; J'yi ve A düğümünü yığına it
    accept:    kök düğümü döndür
    boş:       hata: "Satır L, sütun C: X bekleniyordu, Y bulundu"
               (X = ACTION[s] satırındaki dolu terminal sütunları)
```

Her adımda bir `ParseStep { stateStack, symbolStack, inputPos, action, tableCell }` kaydı tutulur. Arayüzdeki İz, Tablo, Otomat ve Ağaç görünümleri bu kayıtları birlikte oynatır. §4'teki küçük programın tam izi (`npx tsx cli/run.ts kucuk.tl --trace`):

```
Adım  │ Stack                                            │ Kalan girdi                  │ Eylem
0     │ 0                                                │ INTERSECTION ID { ROAD NORT… │ shift 2
1     │ 0 INTERSECTION 2                                 │ ID { ROAD NORTH ; PHASE NOR… │ shift 3
2     │ 0 INTERSECTION 2 ID 3                            │ { ROAD NORTH ; PHASE NORTH … │ shift 4
3     │ 0 INTERSECTION 2 ID 3 { 4                        │ ROAD NORTH ; PHASE NORTH GR… │ shift 7
4     │ 0 INTERSECTION 2 ID 3 { 4 ROAD 7                 │ NORTH ; PHASE NORTH GREEN N… │ shift 20
5     │ 0 INTERSECTION 2 ID 3 { 4 ROAD 7 NORTH 20        │ ; PHASE NORTH GREEN NUMBER … │ reduce 6: dir → NORTH
6     │ 0 INTERSECTION 2 ID 3 { 4 ROAD 7 dir 19          │ ; PHASE NORTH GREEN NUMBER … │ shift 41
7     │ 0 INTERSECTION 2 ID 3 { 4 ROAD 7 dir 19 ; 41     │ PHASE NORTH GREEN NUMBER ; … │ reduce 4: decl → ROAD dir ;
8     │ 0 INTERSECTION 2 ID 3 { 4 decl 6                 │ PHASE NORTH GREEN NUMBER ; … │ reduce 3: decl_list → decl
9     │ 0 INTERSECTION 2 ID 3 { 4 decl_list 5            │ PHASE NORTH GREEN NUMBER ; … │ shift 15
10    │ 0 INTERSECTION 2 ID 3 { 4 decl_list 5 PHASE 15   │ NORTH GREEN NUMBER ; } $     │ shift 26
11    │ …ECTION 2 ID 3 { 4 decl_list 5 PHASE 15 NORTH 26 │ GREEN NUMBER ; } $           │ reduce 6: dir → NORTH
12    │ …RSECTION 2 ID 3 { 4 decl_list 5 PHASE 15 dir 31 │ GREEN NUMBER ; } $           │ reduce 18: road_list → dir
13    │ …ON 2 ID 3 { 4 decl_list 5 PHASE 15 road_list 30 │ GREEN NUMBER ; } $           │ shift 45
14    │ … { 4 decl_list 5 PHASE 15 road_list 30 GREEN 45 │ NUMBER ; } $                 │ reduce 19: color → GREEN
15    │ … { 4 decl_list 5 PHASE 15 road_list 30 color 43 │ NUMBER ; } $                 │ shift 48
16    │ …list 5 PHASE 15 road_list 30 color 43 NUMBER 48 │ ; } $                        │ reduce 22: duration → NUMBER
17    │ …st 5 PHASE 15 road_list 30 color 43 duration 75 │ ; } $                        │ shift 93
18    │ …PHASE 15 road_list 30 color 43 duration 75 ; 93 │ } $                          │ reduce 16: phase_stmt → PHASE road_list color duration ;
19    │ …TERSECTION 2 ID 3 { 4 decl_list 5 phase_stmt 11 │ } $                          │ reduce 12: stmt → phase_stmt
20    │ 0 INTERSECTION 2 ID 3 { 4 decl_list 5 stmt 10    │ } $                          │ reduce 11: stmt_list → stmt
21    │ …INTERSECTION 2 ID 3 { 4 decl_list 5 stmt_list 8 │ } $                          │ shift 24
22    │ …SECTION 2 ID 3 { 4 decl_list 5 stmt_list 8 } 24 │ $                            │ reduce 1: program → INTERSECTION ID { decl_list stmt_list }
23    │ 0 program 1                                      │ $                            │ accept
```

Adım 5'te I20'nin `NORTH`'tan sonra `;` gördüğü için reduce 6 yaptığına, adım 11'de ise I26'nın `GREEN` gördüğü için aynı kuralı uyguladığına dikkat edin. İki durumun lookahead'leri farklıdır (§5.4).

### 5.7 Çakışmalar ve nasıl çözüldükleri

**Projedeki gramerde çakışma yoktur:** 6042 hücrenin hiçbirine iki eylem düşmez. Bunun asıl nedeni bilinçli bir dil kararıdır: IF ve REPEAT gövdeleri zorunlu olarak `{ … }` içinde yazılır. Bu kararın neyi engellediğini göstermek için, kendi üretecimizi yalnızca IF kuralları değiştirilmiş iki varyantla çalıştırdık. Tam çıktı [Ek D](ekler/D-cakisma-deneyi.md)'dedir.

| Gramer | Kural | LR(1) durum | LR(1) çakışma | LALR(1) durum | SLR(1) çakışma |
|---|---|---|---|---|---|
| Projedeki gramer (bloklar `{ }` ile) | 43 | 114 | **0** | 77 | 0 |
| Parantezsiz IF: `IF cond stmt [ELSE stmt]` | 42 | 134 | **1** | 76 | 1 |
| Parantezsiz IF, matched/unmatched yeniden yazımı | 44 | 136 | **0** | 79 | 0 |

**Parantezsiz varyant** (klasik *dangling-else*):

```
if_stmt → IF cond stmt
if_stmt → IF cond stmt ELSE stmt
```

Üretecimiz bu gramerde bir **shift/reduce** çakışması buldu: durum **I109** (varyantın kendi numaralandırması), sembol **`ELSE`**:

```
* [if_stmt → IF cond stmt ·,        ALL / ELSE / IF / PHASE / REPEAT / }]
* [if_stmt → IF cond stmt · ELSE stmt, ALL / ELSE / IF / PHASE / REPEAT / }]
```

Birinci item, lookahead `ELSE` olduğunda **reduce** (`if_stmt → IF cond stmt`) ister. İkinci item `ELSE` üzerinden **shift** ister. `ELSE`'in birinci item'ın lookahead'ine girmesinin nedeni şudur: içteki IF, dıştaki bir `IF cond stmt ELSE stmt`'in `stmt` kısmı olabilir ve orada arkasından `ELSE` gelir. Belirsiz bir program örneği:

```
IF QUEUE NORTH > 1 IF QUEUE NORTH > 2 PHASE NORTH GREEN 5; ELSE PHASE NORTH RED 5;
```

`ELSE` okunduğunda yığının tepesinde `IF cond stmt` vardır. **Reduce** seçilirse içteki IF kapanır ve ELSE dıştaki IF'e bağlanır. **Shift** seçilirse ELSE içteki (en yakın) IF'e bağlanır. Gramer iki ağaca da izin verir, yani belirsizdir. Bu yüzden bu çakışmayı LR(1) dahil hiçbir LR yöntemi ortadan kaldıramaz.

**Çözüm yolları:**

1. **Shift'i tercih etmek:** ELSE en yakın IF'e bağlanır. C, Java ve Pascal'daki kural budur, yacc/Bison da varsayılan olarak bunu yapar. Üretecimiz çakışmayı raporlar ve hücrede shift'i bırakır (`table.ts → preferred`). Yani bu varyant da çalışırdı, ama gramer ile tablo arasında yazılı olmayan bir kural kalırdı.
2. **Grameri yeniden yazmak (matched/unmatched):** ELSE'den önce gelen deyimin "eşleşmiş" (kendi ELSE'i olan) bir deyim olması zorunlu tutulur:
   ```
   stmt      → matched | unmatched
   matched   → phase_stmt | allred_stmt | repeat_stmt | IF cond matched ELSE matched
   unmatched → IF cond stmt | IF cond matched ELSE unmatched
   ```
   Üretecimiz bu gramerde **0 çakışma** buldu (136 durum). Dil aynıdır, ama gramer daha zor okunur.
3. **Dili değiştirmek (bizim seçimimiz):** Bloklar zorunlu olarak `{ }` ile yazılır. `IF cond block` okunduktan sonra (I51, §5.4) `ELSE` artık hiçbir reduce item'ının lookahead'i değildir, çünkü `block` kendi `}` token'ıyla kapanır. Belirsizlik dilden kalkar, gramer de okunaklı kalır. `ELSE IF` zinciri kural 27 sayesinde yine yazılabilir.

**Operatör önceliğinde neden çakışma yok:** `cond → cond OR cond` gibi belirsiz bir kural yazsaydık her ikili operatörde shift/reduce çakışması çıkardı ve öncelik/birleşme bildirimiyle çözmemiz gerekirdi. Önceliği `cond / and_cond / rel` katmanlarıyla gramere gömdüğümüz için bu çakışmalar hiç oluşmaz.

### 5.8 Neden LR(1)?

Ödev yöntemi serbest bıraktığı için seçimimizi üç alternatifle karşılaştırdık. Rakamlar kendi üretecimizden (Ek D, testler):

| | LL(1) (top-down) | SLR(1) | LALR(1) | **Kanonik LR(1)** |
|---|---|---|---|---|
| Gramerimizi değiştirmeden kullanabilir mi? | Hayır | Evet (0 çakışma) | Evet (0 çakışma) | **Evet (0 çakışma)** |
| Durum sayısı | — | 77 | 77 | **114** |
| Reduce kararı neye bakar? | — | FOLLOW(A) | birleştirilmiş lookahead'ler | **o bağlamdaki kesin lookahead** |

1. **LL(1) gramerimizi olduğu gibi kabul etmez.** `stmt_list → stmt_list stmt`, `cond → cond OR and_cond` gibi sol özyinelemeli kurallar ve aynı önekle başlayan kurallar (`decl → ROAD dir ; | ROAD dir RATE NUMBER ;`, üç `if_stmt` kuralı) LL(1)'de doğrudan çakışma verir. Sol özyinelemeyi kaldırıp sol çarpanlara ayırmak (`stmt_list'`, `if_tail` gibi yapay nonterminaller) gerekirdi. Ağaç da gramerin doğal yapısından uzaklaşırdı. LR ise bu gramer biçimiyle doğal olarak çalışır.
2. **LR(1), LR ailesinin en güçlü yöntemidir.** SLR(1) ⊂ LALR(1) ⊂ LR(1). SLR ve LALR'nin kabul ettiği her gramer LR(1)'in de kabul ettiği gramerdir, tersi geçerli değildir. Grameri tasarlarken "LALR birleştirmesi yüzünden reduce/reduce çakışması çıkar mı?" diye düşünmek zorunda kalmadık. Bir çakışma raporlandığında da sebebinin grameri gerçekten belirsiz olması (ya da LR(1) olmaması) olduğunu biliyoruz, yöntemin zayıflığı değil.
3. **Hata daha erken ve kesin yakalanır.** LR(1) durumları lookahead'e göre ayrıldığı için reduce yalnızca o bağlamda gerçekten gelebilecek token'larda yapılır. Örnek: `ROAD NORTH GREEN;` girdisinde LR(1) parser hatayı I20'de, `GREEN` görür görmez yakalar ve `';' bekleniyordu, 'GREEN' bulundu (beklenenler: ';', 'RATE')` der. LALR(1) ise I20'yi I26, I67, I97 ve I109 ile tek durumda birleştirir. O durumda `GREEN` de bir reduce lookahead'idir (I26'dan gelir), bu yüzden önce gereksiz bir `dir → NORTH` reduce'u yapar ve hatayı bir sonraki durumda bulur. SLR'de reduce kararı FOLLOW(dir)'e bakar, o küme 16 token içerir. Arayüzdeki "beklenenler" listesi doğrudan hatanın bulunduğu durumun ACTION satırından gelir. LR(1)'de bu liste o noktada gerçekten geçerli olan token'ların tam listesidir.
4. **Öğretici değer.** Proje hocanın istediği her ara ürünü gösteriyor: item set'ler, lookahead'ler, tablo. Kanonik LR(1)'de her item'ın lookahead'i açıkça görünür. LALR ile farkı (114 ve 77 durum, I20/I26/… örneği) somut olarak gösterilebilir.
5. **Bedeli küçük.** Kanonik LR(1)'in bilinen dezavantajı durum sayısıdır. 43 kurallık bir gramerde 114 durum ve 6042 hücre çıkar. Tablo açılışta milisaniyeler içinde üretilir, bu bizim için bir sorun değil.

### 5.9 Sözdizimi hata mesajları

Boş bir ACTION hücresine gelindiğinde parser durur ve hata mesajını o durumun ACTION satırındaki dolu sütunlardan üretir:

- Tek beklenen varsa: `Satır 7, sütun 3: ';' bekleniyordu, 'PHASE' bulundu` (e1)
- Birden fazla beklenen varsa liste eklenir: `… (beklenenler: '}', 'PHASE', 'ALL', 'IF', 'ELSE', 'REPEAT')` (e2)
- Beklenmeyen token bir anahtar kelimeye çok benzeyen bir `ID` ise öneri eklenir: `ID 'PHSE' beklenmiyordu (…); 'PHASE' mi demek istediniz?` (e4)

Hata konumu, hatanın **fark edildiği** token'ın konumudur. e1'de `;` 6. satırın sonunda eksiktir, ama LR parser bunu ancak bir sonraki token'ı (7. satırdaki `PHASE`) gördüğünde anlayabilir. Mesaj bu yüzden satır 7'yi gösterir. Parser ilk sözdizimi hatasında durur (hata kurtarma yapılmaz).

---

## 6. Parse tree yapısı

*Sorumlu: Kişi 3*

Parser bir **somut parse tree (CST)** kurar: gramerdeki her reduce ağaçta bir iç düğüme karşılık gelir, her token da bir yapraktır (`src/core/parser/parse-tree.ts`):

```ts
interface ParseNode {
  id: number;
  symbol: string;            // 'phase_stmt' ya da 'NUMBER'
  production?: number;       // iç düğümlerde kural numarası (ör. 16)
  token?: Token;             // yapraklarda: tür, lexeme, satır, sütun
  children: ParseNode[];
  span: { from: Pos; to: Pos };  // kaynak koddaki aralık
}
```

- **Aşağıdan yukarı kurulum:** Shift adımında token için yaprak oluşturulur. `reduce k: A → β` adımında yığından çıkan `|β|` düğüm, yeni `A` düğümünün çocukları olur. Ağacın kökü (`program`) accept'te elde edilir. Arayüzde ağaç her reduce adımında yukarı doğru büyür.
- **Kural numarası:** Her iç düğüm hangi kuraldan geldiğini taşır (`phase_stmt · P16`), bu yüzden ağaç gramerle birebir doğrulanabilir.
- **Kaynak aralığı:** `span` sayesinde bir düğüme tıklandığında editörde ilgili kod parçası vurgulanır. Çalıştırma sırasında da yürütülen deyim hem ağaçta hem editörde yanar.
- **Sade görünüm:** Tam CST sol özyinelemeli listeler yüzünden derinleşir. Arayüzdeki *Tam / Sade* anahtarı yalnızca görünümü değiştirir: noktalamayı gizler ve tek çocuklu zincirleri tek düğümde gösterir (ör. `stmt › phase_stmt`). Çekirdekteki ağaç değişmez.

§4'teki küçük programın CST'si (`--tree`):

```
program · P1
├─ INTERSECTION
├─ ID 't'
├─ {
├─ decl_list · P3
│  └─ decl · P4
│     ├─ ROAD
│     ├─ dir · P6
│     │  └─ NORTH
│     └─ ;
├─ stmt_list · P11
│  └─ stmt · P12
│     └─ phase_stmt · P16
│        ├─ PHASE
│        ├─ road_list · P18
│        │  └─ dir · P6
│        │     └─ NORTH
│        ├─ color · P19
│        │  └─ GREEN
│        ├─ duration · P22
│        │  └─ NUMBER '5'
│        └─ ;
└─ }
```

Test v1'in sade ağacı (arayüzden SVG olarak dışa aktarıldı; tam CST: [v1_basit-parse-tree.svg](img/v1_basit-parse-tree.svg)):

![v1 parse tree (sade)](img/v1_basit-parse-tree-sade.svg)

*Şekil 5. v1_basit.tl için parse tree, sade görünüm. Sol özyinelemeli `stmt_list` zinciri sola doğru derinleşir.*

![Arayüzde parse tree](img/ui-parse-tree.png)

*Şekil 6. Arayüzde parse tree sayfası.*

---

## 7. Anlamsal analiz ve çalıştırma

*Sorumlu: Kişi 3*

### 7.1 Anlamsal kontroller

Ağaç gezilerek bir sembol tablosu (yol → varış oranı, tanım satırı) kurulur ve şu kontroller yapılır (`src/core/semantic/analyzer.ts`):

| Kontrol | Mesaj örneği |
|---|---|
| Aynı yol iki kez tanımlanmış | `Satır 4: NORTH yolu zaten tanımlı (satır 2)` |
| Tanımsız yol kullanılmış | `Satır 5: WEST yolu tanımlanmadı (ROAD WEST; ekleyin)` |
| Süre pozitif değil | `Satır 4: süre pozitif olmalı, -5 verildi` |
| Aynı fazda dik yollar yeşil | `Satır 5: NORTH ve EAST aynı anda yeşil olamaz (dik yollar)` |
| REPEAT sayısı 1–100 dışında | `Satır 5: REPEAT sayısı 1–100 arasında olmalı, 0 verildi` |
| Güvensiz geçiş (herhangi bir dalda) | `Satır 6: NORTH hâlâ yeşilken EAST yeşile geçemez (araya YELLOW ve ALL RED ekleyin)` |
| Toplam süre 24 saati aşıyor | `Satır 1: programın en uzun süresi 90000 sn, sınır 86400 sn (24 saat)` |

Uyumlu yön çiftleri NORTH–SOUTH ve EAST–WEST'tir. Dik iki yön aynı anda yeşil yanamaz.

**Güvensiz geçiş kontrolü.** Bir yol yeşile geçerken ona dik bir yol hâlâ yeşil ya da sarıysa kavşakta çarpışma riski vardır. Arada `YELLOW` ve `ALL RED` olmalıdır. Hangi fazın hangisini izleyeceği IF dallarına, yani çalışma anındaki kuyruk değerlerine bağlıdır. Bu yüzden analiz programı **soyut olarak** yürütür: her yol için ışığın o noktada alabileceği renklerin *kümesi* tutulur.

- `PHASE`: listedeki yollar verilen renge, diğerleri kırmızıya geçer. Yeşilde, dik yolun kümesinde kırmızı dışında bir renk varsa hata verilir.
- `ALL RED`: bütün kümeler `{RED}` olur.
- `IF`: her dal aynı giriş durumuyla incelenir, çıkışlar birleştirilir (`∪`). ELSE yoksa giriş durumu da birleşime girer.
- `REPEAT n`: turun girişi, ilk giriş ile önceki turların çıkışının birleşimidir. Küme değişmeyene kadar tekrarlanır (sabit nokta). Renk kümeleri sonlu olduğu için en fazla birkaç turda biter.

Analiz **sağlamdır**: bir yolda bile güvensiz olabilecek geçiş reddedilir. Hata yalnızca bazı dallarda oluşuyorsa mesaja "(bazı dallarda)" eklenir. Aynı yöntemle en kötü durum süresi de hesaplanır (IF → en uzun dal, REPEAT → n × gövde) ve 24 saat sınırıyla karşılaştırılır.

### 7.2 Yürütücü ve simülasyon modeli

- Yürütücü (`executor.ts`) ağacı gezen bir **generator**'dür. Her deyim için bir olay üretir: faz, ALL RED, IF kararı, REPEAT turu, hata, bitiş.
- **Varışlar** `RATE` değerine göre (araç/dakika, verilmezse 5) rastgele oluşur. Rastgelelik sabit bir tohumla (seed) üretilir, bu yüzden aynı program her çalıştırmada aynı sonucu verir.
- Yeşil yanan yoldan **2 saniyede 1 araç** geçer. Fazda adı geçmeyen yollar kırmızıdır.
- `IF` koşulu simülasyonun **o anki** kuyruk değerleriyle değerlendirilir. Yoğunluk değişince program farklı dala girebilir.
- **İkinci güvenlik katmanı:** Yürütücü de her yeşil fazdan önce dik yolların kırmızı olduğunu ve süre sınırını denetler. Anlamsal analiz bu durumları önceden reddettiği için normal akışta bu kontrol hiç tetiklenmez. Yalnızca çekirdeğin kendi içinde tutarlı kalması için vardır (`tests/runtime.test.ts` onu anlamsal analizi atlayarak dener).

![Zaman çizelgesi](img/v2_yogun-zaman-cizelgesi.svg)

*Şekil 7. v2_yogun.tl için zaman çizelgesi: her yolun ışık fazları ve kuyruk uzunlukları (arayüzden SVG olarak dışa aktarıldı).*

### 7.3 Hatalı program simülasyona geçmez

Derleyici hattı (`pipeline.ts → compile`) bir aşamada hata bulduğunda sonraki aşamaları hiç çalıştırmaz. Sözcük hatasında parse, sözdizimi hatasında anlamsal analiz yapılmaz. Çalıştırma dört ayrı yerden korunur:

1. `pipeline.ts`: `run()` ve `execute()`, derleme başarılı değilse `Hatalı program çalıştırılamaz` hatası fırlatır. Hem CLI hem arayüz çekirdeğe yalnızca bu dosya üzerinden erişir.
2. `cli/run.ts`: `--sim` yalnızca `c.ok` ise çalışır. Hatalı programda CLI 1 koduyla çıkar.
3. `ui/logic/run-replay.ts`: Derleme başarılı değilse oynatma boş üretilir (0 olay, 0 saniye).
4. Simülasyon ve zaman çizelgesi panelleri derleme başarısızsa yalnızca "Program derlenemediği için simülasyon çalıştırılmadı" mesajını gösterir.

Güvensiz geçiş ve süre sınırı derleme anında yakalandığı için (§7.1), **hatalı bir program hiçbir koşulda simülasyona geçmez**. Simülasyona geçen bir program da çalışırken hata vermez. Bunu `tests/guard.test.ts` doğrular:

- e1–e8 için `run` ve `execute` hata fırlatır, oynatma boştur (0 olay).
- Dört geçerli programdan **tek bir karakter silinerek üretilen her sürüm** derlenir. Derleme hata veriyorsa hiçbir çalıştırma yolu açılmaz. Derlemeden geçiyorsa çalışırken hata vermez.
- **800 rastgele program** üç farklı seed ile çalıştırılır. Bunların bir kısmında dik yollar arasında güvensiz geçişler bilerek üretilir. Derlemeden geçen hiçbir program çalışma zamanı hatası vermez, reddedilenlerin hiçbiri çalıştırılamaz.

Aynı davranışı başsız Chrome ile arayüzde de denedik: sekiz hatalı örnek ve sonradan yazılmış hatalı bir dosya için Çalıştırma sayfası "Çalışmadı" durumunda kaldı ve simülasyon göstermedi.

---

## 8. Test programları

*Sorumlu: ortak (her kişi kendi modülünün testlerini yazdı)*

`src/examples/` altında 6 geçerli ve 8 hatalı program vardır. Sekiz hatalı program üç derleme aşamasını kapsar: sözcük (e3), sözdizimi (e1, e2, e4), anlamsal (e5, e6, e7, e8). Hiçbiri simülasyona geçmez. Her programın kaynağı, beklenen çıktısı ve **gerçek CLI çıktısı** [Ek C](ekler/C-test-programlari.md)'dedir. Aynı beklentiler `tests/examples.test.ts` içinde otomatik olarak da denetlenir (`npm test`, toplam 139 test).

### 8.1 Geçerli programlar

| # | Dosya | İçerik | Beklenen | Gerçek | Parse tree |
|---|---|---|---|---|---|
| 1 | `v1_basit.tl` | Duyurudaki program biçimi, RATE yok | IF yanlış → ELSE, N+S 15 sn yeşil | ✓ aynı | [sade](img/v1_basit-parse-tree-sade.svg) · [tam](img/v1_basit-parse-tree.svg) |
| 2 | `v2_yogun.tl` | K-G ekseninde yüksek varış | IF dalı → N+S 30 sn yeşil | ✓ aynı | [sade](img/v2_yogun-parse-tree-sade.svg) · [tam](img/v2_yogun-parse-tree.svg) |
| 3 | `v3_dort_yol.tl` | 4 yol, N+S ve E+W birlikte, REPEAT 2 | Çakışma yok, 2 tur, 4 yeşil faz | ✓ aynı | [sade](img/v3_dort_yol-parse-tree-sade.svg) · [tam](img/v3_dort_yol-parse-tree.svg) |
| 4 | `v4_ic_ice_if.tl` | İç içe IF/ELSE, AND/OR, parantez | AND önceliği: dış IF then, iç IF else → 25 sn | ✓ aynı | [sade](img/v4_ic_ice_if-parse-tree-sade.svg) · [tam](img/v4_ic_ice_if-parse-tree.svg) |
| 5 | `v5_else_if.tl` | ELSE IF zinciri | 2. koşul doğru → N+S 35 sn yeşil | ✓ aynı | [sade](img/v5_else_if-parse-tree-sade.svg) · [tam](img/v5_else_if-parse-tree.svg) |
| 6 | `v6_repeat.tl` | REPEAT 4 içinde 6 deyim | 4 tur, 8 yeşil faz | ✓ aynı | [sade](img/v6_repeat-parse-tree-sade.svg) · [tam](img/v6_repeat-parse-tree.svg) |

Ağaç görüntüleri arayüzdeki Parse Tree sayfasının **SVG / PNG** düğmeleriyle alındı. Word'e eklemek için aynı adlı `.png` dosyaları da `img/` klasöründedir (sade görünüm). Tam CST'nin PNG'si çok büyük olduğu için yalnızca SVG olarak tutuldu, gerekirse arayüzden tek tıkla alınabilir.

Örnek: v4'teki koşul önceliği. `IF 1 == 1 OR QUEUE NORTH > 3 AND QUEUE EAST > 1000` koşulu, gramerdeki katmanlar sayesinde `1 == 1 OR (… AND …)` diye ayrıştırılır ve doğrudur. Öncelik yanlış uygulansaydı `(1 == 1 OR …) AND QUEUE EAST > 1000` olur ve yanlış çıkardı. Simülasyonda dış IF'in then dalına girilmesi önceliğin doğru uygulandığını gösterir.

![v4 parse tree (sade)](img/v4_ic_ice_if-parse-tree-sade.svg)

*Şekil 8. v4_ic_ice_if.tl, sade görünüm. `cond → cond OR and_cond` düğümünde `AND`, `OR`'un sağ alt ağacında kalır.*

### 8.2 Hatalı programlar

| # | Dosya | Hata | Beklenen | Gerçek hata mesajı | Sonuç |
|---|---|---|---|---|---|
| 7 | `e1_noktali_virgul.tl` | 6. satırda `;` eksik | Sözdizimi: `';' bekleniyordu` | `Satır 7, sütun 3: ';' bekleniyordu, 'PHASE' bulundu` | ✓ |
| 8 | `e2_eksik_blok.tl` | IF bloğunun `}`'i eksik | Sözdizimi: `'}' bekleniyordu, dosya sonu bulundu` | `Satır 11, sütun 1: '}' bekleniyordu, dosya sonu bulundu (beklenenler: '}', 'PHASE', 'ALL', 'IF', 'ELSE', 'REPEAT')` | ✓ |
| 9 | `e3_gecersiz_karakter.tl` | `@` karakteri | Sözcük hatası | `Satır 3, sütun 14: geçersiz karakter '@'` | ✓ |
| 10 | `e4_yanlis_kelime.tl` | `PHSE` yazım hatası | Sözdizimi: `ID` beklenmiyordu | `Satır 4, sütun 3: ID 'PHSE' beklenmiyordu (beklenenler: 'ROAD', 'PHASE', 'ALL', 'IF', 'REPEAT'); 'PHASE' mi demek istediniz?` | ✓ |
| 11 | `e5_negatif_sure.tl` | `GREEN -5` | Anlamsal: süre pozitif olmalı | `Satır 4: süre pozitif olmalı, -5 verildi` | ✓ |
| 12 | `e6_tanimsiz_yol.tl` | `PHASE WEST`, WEST tanımsız | Anlamsal hata | `Satır 5: WEST yolu tanımlanmadı (ROAD WEST; ekleyin)` | ✓ |
| 13 | `e7_catisan_yesil.tl` | `PHASE NORTH, EAST GREEN 20` | Anlamsal: dik yollar | `Satır 5: NORTH ve EAST aynı anda yeşil olamaz (dik yollar)` | ✓ |
| 14 | `e8_gecis_cakismasi.tl` | Sarı/ALL RED olmadan N → E | Anlamsal: güvensiz geçiş, simülasyon başlamaz | `Satır 6: NORTH hâlâ yeşilken EAST yeşile geçemez (araya YELLOW ve ALL RED ekleyin)` | ✓ |

Her hatalı programın arayüzdeki görüntüsü (kırmızı aşama başlığı, hata bandı, editörde işaretli satır): [e1](img/hata-e1.png) · [e2](img/hata-e2.png) · [e3](img/hata-e3.png) · [e4](img/hata-e4.png) · [e5](img/hata-e5.png) · [e6](img/hata-e6.png) · [e7](img/hata-e7.png) · [e8](img/hata-e8.png).

![e1 arayüzde](img/hata-e1.png)

*Şekil 9. e1: Sözdizimi analizi başlığı kırmızı, sonraki iki aşama "Çalışmadı". İzin son satırı `ACTION[48, PHASE]` hücresinin boş olduğunu gösterir.*

---

## 9. Çalıştırma yöntemi

*Sorumlu: Kişi 3*

**Gereksinimler:** Node.js 22.12 veya üstü (npm ile birlikte gelir) ve güncel bir tarayıcı. Başka bir kurulum gerekmez.

```bash
git clone https://github.com/SelamiKolcu10/trafik-isigi-dsl.git
cd trafik-isigi-dsl
npm install          # bağımlılıklar (bir kez)
npm run dev          # arayüz → http://localhost:5173
npm test             # 139 otomatik test
```

Bu adımları teslimden önce sıfırdan denedik: depo GitHub'dan (yukarıdaki adres) Windows'ta boş bir klasöre `git clone` ile klonlandı (satır sonları CRLF'ye çevrilmiş haliyle). `npm install`, `npm test` (139 test), `npm run build` ve `npm run dev` sorunsuz çalıştı. Sayfa başsız Chrome'da konsol hatası vermeden açıldı ve aşağıdaki denetimlerin hepsi o klon üzerinde yapıldı.

**Arayüz:** Üstte derlemenin dört aşaması tıklanabilir başlıklar olarak durur: *1 Sözcük analizi → 2 Sözdizimi analizi → 3 Anlamsal analiz → 4 Çalıştırma*. Her aşama sayfasında solda kaynak kod, sağda o aşamanın çıktısı vardır. Sözdizimi sayfasının alt sekmeleri teori sırasını izler: Gramer › LR(1) otomatı › Tablo › İz › Ağaç. Adım çubuğu (`⏮ ◀ ▶ ▶ ⏭`, hız) açık aşamayı adım adım oynatır. "Neden böyle?" çekmecesi o anki adımı Türkçe açıklar.

**Yeni bir `.tl` dosyası çalıştırmak (kaynak koda dokunmadan):** Kaynak kod başlığındaki **Dosya aç** düğmesiyle bilgisayardaki herhangi bir `.tl` dosyası seçilir. Dört aşama hemen yeniden çalışır. Editörde yazarak da değişiklik yapılabilir, **Kaydet** dosyayı geri indirir. Bunu örnekler klasöründe olmayan, sonradan yazılmış bir programla denedik (Şekil 10).

![Sonradan yazılmış bir dosyanın çalıştırılması](img/ui-kendi-dosya-calistirma.png)

*Şekil 10. Dosya aç ile yüklenen `kendi_programim.tl` (4 yol, REPEAT, parantezli AND/OR koşulu): dört aşama başarılı, simülasyon bitti.*

**Komut satırı:**

```bash
npx tsx cli/run.ts <dosya.tl> --tokens --trace --tree --sem --sim   # ya da --all
npx tsx cli/run.ts --grammar --first-follow --table=md              # dosya gerekmez
npx tsx cli/rapor-ekleri.ts                                          # bu raporun eklerini üretir
```

---

## 10. Görev dağılımı

*Sorumlu: ortak*

| Kişi | Teknik sorumluluk | Arayüzdeki payı | Rapordaki bölümü |
|---|---|---|---|
| **Kişi 1 – Dil ve Scanner** ([Ad Soyad]) | Token tasarımı, BNF gramer, DFA ve lexer, sözcük hataları | Editör, Gramer ve Scanner panelleri | 1, 2, 3, 4 |
| **Kişi 2 – LR(1) motoru** ([Ad Soyad]) | FIRST/FOLLOW, closure/goto, item set'ler, ACTION/GOTO, çakışma tespiti, parser sürücüsü, ağacın kurulması, sözdizimi hataları | Otomat, Tablo ve İz panelleri | 5 |
| **Kişi 3 – Ağaç, anlam ve çalıştırma** ([Ad Soyad]) | Parse tree görselleştirme, anlamsal analiz, yürütücü, simülasyon | Parse Tree, Anlamsal, Simülasyon ve Zaman çizelgesi panelleri | 6, 7, 9 |

**Ortak işler:** Gramer birlikte donduruldu (§3; değişirse tablo, testler ve rapor da değişir). Herkes kendi modülünün testlerini yazdı. Test programları (§8) ve raporun dil/biçim birleştirmesi ortak yapıldı.

---

## Ekler

| Ek | İçerik | Nasıl üretildi |
|---|---|---|
| [A](ekler/A-item-setler.md) | 114 kanonik LR(1) item set'inin tam listesi, geçişleri ve reduce eylemleri | `npx tsx cli/rapor-ekleri.ts` |
| [B](ekler/lr1-tablo.md) | Tam ACTION/GOTO tablosu (Markdown; [CSV](ekler/lr1-tablo.csv)) | Arayüz › Sözdizimi › Tablo › CSV / Markdown |
| [C](ekler/C-test-programlari.md) | 14 test programı: kaynak, beklenen çıktı, gerçek CLI çıktısı | `npx tsx cli/rapor-ekleri.ts` |
| [D](ekler/D-cakisma-deneyi.md) | Parantezsiz IF varyantında çakışma deneyi, matched/unmatched çözümü | `npx tsx cli/rapor-ekleri.ts` |
| [img/](img/) | Parse tree'ler (sade/tam), DFA, LR(1) otomatı, zaman çizelgesi, arayüz görüntüleri | Arayüzdeki SVG / PNG düğmeleri |
