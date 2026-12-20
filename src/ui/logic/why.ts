/**
 * Sunum anlatımı (saf TS veri): her görünüm ne gösteriyor, neden böyle yaptık, sık sorulan sorular.
 * Metinlerde `ters tırnak` arası kod olarak gösterilir. Sayılar çekirdekle aynı olmalı (testler denetler).
 */
import type { ViewId } from './pages';

export interface WhyQA {
  q: string;
  a: string;
}

export interface WhyEntry {
  /** Bu görünüm ne gösteriyor? */
  what: string;
  /** Neden böyle yaptık? (madde madde gerekçeler) */
  why: string[];
  /** Sık sorulan sorular ve kısa cevapları. */
  qa: WhyQA[];
  /** İlgili kaynak dosyalar. */
  code: string[];
}

export const WHY: Readonly<Record<ViewId, WhyEntry>> = {
  editor: {
    what: 'Trafik ışığı programını yazdığımız yer; her aşama sayfasının solunda aynı yerde durur. Yazmayı bırakınca bütün hat (tarama → ayrıştırma → anlamsal → çalıştırma) baştan çalışır, hatalar satırın altında çizilir.',
    why: [
      'Dili biz tasarladık: bir kavşağı tarif etmek için `ROAD` (yol), `PHASE` (faz), `ALL RED`, `IF` ve `REPEAT` yeterli.',
      'Bloklar her zaman `{ }` ile yazılır. Böylece "askıda else" (dangling else) belirsizliği gramerde baştan yok, tabloda 0 çakışma var.',
      'Her tuşta değil, yazma 250 ms durunca derleniyor (debounce): gereksiz iş yapılmıyor, arayüz takılmıyor.',
      'Adım çubuğu hangi aşamadaysa editörde o adımın karakteri, token\'ı ya da deyimi vurgulanır; kodla tablo/ağaç arasındaki bağ görünür kalır.',
    ],
    qa: [
      {
        q: 'Dilin anahtar kelimeleri neden büyük harf?',
        a: 'Okunurluk ve tarayıcının sadeliği için. Kelime önce ad olarak okunur, sonra ayrılmış kelime tablosunda aranır. Büyük harf, kullanıcının verdiği adlardan (kavşak adı gibi) kolayca ayrılır.',
      },
      {
        q: 'Neden süslü parantez zorunlu?',
        a: '`IF c IF c s ELSE s` yazımında ELSE\'in hangi IF\'e ait olduğu belirsizdir (dangling else). Parantezsiz bir gramer denediğimizde tablo üreteci gerçekten shift/reduce çakışması buldu (`variants.ts`). `{ }` zorunlu olunca belirsizlik ortadan kalkıyor.',
      },
      {
        q: 'Örnek programlar neyi gösteriyor?',
        a: '`valid/` altındaki v1–v6 farklı dil özelliklerini (iç içe IF, ELSE IF, REPEAT, AND/OR önceliği) gösterir. `invalid/` altındaki e1–e8 her hata türünden örnek içerir: sözcük (e3), sözdizimi (e1, e2, e4) ve anlamsal (e5–e8). Hiçbiri simülasyona geçmez.',
      },
    ],
    code: ['src/ui/panels/EditorPanel.tsx', 'src/examples/'],
  },
  errors: {
    what: 'Dört aşamanın hataları: sözcük (Lexical), sözdizimi (Syntax), anlamsal (Semantic) ve çalışma zamanı (Runtime). Hata, o aşamanın sayfasında üstteki kırmızı bantta görünür; "Kodda göster" soldaki kodda o konuma götürür.',
    why: [
      'Mesajlar Türkçe ve `Satır L, sütun C: …` biçiminde; konum, hatayı doğuran token\'dan gelir.',
      'Sözcük hatalarında tarama durmaz (hatalı karakter atlanır), böylece birden fazla sözcük hatası birlikte görünür.',
      'Sözdizimi hatasında ilk hatada durulur. Beklenen token listesi tablodan üretilir: o durumun ACTION satırındaki dolu sütunlar.',
      'Anlamsal analiz ilk hatada durmaz; bütün kontrolleri yapıp hataları satır sırasına göre dizer.',
    ],
    qa: [
      {
        q: 'Hata mesajındaki "beklenen" token\'ları nereden biliyorsunuz?',
        a: 'Parser hata anında bir durumdadır. O durumun ACTION satırında boş olmayan her sütun, o noktada kabul edilebilecek bir token\'dır (`expectedTerminals`).',
      },
      {
        q: 'Neden ilk sözdizimi hatasında duruyorsunuz?',
        a: 'Hata kurtarma (panik modu) projede opsiyoneldi. Tek ve doğru bir mesaj, ardı ardına gelen yanıltıcı hatalardan daha faydalı. Sözcük hatalarında ise karakteri atlayıp devam etmek güvenli olduğu için devam ediyoruz.',
      },
      {
        q: 'Çalışma zamanı hatası olabilir mi?',
        a: 'Derlemeden geçen bir programda hayır. Dik yol hâlâ yeşil ya da sarıyken başka bir yolun yeşile geçmesi (e8) ve 24 saatlik süre sınırı anlamsal analizde, bütün IF dalları ve REPEAT turları düşünülerek önceden denetlenir. Yürütücüdeki aynı kontroller yalnızca ikinci bir güvenlik katmanıdır.',
      },
    ],
    code: ['src/core/errors.ts', 'src/core/parser/errors.ts', 'src/core/lr1/table.ts'],
  },
  dfa: {
    what: 'Kaynak kodu karakter karakter okuyan deterministik sonlu otomat (DFA). Her adımda bir karakter okunur ve bir durumdan diğerine geçilir; kabul eden bir durumda takılınca token üretilir.',
    why: [
      'Tarayıcı elle yazıldı ve bir tabloyla çalışıyor: `DELTA[durum][karakter sınıfı] = sonraki durum`. Diyagram da aynı tablodan çiziliyor, yani çizim ile kod hiçbir zaman ayrışmıyor.',
      'Karakterler önce sınıflara ayrılır (harf, rakam, boşluk…). Tablo 11 durum × 12 sınıf kalıyor; her karakter için ayrı sütun gerekmiyor.',
      'En uzun eşleşme (maximal munch): geçiş kalmayana kadar okunur. `PHASE1` tek bir ad, `>=` tek bir token\'dır.',
      'Anahtar kelimeler için ayrı durumlar yok: kelime `IN_ID` durumunda okunur, bitince ayrılmış kelime tablosunda (`RESERVED`) aranır. Otomat küçük kalır.',
      'Token\'ı bitiren karakter tüketilmez, `START`\'tan yeniden okunur (geri bırakma). Diyagramda bu kesikli çizgiyle gösterilir.',
    ],
    qa: [
      {
        q: 'Neden düzenli ifade (regex) kullanmadınız?',
        a: 'Tarayıcının bizim kodumuz olması gerekiyordu. Ayrıca DFA\'yı adım adım göstermek için her geçişin kaydı (`ScanStep`) lazım; regex bu ara adımları vermez.',
      },
      {
        q: '`>` okununca neden hemen token üretilmiyor?',
        a: 'Arkasından `=` gelebilir. `GT` durumunda bir karakter daha bakılır: `=` gelirse `>=`, gelmezse `>` token\'ı üretilir ve gelen karakter geri bırakılır.',
      },
      {
        q: 'Anahtar kelimeyi addan (ID) nasıl ayırıyorsunuz?',
        a: 'İkisi de aynı yoldan (`IN_ID`) okunur. Kelime bitince ayrılmış kelime tablosuna bakılır: varsa türü kelimenin kendisi (`PHASE`), yoksa `ID` olur.',
      },
      {
        q: 'Yorumlar ne oluyor?',
        a: '`//` ile `COMMENT` durumuna girilir, satır sonuna kadar okunan her şey atlanır ve token üretilmez.',
      },
    ],
    code: ['src/core/lexer/dfa.ts', 'src/core/lexer/lexer.ts'],
  },
  tokens: {
    what: 'Tarayıcının çıktısı: her token\'ın türü, kaynaktaki metni (lexeme), satır ve sütunu, kategorisi. Liste her zaman `$` (girdi sonu) ile biter.',
    why: [
      'Terminal adı = token türü (`PHASE`, `ID`, `NUMBER`, `>=`). Parser tabloya doğrudan token türüyle bakar, arada dönüşüm yok.',
      'Her token konumunu (satır, sütun, offset) taşır. Hata mesajları ve editördeki vurgu buradan gelir.',
      'Sona `$` eklenir: parser girdinin bittiğini bu işaretten anlar; kabul (accept) yalnızca `$` görülünce olur.',
      'Boşluk ve yorumlar token olmaz; parser yalnızca anlamlı birimleri görür.',
    ],
    qa: [
      {
        q: 'Token ile lexeme arasındaki fark ne?',
        a: 'Lexeme kaynaktaki metindir (`main`, `30`); token onun türüdür (`ID`, `NUMBER`). `PHASE` gibi anahtar kelimelerde ikisi aynıdır.',
      },
      {
        q: '`$` neden var?',
        a: 'Girdi sonunu belirten özel terminal. Artırılmış başlangıç öğesi `[S\' → ·program, $]` bu işaretle başlar; parser yalnızca `$` görünce kabul eder.',
      },
      {
        q: 'Negatif sayıları nasıl okuyorsunuz?',
        a: '`-` ayrı bir token, sayı ayrı bir token. `- 5` yazımını gramer birleştirir (`duration → - NUMBER`), negatif süreyi anlamsal analiz yakalar. Böylece hata doğru katmanda ve anlaşılır bir mesajla verilir.',
      },
    ],
    code: ['src/core/lexer/tokens.ts', 'src/core/lexer/lexer.ts'],
  },
  grammar: {
    what: 'Dilin numaralı BNF kuralları (0. kural `S\' → program` dahil 44 kural) ve her ara sembol (nonterminal) için FIRST ve FOLLOW kümeleri.',
    why: [
      'Gramer veri olarak tutuluyor (`TRAFFIC_RULES`). Tablo üreteci herhangi bir gramerle çalışır; gramer değişirse tablo kendiliğinden yeniden üretilir.',
      'Artırılmış kural `S\' → program` eklendi: parser\'ın ne zaman bitireceğini tek bir öğeyle (`[S\' → program ·, $]`) belirlemek için.',
      'Listeler sol özyinelemeli (`stmt_list → stmt_list stmt`): LR parser\'da yığın şişmez, her deyimden sonra hemen indirgenir.',
      'Öncelik gramerin katmanlarıyla verildi: `cond` (OR) → `and_cond` (AND) → `rel`. AND, OR\'dan sıkı bağlar; ayrı bir öncelik tablosuna gerek kalmaz.',
      'FIRST kümeleri closure adımında ileri bakış sembollerini hesaplamak için gerekli. FOLLOW kanonik LR(1)\'de kullanılmaz; SLR ile karşılaştırma ve rapor için gösteriliyor.',
    ],
    qa: [
      {
        q: 'FOLLOW kümesini nerede kullanıyorsunuz?',
        a: 'Tabloda kullanmıyoruz: LR(1)\'de reduce, öğenin kendi ileri bakış sembolüne göre yazılır. FOLLOW, SLR\'nin kullandığı daha kaba kümedir; farkı göstermek için listeliyoruz.',
      },
      {
        q: 'Sol özyineleme sorun değil mi?',
        a: 'Yukarıdan aşağı (LL) ayrıştırıcılar için sorun, LR için değil. LR\'de sol özyineleme yığını kısa tutar; sağ özyineleme tüm listeyi yığında biriktirirdi.',
      },
      {
        q: 'AND/OR önceliği nasıl sağlanıyor?',
        a: 'Gramer katmanlıdır: `cond → cond OR and_cond`, `and_cond → and_cond AND rel`. AND daha alt katmanda olduğu için önce indirgenir. v4 örneği bunu sınar.',
      },
      {
        q: 'FIRST kümesi nasıl hesaplanıyor?',
        a: 'Sabit nokta yinelemesiyle: hiçbir küme değişmeyene kadar bütün kurallar tekrar tekrar gezilir. `A → X1 X2 …` kuralında FIRST(X1) eklenir; X1 boş türetilebiliyorsa (nullable) X2\'ye geçilir, ve böyle devam eder.',
      },
    ],
    code: ['src/core/grammar/grammar.ts', 'src/core/grammar/first-follow.ts'],
  },
  automaton: {
    what: 'Kanonik LR(1) öğe kümeleri (item set\'ler): 114 durum. Her durum parser\'ın "şu ana kadar ne gördüm, sırada ne bekliyorum" bilgisidir. Oklar goto geçişleridir.',
    why: [
      'Öğe = `[A → α · β, a]`: nokta kuralın ne kadarının okunduğunu, `a` ise kural bitince sırada hangi token\'ın gelebileceğini (ileri bakış, lookahead) gösterir.',
      'closure: noktanın önünde bir ara sembol `B` varsa, `B`\'nin bütün kuralları da durumun içine eklenir; ileri bakışları FIRST(βa)\'dan gelir.',
      'goto(I, X): noktası `X`\'in önünde olan öğelerde nokta bir adım kaydırılır, sonra closure alınır. `I0 = closure([S\' → ·program, $])`\'dan başlanıp yeni durum çıkmayana kadar (BFS) devam edilir.',
      'Kanonik LR(1) seçtik: LALR aynı çekirdekli durumları birleştirir (bizde 77 durum olurdu) ve reduce/reduce çakışması doğurabilir. LR(1) tek ileri bakışlı en güçlü yöntem; bu gramerde 0 çakışma.',
      'Durum numaraları keşif sırasıyla verilir; her çalıştırmada aynı numaralar çıkar, rapor ile ekran tutarlı kalır.',
    ],
    qa: [
      {
        q: 'LR(0), SLR, LALR ve LR(1) arasındaki fark ne?',
        a: 'LR(0) hiç ileri bakmaz. SLR reduce kararını FOLLOW kümesiyle verir. LALR, LR(1) durumlarını çekirdeklerine göre birleştirir. Kanonik LR(1) ise her öğede kesin ileri bakış taşır. Bizde 114 LR(1) durumu var; LALR olsaydı 77 olurdu.',
      },
      {
        q: 'closure\'da ileri bakış neden FIRST(βa)?',
        a: '`B` bittikten sonra `β` gelecek; `β` boş olabiliyorsa ondan sonra `a` gelir. Yani `B` bitince görülebilecek ilk token FIRST(βa) içindedir.',
      },
      {
        q: 'Neden bu kadar çok durum var?',
        a: 'Aynı çekirdek, farklı ileri bakışlarla ayrı durumlar oluşturur. Bedeli daha büyük tablo; kazancı kesin karar ve çakışmasızlık.',
      },
      {
        q: 'Çekirdek (kernel) öğe nedir?',
        a: 'Bir duruma goto ile taşınan öğeler (ve başlangıç öğesi). Durumun geri kalanı bunlardan closure ile türetilir. Panelde ayrı gösterilir.',
      },
    ],
    code: ['src/core/lr1/item.ts', 'src/core/lr1/closure-goto.ts', 'src/core/lr1/automaton.ts'],
  },
  table: {
    what: 'ACTION (terminal sütunları) ve GOTO (ara sembol sütunları) tablosu. Parser her adımda yalnızca bu tabloya bakar: `sN` = kaydır ve N\'ye git, `rK` = K. kuralla indirge, `acc` = kabul.',
    why: [
      'Tablo uygulama açılırken gramerden üretiliyor (`buildTable`); tek bir hücre bile elle yazılmadı.',
      'Terminal geçişi → shift; tamamlanmış öğe `[A → α ·, a]` → `a` sütununa reduce; `[S\' → program ·, $]` → accept; ara sembol geçişi → GOTO.',
      'Aynı hücreye iki eylem düşerse çakışma kaydedilir ve kırmızıyla gösterilir. Bu gramerde 0 çakışma var: dil belirsiz değil.',
      'Boş hücre = sözdizimi hatası. Hata mesajındaki beklenen token\'lar o satırın dolu sütunlarıdır.',
      'CSV / Markdown dışa aktarma ile tablo rapora elle kopyalanmadan girer.',
    ],
    qa: [
      {
        q: 'Çakışma çıksaydı ne yapardınız?',
        a: 'shift/reduce\'ta shift, reduce/reduce\'ta küçük numaralı kural seçilir ve çakışma listelenir (yacc\'ın varsayılanı da budur). Parantezsiz IF varyantında gerçekten shift/reduce çakışması çıkıyor; asıl gramerde `{ }` zorunlu olduğu için çıkmıyor.',
      },
      {
        q: 'GOTO tablosu ne zaman kullanılıyor?',
        a: 'Yalnızca reduce\'tan sonra: kuralın sembolleri yığından çıkınca tepede kalan durum ile yeni ara sembolün kesiştiği hücre, gidilecek durumu verir.',
      },
      {
        q: 'Satır başlığına tıklayınca ne oluyor?',
        a: 'O durumun öğe kümesi LR(1) otomatı görünümünde açılır; hücrenin neden o eylemi içerdiği öğelerden görülebilir.',
      },
    ],
    code: ['src/core/lr1/table.ts', 'src/core/grammar/variants.ts'],
  },
  trace: {
    what: 'Parser\'ın her adımı: yığın (durumlar ve semboller), kalan girdi ve yapılan eylem. Adım çubuğuyla satır satır ilerlenir.',
    why: [
      'Sürücü tek bir döngüden ibaret: tepedeki durum `s`, sıradaki token `a` → `ACTION[s, a]`\'ya bak, ne diyorsa onu yap. Bütün bilgi tabloda; sürücü gramerden habersiz.',
      'Yığında durumlar ve semboller birlikte tutulur (`0 INTERSECTION 2 ID 4 …`). Karar için durum yeterli, semboller okunurluk ve ağaç için.',
      'Her adım bir kayıt (`ParseStep`) üretir; arayüz bu kayıtları oynatır. İleri/geri gitmek için parser\'ı yeniden çalıştırmaya gerek yok.',
      'Reduce\'tan sonra kullanılan GOTO hücresi de kaydedilir; tabloda iki hücre birden vurgulanır.',
    ],
    qa: [
      {
        q: 'Shift ve reduce nedir?',
        a: 'Shift (kaydırma): sıradaki token\'ı yığına it, tablodaki duruma geç. Reduce (indirgeme): yığının tepesi bir kuralın sağ tarafıyla aynıysa, o sembolleri çıkarıp yerine kuralın sol tarafını koy.',
      },
      {
        q: 'Parser ne zaman durur?',
        a: 'ACTION hücresi `acc` ise başarıyla, boşsa sözdizimi hatasıyla.',
      },
      {
        q: 'Adım sayısı neye bağlı?',
        a: 'Her token için bir shift, ağaçtaki her iç düğüm için bir reduce ve en sonda bir accept. Yani adım sayısı = token sayısı + iç düğüm sayısı + 1.',
      },
    ],
    code: ['src/core/parser/lr1-parser.ts', 'src/core/parser/trace-format.ts'],
  },
  tree: {
    what: 'Somut ayrıştırma ağacı (CST). Her iç düğümün altında hangi kuraldan geldiği (P16 gibi) yazar. Adım adım oynatınca ağaç aşağıdan yukarı büyür.',
    why: [
      'Ağaç parser\'ın kendisinden çıkar: shift\'te yaprak oluşur; reduce k\'da yığındaki |β| düğüm, yeni ebeveyn düğümün çocukları olur. Bu yüzden ağaç aşağıdan yukarı büyür.',
      'Soyut ağaç (AST) yerine somut ağaç (CST) seçtik: gramerdeki her kural ağaçta görünür ve kural numarasıyla doğrulanabilir.',
      '"Sade" görünüm yalnızca gösterim: noktalama yaprakları gizlenir, tek çocuklu zincirler birleşir (`stmt › phase_stmt`). Asıl ağaç değişmez.',
      'Her düğüm kaynaktaki aralığını (span) taşır; düğüme tıklayınca ilgili kod bilgisi görünür.',
      'Anlamsal analiz ve çalıştırma doğrudan bu ağaç üzerinde gezinir; ayrı bir ağaç üretmedik.',
    ],
    qa: [
      {
        q: 'CST ile AST arasındaki fark ne?',
        a: 'CST gramerin her adımını içerir (noktalama, zincir kurallar). AST yalnızca anlamı taşır. Biz CST\'yi gösteriyoruz; "Sade" anahtarı AST\'ye yakın bir görüntü verir.',
      },
      {
        q: 'Ağaç neden aşağıdan yukarı büyüyor?',
        a: 'LR aşağıdan yukarı (bottom-up) bir yöntem: önce yapraklar (token\'lar) gelir, reduce ile üst düğümler kurulur. Kök (`program`) en son, kabulden hemen önce oluşur.',
      },
      {
        q: 'Ağaç neden sola yatık ve derin?',
        a: 'Listeler sol özyinelemeli: `stmt_list → stmt_list stmt`. Her yeni deyim, önceki listeyi sol çocuk olarak alır.',
      },
    ],
    code: ['src/core/parser/parse-tree.ts', 'src/core/parser/lr1-parser.ts', 'src/ui/logic/simplify-tree.ts'],
  },
  semantic: {
    what: 'Sözdizimi doğru olan programın anlamca da doğru olup olmadığı: sembol tablosu (tanımlı yollar) ve beş kontrol.',
    why: [
      'Bazı kurallar bağlamdan bağımsız gramerle ifade edilemez: "kullanılan yol önceden tanımlanmış olmalı" gibi. Bunlar ağaç gezilerek kontrol edilir.',
      'Önce bildirimler gezilir ve sembol tablosu kurulur (yön → satır, varış oranı). Sonra deyimler bu tabloya göre denetlenir.',
      'Dik yollar (kuzey-güney ekseni ile doğu-batı ekseni) aynı fazda yeşil olamaz. Aynı eksendekiler (`NORTH`–`SOUTH`) birlikte yeşil olabilir.',
      'Süre pozitif olmalı; gramer `- 5` yazımına bilerek izin veriyor ki hatayı anlamsal katmanda açık bir mesajla verelim.',
      '`REPEAT` sayısı 1–100 arasında: aşırı uzun simülasyonları engeller.',
    ],
    qa: [
      {
        q: 'Bu kontrolleri neden gramerde yapmadınız?',
        a: 'Bağlamdan bağımsız gramer "önce tanımla, sonra kullan" bilgisini taşıyamaz. Bunun için bir belleğe, yani sembol tablosuna ihtiyaç var.',
      },
      {
        q: 'Sembol tablosunda ne tutuluyor?',
        a: 'Her yön için: tanımlandığı satır, varış oranı (`RATE` yazılmamışsa 5 araç/dakika) ve ağaçtaki bildirim düğümü.',
      },
      {
        q: 'Hangi IF dalına girileceği bilinmeden güvensiz geçiş nasıl yakalanıyor?',
        a: 'Analiz programı soyut olarak yürütür: her yol için ışığın o noktada alabileceği renklerin kümesi tutulur. IF\'te iki dalın sonucu birleştirilir, REPEAT\'te turun sonu bir sonraki turun başına eklenir (küme değişmeyene kadar). Bir yol yeşile geçerken dik yol herhangi bir dalda kırmızı değilse hata verilir. Bu yüzden derlemeden geçen program hiçbir kuyruk değeriyle bu hataya düşmez. Aynı `PHASE` içinde dik yollar ise ayrı bir kontroldür (e7).',
      },
    ],
    code: ['src/core/semantic/analyzer.ts', 'src/core/semantic/symbol-table.ts'],
  },
  sim: {
    what: 'Derlenen program çalıştırılır: ışıklar programın dediği gibi yanar, araçlar gelir ve kuyrukta bekler. Bir adım = 1 saniye.',
    why: [
      'Yürütücü ağacı gezen bir generator (`function*`): her deyim için bir olay üretir; arayüz o anki deyimi kodda ve ağaçta vurgular.',
      '`IF` koşulu o anki kuyruk uzunluklarıyla değerlendirilir: yoğunluk değiştikçe program farklı dala girer (uyarlamalı sinyal).',
      'Model: her saniye her yola RATE/60 olasılıkla araç gelir; yeşil yoldan her 2 sn\'de 1 araç geçer; fazda adı geçmeyen yollar kırmızıdır.',
      'Rastgelelik sabit tohumlu (seed = 42): aynı program her seferinde aynı sonucu verir, testler tekrarlanabilir.',
      'Program bir kez çalıştırılıp her saniye kaydedilir; geri sarmak için yeniden çalıştırmaya gerek yok.',
    ],
    qa: [
      {
        q: 'Rastgelelik neden sabit tohumlu?',
        a: 'Gerçekçi bir trafik için varışlar rastgele olmalı, ama test ve sunumda aynı programın hep aynı sonucu vermesi gerekiyor. Tohumlu üreteç (mulberry32) ikisini birden sağlıyor.',
      },
      {
        q: 'Sarı ışıkta araç geçiyor mu?',
        a: 'Hayır, yalnızca yeşil araç geçirir. Sarı ve `ALL RED` kavşağı boşaltma aralığıdır.',
      },
      {
        q: 'Neden generator kullandınız?',
        a: 'Programı deyim deyim, istenen yerde durdurulabilir şekilde yürütmek için. Her `yield` bir olaydır. Aynı yürütücü hem arayüzde adım adım hem CLI\'da sonuna kadar çalışıyor.',
      },
    ],
    code: ['src/core/runtime/executor.ts', 'src/core/runtime/simulation.ts'],
  },
  timeline: {
    what: 'Her yolun ışık geçmişi (renkli şeritler), kuyruk uzunluğu grafiği ve sonuç raporu: gelen, geçen, bekleyen araç ve ortalama bekleme süresi.',
    why: [
      'Programın etkisini ölçmek için: farklı fazlama stratejileri ortalama bekleme süresiyle karşılaştırılabilir.',
      'Çizimler simülasyonun saniye kayıtlarından (`history`) üretilir; imleç adım çubuğuyla eşzamanlıdır.',
      'Ortalama bekleme = geçen araçların toplam bekleme süresi ÷ geçen araç sayısı.',
    ],
    qa: [
      {
        q: 'Kuyruk neden büyüyor?',
        a: 'Gelen araç sayısı, yeşil süresince geçirilebilecek araçtan (her 2 sn\'de 1) fazlaysa kuyruk birikir. `IF` ile yoğun yola daha uzun yeşil verilerek bu dengelenir.',
      },
      {
        q: 'Rapordaki "bekleyen" ne demek?',
        a: 'Simülasyon bittiği anda hâlâ kuyrukta olan araçlar.',
      },
    ],
    code: ['src/ui/panels/TimelinePanel.tsx', 'src/core/runtime/simulation.ts'],
  },
  glossary: {
    what: 'Kodda geçen İngilizce adların Türkçe karşılıkları, ne işe yaradıkları ve hangi dosyada oldukları. Kodu anlatırken buradan bakabilirsin.',
    why: [
      'Kod adlarını İngilizce bıraktık: derleyici kitaplarındaki terimlerle (closure, goto, shift, reduce, FIRST, FOLLOW) birebir aynı kalsın diye. Yorumlar ve hata mesajları Türkçe.',
      'Sözlükteki her adın belirtilen dosyada gerçekten geçtiğini bir test denetliyor; sözlük koddan kopmaz.',
    ],
    qa: [
      {
        q: 'Değişken adları neden İngilizce?',
        a: 'Derleyici literatürü İngilizce terimlerle yazılır; `closure`, `goto`, `lookahead` gibi adlar kitapla ve dersle birebir eşleşir. Karışmasın diye her adın Türkçesini bu sözlükte topladık.',
      },
    ],
    code: [],
  },
};

/** "Neden böyle?" çekmecesinin başındaki aşama özeti (girdi → çıktı, ne yapar, neden). */
export interface PipelineStage {
  group: 'scan' | 'parse' | 'semantic' | 'run';
  title: string;
  term: string;
  input: string;
  output: string;
  does: string;
  why: string;
}

export const PIPELINE: readonly PipelineStage[] = [
  {
    group: 'scan',
    title: 'Sözcük analizi',
    term: 'Scanner',
    input: 'karakterler',
    output: "token'lar",
    does: "Kaynak kodu karakter karakter okuyup PHASE, NORTH, 30, ; gibi token'lara böler.",
    why: 'Parser karakterlerle değil anlamlı birimlerle çalışsın; boşluk ve yorumlar burada elenir.',
  },
  {
    group: 'parse',
    title: 'Sözdizimi analizi',
    term: 'LR(1) Parser',
    input: "token'lar",
    output: 'ayrıştırma ağacı',
    does: "Token dizisinin gramere uyup uymadığını ACTION/GOTO tablosuyla denetler, uyuyorsa ağacı kurar.",
    why: 'Programın yapısını (hangi deyim hangi bloğun içinde) ortaya çıkarmak için; tablo gramerden otomatik üretilir.',
  },
  {
    group: 'semantic',
    title: 'Anlamsal analiz',
    term: 'Semantic',
    input: 'ağaç',
    output: 'sembol tablosu',
    does: 'Tanımsız yol, negatif süre, aynı fazda dik yolların yeşil yanması gibi anlam hatalarını bulur.',
    why: 'Bu kurallar gramerle ifade edilemez; tanımlı yolları hatırlayan bir tablo gerekir.',
  },
  {
    group: 'run',
    title: 'Çalıştırma',
    term: 'Simulation',
    input: 'ağaç + tablo',
    output: 'ışıklar, kuyruklar, rapor',
    does: 'Ağacı gezerek ışıkları yakar; araçlar gelir, yeşilde geçer, kuyruklar ve bekleme süreleri ölçülür.',
    why: 'Programın gerçekten işe yarayıp yaramadığını görmek için; IF koşulları o anki kuyruklarla değerlendirilir.',
  },
];

/** Bütün projeyi ilgilendiren kararlar (Sözlük sayfasının başında). */
export const GENERAL_WHY: readonly string[] = [
  'Her aşama yalnızca sonuç üretmiyor, adım adım bir kayıt (trace) da üretiyor. Arayüz bu kayıtları oynatıyor; ileri, geri ve oynat düğmeleri bu sayede her aşamada çalışıyor.',
  'Bir aşamada hata çıkarsa sonraki aşamaya geçilmez: bozuk token dizisi ayrıştırılamaz, ağaç yoksa anlamsal kontrol yapılamaz.',
  'Çekirdek (`src/core/`) saf TypeScript: React ya da tarayıcıya bağlı değil. Aynı kod hem arayüzde hem komut satırında (CLI) hem testlerde çalışıyor.',
];

/** Genel sorular (Sözlük sayfası). */
export const GENERAL_QA: readonly WhyQA[] = [
  {
    q: 'Neden hazır bir parser üreteci (ANTLR, yacc, Bison) kullanmadınız?',
    a: 'Dersin amacı bu adımları anlamak. Tarayıcı, FIRST/FOLLOW, closure/goto, ACTION/GOTO tablosu ve sürücü tamamen bizim kodumuz. Kütüphaneler yalnızca arayüzde (React, CodeMirror, d3-zoom) kullanıldı.',
  },
  {
    q: 'Neden LR(1)? LL(1) daha basit değil mi?',
    a: 'LL(1) sol özyinelemeyi kaldıramaz ve gramerin sol çarpanlara ayrılmasını ister; gramer okunmaz hâle gelir. LR(1) gramerimizi olduğu gibi kabul eder, tek ileri bakışla en güçlü yöntemdir ve bu gramerde 0 çakışma verir.',
  },
  {
    q: 'Tablo elle mi yazıldı?',
    a: 'Hayır. Uygulama açılırken gramerden üretilir: FIRST → closure/goto ile 114 durum → ACTION/GOTO. Gramerde bir kural değişirse tablo kendiliğinden değişir.',
  },
  {
    q: 'Neden TypeScript?',
    a: 'Çekirdek ve arayüz aynı dilde. Tipler (ör. `Action`, `ParseStep`) hataları derleme anında yakalıyor; aynı çekirdek hem tarayıcıda hem komut satırında çalışıyor.',
  },
  {
    q: 'Bir hata olunca derleyici ne yapıyor?',
    a: 'Hatanın çıktığı aşamada durur ve sonraki aşamaya geçmez. Mesaj Türkçe, satır ve sütunuyla verilir; Hata, aşamanın sayfasının üstündeki kırmızı bantta görünür; "Kodda göster" deyince soldaki kodda o konuma gidilir. Üst şeritte de o aşama kırmızı işaretlenir.',
  },
  {
    q: 'Doğru çalıştığını nasıl biliyorsunuz?',
    a: 'Vitest ile otomatik testler var: tarayıcı, FIRST/FOLLOW, 114 durum ve 0 çakışma, LALR 77 durum, parser, anlamsal kontroller, simülasyon ve her örnek program. `npm test` ile çalışır.',
  },
];
