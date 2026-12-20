/**
 * Kod sözlüğü (saf TS veri): koddaki İngilizce adların Türkçe karşılıkları.
 * `file` verilen her adın o dosyada gerçekten geçtiği testte denetlenir (sözlük koddan kopmasın).
 */

export interface GlossaryEntry {
  /** Koddaki ad (fonksiyonlarda sonunda `()`). */
  term: string;
  /** Türkçe karşılığı / okunuşu. */
  tr: string;
  /** Ne işe yarar? */
  desc: string;
  /** Tanımlandığı ya da kullanıldığı dosya (genel terimlerde yok). */
  file?: string;
}

export interface GlossaryGroup {
  title: string;
  entries: GlossaryEntry[];
}

const LEX = 'src/core/lexer/lexer.ts';
const DFA = 'src/core/lexer/dfa.ts';
const TOK = 'src/core/lexer/tokens.ts';
const GRAM = 'src/core/grammar/grammar.ts';
const FF = 'src/core/grammar/first-follow.ts';
const ITEM = 'src/core/lr1/item.ts';
const CG = 'src/core/lr1/closure-goto.ts';
const AUT = 'src/core/lr1/automaton.ts';
const TAB = 'src/core/lr1/table.ts';
const PAR = 'src/core/parser/lr1-parser.ts';
const TREE = 'src/core/parser/parse-tree.ts';
const SEM = 'src/core/semantic/analyzer.ts';
const SYM = 'src/core/semantic/symbol-table.ts';
const EXE = 'src/core/runtime/executor.ts';
const SIM = 'src/core/runtime/simulation.ts';
const STORE = 'src/ui/store.ts';

export const GLOSSARY: readonly GlossaryGroup[] = [
  {
    title: 'Derleyici terimleri',
    entries: [
      { term: 'token', tr: 'sözcük birimi', desc: 'Tarayıcının ürettiği anlamlı parça: türü (PHASE, ID, NUMBER…) ve metni olan birim.' },
      { term: 'lexeme', tr: 'sözcüğün metni', desc: "Token'ın kaynak koddaki karşılığı: 'main', '30', '>='." },
      { term: 'scanner / lexer', tr: 'tarayıcı / sözcük çözümleyici', desc: "Karakterleri token'lara bölen aşama." },
      { term: 'parser', tr: 'ayrıştırıcı / sözdizimi çözümleyici', desc: "Token dizisinin gramere uyup uymadığını denetleyip ağacı kuran aşama." },
      { term: 'DFA', tr: 'deterministik sonlu otomat', desc: 'Her durumda her karakter için en fazla bir geçişi olan otomat; tarayıcımız böyle çalışır.' },
      { term: 'maximal munch', tr: 'en uzun eşleşme', desc: "Geçiş kalmayana kadar okumaya devam etme kuralı: '>=' iki token değil, tek token." },
      { term: 'grammar / production', tr: 'gramer / üretim kuralı', desc: 'Dilin yapı kuralları. Her kuralın bir sol tarafı (lhs) ve sağ tarafı (rhs) vardır.' },
      { term: 'terminal / nonterminal', tr: 'uç sembol / ara sembol', desc: "Terminal = token türü (PHASE, ;). Nonterminal = kuralla açılan sembol (stmt, cond)." },
      { term: 'augmented grammar', tr: 'artırılmış gramer', desc: "Başa S' → program kuralı eklenmiş gramer; kabul anını tek öğeyle belirler." },
      { term: 'ε (epsilon)', tr: 'boş dizi', desc: 'Hiç sembol içermeyen sağ taraf.' },
      { term: 'nullable', tr: 'boş türetilebilir', desc: 'ε üretebilen sembol. Bu gramerde yok, ama FIRST hesabı genel yazıldı.' },
      { term: 'FIRST / FOLLOW', tr: 'ilk kümesi / izleyen kümesi', desc: 'FIRST(X): X ile başlayan dizilerin ilk token\'ları. FOLLOW(A): A\'dan hemen sonra gelebilecek token\'lar.' },
      { term: 'item', tr: 'öğe', desc: '[A → α · β, a]: kuralın ne kadarının okunduğu (nokta) ve ileri bakış sembolü.' },
      { term: 'lookahead', tr: 'ileri bakış sembolü', desc: 'Henüz tüketilmemiş sıradaki token; LR(1)\'deki "1" budur.' },
      { term: 'kernel item', tr: 'çekirdek öğe', desc: 'Duruma goto ile taşınan öğe; gerisi closure ile türetilir.' },
      { term: 'canonical collection', tr: 'kanonik öğe kümeleri', desc: 'Otomatın bütün durumları (bizde 114).' },
      { term: 'LALR', tr: 'birleştirilmiş LR', desc: 'Aynı çekirdekli LR(1) durumlarını birleştiren yöntem (bizde 77 durum olurdu).' },
      { term: 'shift', tr: 'kaydırma', desc: "Sıradaki token'ı yığına itip yeni duruma geçmek." },
      { term: 'reduce', tr: 'indirgeme', desc: 'Yığının tepesindeki kural sağ tarafını, kuralın sol tarafıyla değiştirmek.' },
      { term: 'accept', tr: 'kabul', desc: 'Girdi bitti ve program gramere uygun.' },
      { term: 'conflict (shift/reduce, reduce/reduce)', tr: 'çakışma', desc: 'Tablonun bir hücresine iki farklı eylem düşmesi. Bizde 0.' },
      { term: 'stack', tr: 'yığın', desc: 'Parser\'ın durum ve sembolleri tuttuğu son giren ilk çıkar yapı.' },
      { term: 'parse tree / CST', tr: 'somut ayrıştırma ağacı', desc: 'Gramerdeki her kuralın bir düğüm olduğu ağaç.' },
      { term: 'AST', tr: 'soyut sözdizimi ağacı', desc: 'Noktalama ve zincir kurallar atılmış, yalnızca anlamı taşıyan ağaç ("Sade" görünüme yakın).' },
      { term: 'span', tr: 'kaynak aralığı', desc: 'Düğümün kaynak kodda başladığı ve bittiği konum.' },
      { term: 'symbol table', tr: 'sembol tablosu', desc: 'Tanımlanan adların (bizde yolların) bilgisini tutan tablo.' },
      { term: 'dangling else', tr: 'askıda else', desc: "ELSE'in hangi IF'e ait olduğunun belirsiz olması. Zorunlu { } ile önlendi." },
      { term: 'trace', tr: 'iz / adım kaydı', desc: 'Bir aşamanın adım adım kaydı; arayüz bunu oynatır.' },
      { term: 'pipeline', tr: 'derleme hattı', desc: 'scan → parse → analyze → run zinciri.' },
      { term: 'runtime', tr: 'çalışma zamanı', desc: 'Programın derlendikten sonra yürütüldüğü an.' },
    ],
  },
  {
    title: 'Tarayıcı (lexer)',
    entries: [
      { term: 'scan()', tr: 'tara', desc: "Kaynak metni token listesine çevirir, her karakter için bir ScanStep kaydı üretir.", file: LEX },
      { term: 'ScanStep', tr: 'tarama adımı', desc: 'Bir DFA geçişinin kaydı: hangi karakter, hangi durumdan hangisine.', file: LEX },
      { term: 'fromState / toState', tr: 'çıkılan durum / girilen durum', desc: 'Geçişin iki ucu.', file: LEX },
      { term: 'consumed', tr: 'tüketildi mi', desc: 'false ise karakter geri bırakıldı, START\'tan yeniden okunacak.', file: LEX },
      { term: 'emitted', tr: 'üretilen token', desc: 'Bu adımda token tamamlandıysa o token.', file: LEX },
      { term: 'emit()', tr: 'token üret', desc: 'Okunan parçayı token yapar; IN_ID ise ayrılmış kelime tablosuna bakar.', file: LEX },
      { term: 'lexError()', tr: 'sözcük hatası kaydet', desc: 'Satır/sütunlu hata ekler; tarama devam eder.', file: LEX },
      { term: 'makePosFn()', tr: 'konum bulucu', desc: 'Karakter indeksinden satır ve sütunu ikili aramayla bulan fonksiyon.', file: LEX },
      { term: 'INCOMPLETE_MESSAGES', tr: 'yarım kalan token mesajları', desc: "Tek başına '=', '!' ya da '/' için özel hata mesajları.", file: LEX },
      { term: 'DELTA', tr: 'geçiş tablosu (δ)', desc: 'DELTA[durum][karakter sınıfı] = sonraki durum.', file: DFA },
      { term: 'classOf()', tr: 'karakter sınıfını bul', desc: "Karakteri LETTER, DIGIT, SPACE… gibi bir sınıfa eşler.", file: DFA },
      { term: 'CHAR_CLASSES', tr: 'karakter sınıfları', desc: 'LETTER harf, DIGIT rakam, SPACE boşluk, NEWLINE satır sonu, SINGLE tek karakterlik işaret, OTHER tanınmayan, EOF dosya sonu.', file: DFA },
      { term: 'DFA_STATES', tr: 'DFA durumları', desc: 'START başlangıç, IN_ID kelime içinde, IN_NUM sayı içinde, GT büyüktür, LT küçüktür, EQ eşittir, BANG ünlem, SLASH eğik çizgi, COMMENT yorum, ACCEPT kabul, ERROR hata.', file: DFA },
      { term: 'FINAL_STATES', tr: 'kabul eden durumlar', desc: 'Geçiş kalmadığında token üretilebilen durumlar.', file: DFA },
      { term: 'SKIP_STATES', tr: 'atlanan durumlar', desc: 'Bitince token üretilmeyen durum (yorum).', file: DFA },
      { term: 'SINGLE_CHARS', tr: 'tek karakterlik işaretler', desc: "{ } ( ) ; , - : okunur okunmaz token olur.", file: DFA },
      { term: 'RESERVED', tr: 'ayrılmış kelimeler tablosu', desc: 'Anahtar kelime, yön ve renk adları; kelime burada yoksa ID olur.', file: TOK },
      { term: 'KEYWORDS / DIRECTIONS / COLORS', tr: 'anahtar kelimeler / yönler / renkler', desc: 'INTERSECTION, ROAD…; NORTH, SOUTH, EAST, WEST; GREEN, YELLOW, RED.', file: TOK },
      { term: 'RELOPS / PUNCTUATION', tr: 'ilişkisel operatörler / noktalama', desc: '>= <= == != > <; { } ( ) ; , -', file: TOK },
      { term: 'tokenCategory()', tr: 'token kategorisi', desc: 'Token tablosundaki "Kategori" sütunu.', file: TOK },
    ],
  },
  {
    title: 'Gramer',
    entries: [
      { term: 'TRAFFIC_RULES', tr: 'trafik dili kuralları', desc: 'Dondurulmuş 43 kural (0. kural otomatik eklenir).', file: GRAM },
      { term: 'makeGrammar()', tr: 'gramer oluştur', desc: 'Kural listesinden terminal/nonterminal kümelerini çıkarır, 0. kuralı ekler.', file: GRAM },
      { term: 'lhs / rhs', tr: 'sol taraf / sağ taraf', desc: 'Kuralın okun solundaki ve sağındaki semboller.', file: GRAM },
      { term: 'AUGMENTED_START', tr: 'artırılmış başlangıç (S\')', desc: "S' → program kuralının sol tarafı.", file: GRAM },
      { term: 'END_MARKER', tr: 'girdi sonu işareti ($)', desc: 'Token listesinin son elemanı.', file: GRAM },
      { term: 'byLhs', tr: 'sol tarafa göre kurallar', desc: "closure'da 'B'nin bütün kuralları' hızlıca bulunsun diye.", file: GRAM },
      { term: 'isNonterminal()', tr: 'ara sembol mü?', desc: 'Sembolün kuralı var mı?', file: GRAM },
      { term: 'formatBNF()', tr: 'BNF metni', desc: 'Numaralı kuralları yazdırır (Gramer görünümü ve CLI).', file: GRAM },
      { term: 'computeFirstFollow()', tr: 'FIRST ve FOLLOW hesapla', desc: 'Sabit nokta yinelemesi: hiçbir küme değişmeyene kadar kuralları tekrar gezer.', file: FF },
      { term: 'firstOfSequence()', tr: 'dizinin FIRST kümesi', desc: 'FIRST(X1 X2 … Xn).', file: FF },
      { term: 'firstWithLookahead()', tr: 'FIRST(βa)', desc: "closure'da yeni öğelerin ileri bakış sembollerini verir.", file: FF },
      { term: 'DANGLING_ELSE_GRAMMAR', tr: 'askıda-else deneme grameri', desc: 'Parantezsiz IF ile gerçekten çakışma çıktığını gösteren varyant.', file: 'src/core/grammar/variants.ts' },
    ],
  },
  {
    title: 'LR(1) otomatı ve tablo',
    entries: [
      { term: 'Item', tr: 'öğe', desc: '{ prod: kural no, dot: noktanın yeri, la: ileri bakış }.', file: ITEM },
      { term: 'prod / dot / la', tr: 'kural no / nokta / ileri bakış', desc: 'Öğenin üç alanı.', file: ITEM },
      { term: 'itemKey / coreKey', tr: 'öğe anahtarı / çekirdek anahtarı', desc: 'Kümelerde aynı öğeyi tekrar eklememek için; coreKey ileri bakışı yok sayar (LALR karşılaştırması).', file: ITEM },
      { term: 'nextSymbol()', tr: 'noktadan sonraki sembol', desc: 'Noktanın hemen sağındaki sembol (nokta sondaysa yok).', file: ITEM },
      { term: 'isComplete()', tr: 'öğe tamamlandı mı', desc: 'Nokta sonda mı? Tamamlanmış öğe reduce demektir.', file: ITEM },
      { term: 'closure()', tr: 'kapanış', desc: 'Noktanın önündeki ara sembolün bütün kurallarını, FIRST(βa) ileri bakışlarıyla ekler.', file: CG },
      { term: 'goto()', tr: 'geçiş', desc: 'Noktayı X sembolünün üzerinden kaydırıp closure alır: yeni durum.', file: CG },
      { term: 'kernel', tr: 'çekirdek', desc: 'goto ile taşınan öğeler.', file: CG },
      { term: 'buildAutomaton()', tr: 'otomatı kur', desc: 'I0\'dan başlayıp yeni durum çıkmayana kadar goto uygular (genişlik öncelikli).', file: AUT },
      { term: 'ItemSet', tr: 'öğe kümesi (durum)', desc: 'Otomatın bir durumu: id ve sıralı öğeler.', file: AUT },
      { term: 'transitions', tr: 'geçişler', desc: 'transitions[i]: sembol → hedef durum.', file: AUT },
      { term: 'accessSymbol', tr: 'giriş sembolü', desc: 'Bu duruma hangi sembolle gelindiği (diyagram etiketi).', file: AUT },
      { term: 'lalrStateCount()', tr: 'LALR durum sayısı', desc: 'Durumlar çekirdeğe göre birleşseydi kaç durum olurdu (77).', file: AUT },
      { term: 'buildTable()', tr: 'tabloyu kur', desc: 'Otomattan ACTION ve GOTO tablolarını üretir, çakışmaları kaydeder.', file: TAB },
      { term: 'Action', tr: 'eylem', desc: "{ kind: 'shift', to } | { kind: 'reduce', prod } | { kind: 'accept' }.", file: TAB },
      { term: 'Conflict / chosen', tr: 'çakışma / seçilen eylem', desc: 'Aynı hücreye düşen eylemler ve tabloda bırakılan.', file: TAB },
      { term: 'preferred()', tr: 'tercih edilen', desc: 'Çakışmada shift\'i, reduce/reduce\'ta küçük numaralı kuralı seçer.', file: TAB },
      { term: 'expectedTerminals()', tr: 'beklenen terminaller', desc: 'Bir durumun ACTION satırındaki dolu sütunlar (hata mesajı için).', file: TAB },
      { term: 'formatAction() / describeAction()', tr: 'eylem yazımı', desc: "'s5', 'r16', 'acc' ya da 'shift 5', 'reduce 16: …'.", file: TAB },
      { term: 'tableToCSV() / tableToMarkdown()', tr: 'tabloyu dışa aktar', desc: 'Rapora eklemek için.', file: TAB },
    ],
  },
  {
    title: 'Ayrıştırıcı (parser) ve ağaç',
    entries: [
      { term: 'parse()', tr: 'ayrıştır', desc: 'Sürücü döngüsü: ACTION[durum, token]\'a bakıp shift/reduce/accept yapar.', file: PAR },
      { term: 'ParseStep', tr: 'ayrıştırma adımı', desc: 'Bir adımın kaydı (ayrıştırma izindeki satır).', file: PAR },
      { term: 'stateStack / symbolStack', tr: 'durum yığını / sembol yığını', desc: 'Eylemden önceki yığın içeriği.', file: PAR },
      { term: 'nodeStack', tr: 'düğüm yığını', desc: 'Yığındaki her sembolün ağaç düğümü; reduce\'ta çocuk olurlar.', file: PAR },
      { term: 'inputPos / ip', tr: 'girdi konumu', desc: 'Sıradaki token\'ın indeksi.', file: PAR },
      { term: 'lookahead / la', tr: 'ileri bakış token\'ı', desc: 'Sıradaki (henüz tüketilmemiş) token.', file: PAR },
      { term: 'tableCell / gotoCell', tr: 'ACTION hücresi / GOTO hücresi', desc: 'Bu adımda bakılan tablo hücreleri.', file: PAR },
      { term: 'newNodeId / childNodeIds', tr: 'yeni düğüm / çocuk düğümler', desc: 'Shift\'te yaprak, reduce\'ta ebeveyn ve çocukları.', file: PAR },
      { term: 'newNode()', tr: 'yeni düğüm', desc: 'Numaralı ağaç düğümü oluşturur.', file: PAR },
      { term: 'ParseNode', tr: 'ağaç düğümü', desc: '{ symbol, production (kural no), token (yaprakta), children, span }.', file: TREE },
      { term: 'flattenList()', tr: 'listeyi düzleştir', desc: 'Sol özyinelemeli listeyi (stmt_list) sıralı diziye çevirir.', file: TREE },
      { term: 'firstToken()', tr: 'ilk token', desc: 'Zincir düğümden (dir, color) değeri almak için ilk yaprak.', file: TREE },
      { term: 'child()', tr: 'çocuk düğüm', desc: 'Verilen sembollü çocuğu bulur.', file: TREE },
      { term: 'walk()', tr: 'ağacı gez', desc: 'Bütün düğümleri sırayla ziyaret eder.', file: TREE },
      { term: 'syntaxErrorMessage()', tr: 'sözdizimi hata mesajı', desc: "\"';' bekleniyordu, 'PHASE' bulundu\" gibi mesajı üretir.", file: 'src/core/parser/errors.ts' },
      { term: 'formatStack() / remainingInput()', tr: 'yığın yazımı / kalan girdi', desc: 'İz satırının sütunları.', file: 'src/core/parser/trace-format.ts' },
    ],
  },
  {
    title: 'Anlamsal analiz',
    entries: [
      { term: 'analyze()', tr: 'anlamsal analiz yap', desc: 'Önce sembol tablosunu kurar, sonra deyimleri denetler.', file: SEM },
      { term: 'CHECKS', tr: 'kontroller', desc: 'Yedi anlamsal kontrolün listesi (güvenli geçiş ve süre sınırı dahil).', file: SEM },
      { term: 'duplicate-road', tr: 'yinelenen yol', desc: 'Aynı yol iki kez tanımlanmış.', file: SEM },
      { term: 'undefined-road', tr: 'tanımsız yol', desc: 'Kullanılan yol ROAD ile tanımlanmamış.', file: SEM },
      { term: 'positive-duration', tr: 'pozitif süre', desc: 'Süre 0 ya da negatif olamaz.', file: SEM },
      { term: 'green-conflict', tr: 'yeşil çakışması', desc: 'Aynı PHASE\'de dik yollar birlikte yeşil.', file: SEM },
      { term: 'repeat-range', tr: 'tekrar aralığı', desc: 'REPEAT sayısı 1–100 olmalı.', file: SEM },
      { term: 'report()', tr: 'hata bildir', desc: 'Kontrol adıyla birlikte anlamsal hata ekler.', file: SEM },
      { term: 'checkRoad() / checkDuration()', tr: 'yol kontrolü / süre kontrolü', desc: 'Tek bir yolu ya da süreyi denetler.', file: SEM },
      { term: 'visitStmt() / visitBlock()', tr: 'deyimi ziyaret et / bloğu ziyaret et', desc: 'Ağaçta deyim türüne göre gezinme.', file: SEM },
      { term: 'durationValue()', tr: 'süre değeri', desc: "duration düğümünden sayı ('- 5' → -5).", file: SEM },
      { term: 'phaseParts()', tr: 'faz parçaları', desc: 'PHASE deyiminden yollar, renk ve süre.', file: SEM },
      { term: 'SymbolTable / RoadInfo', tr: 'sembol tablosu / yol bilgisi', desc: 'Yön → { satır, rate, rateGiven, nodeId }.', file: SYM },
      { term: 'rate / rateGiven', tr: 'varış oranı / oran yazıldı mı', desc: 'Dakikada gelen araç sayısı; RATE yazılmadıysa DEFAULT_RATE.', file: SYM },
      { term: 'DEFAULT_RATE', tr: 'varsayılan oran', desc: '5 araç/dakika.', file: SYM },
      { term: 'axisOf() / arePerpendicular()', tr: 'eksen / dik mi?', desc: 'NORTH-SOUTH bir eksen, EAST-WEST diğeri; farklı eksendeki yollar diktir.', file: SYM },
    ],
  },
  {
    title: 'Çalıştırma ve simülasyon',
    entries: [
      { term: 'startExecution()', tr: 'yürütmeyi başlat', desc: 'Ağacı gezen generator\'ı döndürür; her deyimde bir olay üretir.', file: EXE },
      { term: 'runToEnd()', tr: 'sonuna kadar çalıştır', desc: 'Bütün olayları toplar (CLI ve testler).', file: EXE },
      { term: 'function* / yield', tr: 'üreteç fonksiyon / olay üret', desc: 'Yürütmeyi her deyimde duraklatıp olay döndürmek için.', file: EXE },
      { term: 'execStmt() / execBlock()', tr: 'deyimi yürüt / bloğu yürüt', desc: 'Deyim türüne göre ışıkları ayarlar, zamanı ilerletir.', file: EXE },
      { term: 'evalCond() / evalOperand()', tr: 'koşulu değerlendir / işleneni değerlendir', desc: 'IF koşulunu o anki kuyruklarla hesaplar.', file: EXE },
      { term: 'ExecEvent', tr: 'yürütme olayı', desc: "phase, allred, if, repeat, error, end.", file: EXE },
      { term: 'RuntimeFault', tr: 'çalışma zamanı hatası', desc: 'Yürütücünün ikinci güvenlik katmanı: güvensiz geçiş ya da süre sınırı. Anlamsal analiz bunları önceden yakaladığı için normalde hiç oluşmaz.', file: EXE },
      { term: 'createSim()', tr: 'simülasyon oluştur', desc: 'Tanımlı yollar için kuyrukları ve ışıkları (hepsi kırmızı) kurar.', file: SIM },
      { term: 'RoadSim', tr: 'yolun simülasyon durumu', desc: 'Işık, kuyruk ve sayaçlar.', file: SIM },
      { term: 'light / lights', tr: 'ışık / ışıklar', desc: 'GREEN, YELLOW ya da RED.', file: SIM },
      { term: 'queue', tr: 'kuyruk', desc: 'Bekleyen araçların varış zamanları (ilk gelen ilk geçer).', file: SIM },
      { term: 'greenFor', tr: 'kesintisiz yeşil süresi', desc: 'Yol kaç saniyedir aralıksız yeşil; her 2. saniyede kuyruktan 1 araç geçirmek için sayılır.', file: SIM },
      { term: 'arrived / passed / totalWait', tr: 'gelen / geçen / toplam bekleme', desc: 'Rapor sayaçları.', file: SIM },
      { term: 'tick()', tr: '1 saniyelik adım', desc: 'Önce varışlar (olasılık rate/60), sonra yeşil yollardan geçiş.', file: SIM },
      { term: 'advance()', tr: 'ilerlet', desc: 'n saniye tick uygular.', file: SIM },
      { term: 'setLights()', tr: 'ışıkları ayarla', desc: 'Fazda adı geçmeyen yollar kırmızı olur; yeşil bozulursa greenFor sıfırlanır.', file: SIM },
      { term: 'DISCHARGE_INTERVAL', tr: 'boşaltma aralığı', desc: 'Yeşil yoldan kaç saniyede bir araç geçtiği (2).', file: SIM },
      { term: 'mulberry32() / seed', tr: 'tohumlu rastgele üreteç / tohum', desc: 'Aynı tohumla (42) hep aynı varışlar: tekrarlanabilir sonuç.', file: SIM },
      { term: 'history / SimSample', tr: 'saniye kayıtları', desc: 'Her saniyenin sonunda ışıklar ve kuyruklar (grafik ve geri sarma için).', file: SIM },
      { term: 'summarize() / avgWait', tr: 'özetle / ortalama bekleme', desc: 'Rapordaki sayılar.', file: SIM },
    ],
  },
  {
    title: 'Arayüz',
    entries: [
      { term: 'appStore', tr: 'ortak durum deposu', desc: 'Bütün panellerin bağlı olduğu tek durum (zustand).', file: STORE },
      { term: 'stage', tr: 'aşama', desc: "scan (tarama), parse (ayrıştırma) ya da run (çalıştırma).", file: STORE },
      { term: 'cursor', tr: 'imleç', desc: 'Kaçıncı adımdayız; -1 = başlangıç.', file: STORE },
      { term: 'seek()', tr: 'adıma git', desc: 'İmleci istenen adıma taşır.', file: STORE },
      { term: 'togglePlay()', tr: 'oynat / duraklat', desc: 'Sondaysa baştan oynatır.', file: STORE },
      { term: 'setPage()', tr: 'sayfaya geç', desc: 'Üstteki 4 aşamadan birini açar; adım çubuğu o aşamayı oynatır.', file: STORE },
      { term: 'parseView', tr: 'ayrıştırıcı görünümü', desc: 'Sözdizimi analizi sayfasında açık alt sekme (gramer, otomat, tablo, iz, ağaç).', file: STORE },
      { term: 'jumpTo()', tr: 'kodda konuma git', desc: 'Soldaki kaynak kodda o satır ve sütuna gider.', file: STORE },
      { term: 'forestAt()', tr: 'o adımdaki orman', desc: 'Adım adım büyüyen ağacın o anki parçaları.', file: 'src/ui/logic/replay.ts' },
      { term: 'stepView()', tr: 'adım görünümü', desc: 'Editörde vurgulanacak aralık.', file: 'src/ui/logic/replay.ts' },
      { term: 'runReplayOf()', tr: 'çalıştırma oynatması', desc: 'Programı bir kez çalıştırıp her saniyeyi saklar.', file: 'src/ui/logic/run-replay.ts' },
      { term: 'simplifyForest()', tr: 'ağacı sadeleştir', desc: '"Sade" görünüm.', file: 'src/ui/logic/simplify-tree.ts' },
      { term: 'explainStep()', tr: 'adımı açıkla', desc: '"Bu adımda ne oldu?" metinleri.', file: 'src/ui/logic/explain-step.ts' },
    ],
  },
];

/** Aramaya uyan girdiler (ad, Türkçesi ya da açıklamada; büyük/küçük harf ve Türkçe karakter duyarsız). */
export function searchGlossary(query: string): GlossaryGroup[] {
  const norm = (s: string) => s.toLocaleLowerCase('tr');
  const q = norm(query.trim());
  if (!q) return GLOSSARY as GlossaryGroup[];
  return GLOSSARY.map((g) => ({
    title: g.title,
    entries: g.entries.filter((e) => norm(`${e.term} ${e.tr} ${e.desc}`).includes(q)),
  })).filter((g) => g.entries.length);
}

/** Bir girdinin koddaki adları: `fromState / toState` → ['fromState', 'toState']; `scan()` → ['scan']. */
export function codeNames(term: string): string[] {
  return term
    .split(' / ')
    .map((t) => t.replace(/\(\)$/, '').trim())
    .filter(Boolean);
}
