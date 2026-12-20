# Ek C — Test programları: beklenen ve gerçek çıktılar

6 geçerli ve 8 hatalı program. "Gerçek çıktı" komut satırı arayüzünün çıktısıdır; arayüzde aynı mesajlar ilgili aşamanın hata bandında görünür. Simülasyon sabit tohumla (seed) çalışır, bu yüzden çıktı her çalıştırmada aynıdır. Aynı beklentiler `tests/examples.test.ts` içinde otomatik denetlenir.

| # | Dosya | İçerik | Hata aşaması | Sonuç |
|---|---|---|---|---|
| 1 | `valid/v1_basit.tl` | Duyurudaki örnek program biçimi (RATE yok → varsayılan 5 araç/dk) | — | ✓ |
| 2 | `valid/v2_yogun.tl` | Kuzey-güney ekseninde yüksek varış oranı | — | ✓ |
| 3 | `valid/v3_dort_yol.tl` | 4 yol, N+S ve E+W birlikte yeşil, REPEAT 2 | — | ✓ |
| 4 | `valid/v4_ic_ice_if.tl` | İç içe IF/ELSE, AND/OR, parantezli koşul | — | ✓ |
| 5 | `valid/v5_else_if.tl` | ELSE IF zinciri | — | ✓ |
| 6 | `valid/v6_repeat.tl` | REPEAT 4 içinde 6 deyim | — | ✓ |
| 7 | `invalid/e1_noktali_virgul.tl` | 6. satırın sonunda `;` eksik | Syntax | ✓ |
| 8 | `invalid/e2_eksik_blok.tl` | IF bloğunun `}` karakteri eksik | Syntax | ✓ |
| 9 | `invalid/e3_gecersiz_karakter.tl` | `@` geçersiz karakter | Lexical | ✓ |
| 10 | `invalid/e4_yanlis_kelime.tl` | `PHASE` yerine `PHSE` | Syntax | ✓ |
| 11 | `invalid/e5_negatif_sure.tl` | `GREEN -5` | Semantic | ✓ |
| 12 | `invalid/e6_tanimsiz_yol.tl` | WEST tanımlanmadan kullanılıyor | Semantic | ✓ |
| 13 | `invalid/e7_catisan_yesil.tl` | `PHASE NORTH, EAST GREEN 20` | Semantic | ✓ |
| 14 | `invalid/e8_gecis_cakismasi.tl` | Sarı ya da ALL RED olmadan NORTH → EAST geçişi | Semantic | ✓ |

## 1. `valid/v1_basit.tl`

**İçerik:** Duyurudaki örnek program biçimi (RATE yok → varsayılan 5 araç/dk)  
**Beklenen çıktı:** Derleme başarılı. IF koşulu yanlış → ELSE dalı, N+S 15 sn yeşil; program sonuna kadar çalışır.  
**Parse tree:** [sade (SVG)](../img/v1_basit-parse-tree-sade.svg) · [sade (PNG)](../img/v1_basit-parse-tree-sade.png) · [tam CST (SVG)](../img/v1_basit-parse-tree.svg)

```
// v1: Duyurudaki örnek program biçimi (RATE yazılmadı → varsayılan 5 araç/dk)
// Beklenen: düşük yoğunlukta IF koşulu yanlış, ELSE dalı → 15 sn yeşil
INTERSECTION main {
  ROAD NORTH;
  ROAD SOUTH;
  ROAD EAST;

  PHASE NORTH GREEN 30;
  PHASE NORTH YELLOW 3;
  ALL RED 2;
  PHASE EAST GREEN 20;
  PHASE EAST YELLOW 3;
  ALL RED 2;

  IF QUEUE NORTH > 10 {
    PHASE NORTH, SOUTH GREEN 30;
  } ELSE {
    PHASE NORTH, SOUTH GREEN 15;
  }
  PHASE NORTH, SOUTH YELLOW 3;
  ALL RED 2;
}
```

**Gerçek çıktı** (`npx tsx cli/run.ts src/examples/valid/v1_basit.tl --sim`, çıkış kodu 0):

```
══ Derleme başarılı ══════════════════════════════════════════════════════

══ Simülasyon (seed varsayılan) ══════════════════════════════════════════
  t=   0s  satır 8   PHASE NORTH GREEN 30 sn   [N:0 S:0 E:0]
  t=  30s  satır 9   PHASE NORTH YELLOW 3 sn   [N:0 S:3 E:3]
  t=  33s  satır 10  ALL RED 2 sn   [N:0 S:3 E:3]
  t=  35s  satır 11  PHASE EAST GREEN 20 sn   [N:0 S:3 E:3]
  t=  55s  satır 12  PHASE EAST YELLOW 3 sn   [N:3 S:3 E:0]
  t=  58s  satır 13  ALL RED 2 sn   [N:3 S:3 E:1]
  t=  60s  satır 15  IF QUEUE NORTH(3) > 10 → yanlış → else
  t=  60s  satır 18  PHASE NORTH, SOUTH GREEN 15 sn   [N:3 S:3 E:1]
  t=  75s  satır 20  PHASE NORTH, SOUTH YELLOW 3 sn   [N:0 S:0 E:2]
  t=  78s  satır 21  ALL RED 2 sn   [N:0 S:0 E:3]
  t=  80s  BİTTİ — toplam geçen 15 araç, ort. bekleme 21.1 sn
    NORTH: geldi 8, geçti 8, bekleyen 0, ort. bekleme 9.4 sn
    SOUTH: geldi 4, geçti 4, bekleyen 0, ort. bekleme 39.0 sn
    EAST: geldi 6, geçti 3, bekleyen 3, ort. bekleme 28.3 sn
```

**Sonuç:** ✓ beklenen ile aynı

## 2. `valid/v2_yogun.tl`

**İçerik:** Kuzey-güney ekseninde yüksek varış oranı  
**Beklenen çıktı:** Derleme başarılı. Kuyruk birikir, IF dalı seçilir → N+S 30 sn yeşil.  
**Parse tree:** [sade (SVG)](../img/v2_yogun-parse-tree-sade.svg) · [sade (PNG)](../img/v2_yogun-parse-tree-sade.png) · [tam CST (SVG)](../img/v2_yogun-parse-tree.svg)

```
// v2: Kuzey-güney ekseninde yüksek varış oranı
// Beklenen: doğu-batı yeşilken kuyruk birikir, IF dalı seçilir → 30 sn yeşil
INTERSECTION yogun {
  ROAD NORTH RATE 40;
  ROAD SOUTH RATE 35;
  ROAD EAST  RATE 10;
  ROAD WEST  RATE 10;

  PHASE EAST, WEST GREEN 25;
  PHASE EAST, WEST YELLOW 3;
  ALL RED 2;

  IF QUEUE NORTH > 10 OR QUEUE SOUTH > 10 {
    PHASE NORTH, SOUTH GREEN 30;
  } ELSE {
    PHASE NORTH, SOUTH GREEN 15;
  }
  PHASE NORTH, SOUTH YELLOW 3;
  ALL RED 2;
}
```

**Gerçek çıktı** (`npx tsx cli/run.ts src/examples/valid/v2_yogun.tl --sim`, çıkış kodu 0):

```
══ Derleme başarılı ══════════════════════════════════════════════════════

══ Simülasyon (seed varsayılan) ══════════════════════════════════════════
  t=   0s  satır 9   PHASE EAST, WEST GREEN 25 sn   [N:0 S:0 E:0 W:0]
  t=  25s  satır 10  PHASE EAST, WEST YELLOW 3 sn   [N:15 S:14 E:1 W:0]
  t=  28s  satır 11  ALL RED 2 sn   [N:16 S:15 E:1 W:0]
  t=  30s  satır 13  IF QUEUE NORTH(18) > 10 OR QUEUE SOUTH(16) > 10 → doğru → then
  t=  30s  satır 14  PHASE NORTH, SOUTH GREEN 30 sn   [N:18 S:16 E:1 W:0]
  t=  60s  satır 18  PHASE NORTH, SOUTH YELLOW 3 sn   [N:22 S:21 E:5 W:3]
  t=  63s  satır 19  ALL RED 2 sn   [N:25 S:24 E:6 W:5]
  t=  65s  BİTTİ — toplam geçen 37 araç, ort. bekleme 28.3 sn
    NORTH: geldi 42, geçti 15, bekleyen 27, ort. bekleme 33.7 sn
    SOUTH: geldi 40, geçti 15, bekleyen 25, ort. bekleme 35.3 sn
    EAST: geldi 12, geçti 4, bekleyen 8, ort. bekleme 2.0 sn
    WEST: geldi 8, geçti 3, bekleyen 5, ort. bekleme 1.3 sn
```

**Sonuç:** ✓ beklenen ile aynı

## 3. `valid/v3_dort_yol.tl`

**İçerik:** 4 yol, N+S ve E+W birlikte yeşil, REPEAT 2  
**Beklenen çıktı:** Derleme başarılı. Çakışma yok, döngü 2 kez döner (4 yeşil faz).  
**Parse tree:** [sade (SVG)](../img/v3_dort_yol-parse-tree-sade.svg) · [sade (PNG)](../img/v3_dort_yol-parse-tree-sade.png) · [tam CST (SVG)](../img/v3_dort_yol-parse-tree.svg)

```
// v3: 4 yollu kavşak, NORTH+SOUTH ve EAST+WEST birlikte yeşil
// Beklenen: çakışma yok, döngü tamamlanır
INTERSECTION dortyol {
  ROAD NORTH RATE 12;
  ROAD SOUTH RATE 12;
  ROAD EAST  RATE 8;
  ROAD WEST  RATE 8;

  REPEAT 2 {
    PHASE NORTH, SOUTH GREEN 25;
    PHASE NORTH, SOUTH YELLOW 3;
    ALL RED 2;
    PHASE EAST, WEST GREEN 20;
    PHASE EAST, WEST YELLOW 3;
    ALL RED 2;
  }
}
```

**Gerçek çıktı** (`npx tsx cli/run.ts src/examples/valid/v3_dort_yol.tl --sim`, çıkış kodu 0):

```
══ Derleme başarılı ══════════════════════════════════════════════════════

══ Simülasyon (seed varsayılan) ══════════════════════════════════════════
  t=   0s  satır 9   REPEAT 1/2
  t=   0s  satır 10  PHASE NORTH, SOUTH GREEN 25 sn   [N:0 S:0 E:0 W:0]
  t=  25s  satır 11  PHASE NORTH, SOUTH YELLOW 3 sn   [N:0 S:0 E:5 W:2]
  t=  28s  satır 12  ALL RED 2 sn   [N:1 S:1 E:5 W:2]
  t=  30s  satır 13  PHASE EAST, WEST GREEN 20 sn   [N:1 S:2 E:5 W:2]
  t=  50s  satır 14  PHASE EAST, WEST YELLOW 3 sn   [N:5 S:6 E:0 W:0]
  t=  53s  satır 15  ALL RED 2 sn   [N:5 S:6 E:0 W:0]
  t=  55s  satır 9   REPEAT 2/2
  t=  55s  satır 10  PHASE NORTH, SOUTH GREEN 25 sn   [N:6 S:7 E:0 W:0]
  t=  80s  satır 11  PHASE NORTH, SOUTH YELLOW 3 sn   [N:0 S:0 E:4 W:3]
  t=  83s  satır 12  ALL RED 2 sn   [N:0 S:0 E:4 W:3]
  t=  85s  satır 13  PHASE EAST, WEST GREEN 20 sn   [N:1 S:1 E:4 W:3]
  t= 105s  satır 14  PHASE EAST, WEST YELLOW 3 sn   [N:6 S:5 E:0 W:0]
  t= 108s  satır 15  ALL RED 2 sn   [N:6 S:5 E:0 W:1]
  t= 110s  BİTTİ — toplam geçen 52 araç, ort. bekleme 14.6 sn
    NORTH: geldi 20, geçti 13, bekleyen 7, ort. bekleme 14.5 sn
    SOUTH: geldi 21, geçti 15, bekleyen 6, ort. bekleme 13.2 sn
    EAST: geldi 14, geçti 14, bekleyen 0, ort. bekleme 16.7 sn
    WEST: geldi 12, geçti 10, bekleyen 2, ort. bekleme 14.0 sn
```

**Sonuç:** ✓ beklenen ile aynı

## 4. `valid/v4_ic_ice_if.tl`

**İçerik:** İç içe IF/ELSE, AND/OR, parantezli koşul  
**Beklenen çıktı:** Derleme başarılı. AND, OR'dan sıkı bağlar: dış IF doğru (then), iç IF yanlış (else) → N+S 25 sn yeşil.  
**Parse tree:** [sade (SVG)](../img/v4_ic_ice_if-parse-tree-sade.svg) · [sade (PNG)](../img/v4_ic_ice_if-parse-tree-sade.png) · [tam CST (SVG)](../img/v4_ic_ice_if-parse-tree.svg)

```
// v4: İç içe IF/ELSE, AND/OR ve parantezli koşul
// Öncelik: AND, OR'dan sıkı bağlar. İlk koşul "1 == 1 OR (… AND QUEUE EAST > 1000)" olarak
// okunmalı → doğru. Yanlış öncelikle "(1 == 1 OR …) AND QUEUE EAST > 1000" → yanlış olurdu.
INTERSECTION icice {
  ROAD NORTH RATE 30;
  ROAD SOUTH RATE 6;
  ROAD EAST  RATE 20;
  ROAD WEST  RATE 6;

  PHASE EAST, WEST GREEN 20;
  PHASE EAST, WEST YELLOW 3;
  ALL RED 2;

  IF 1 == 1 OR QUEUE NORTH > 3 AND QUEUE EAST > 1000 {
    IF (QUEUE NORTH > 100 OR QUEUE SOUTH > 100) AND QUEUE EAST >= 0 {
      PHASE NORTH, SOUTH GREEN 40;
    } ELSE {
      PHASE NORTH, SOUTH GREEN 25;
    }
  } ELSE {
    PHASE NORTH, SOUTH GREEN 10;
  }
  PHASE NORTH, SOUTH YELLOW 3;
  ALL RED 2;
}
```

**Gerçek çıktı** (`npx tsx cli/run.ts src/examples/valid/v4_ic_ice_if.tl --sim`, çıkış kodu 0):

```
══ Derleme başarılı ══════════════════════════════════════════════════════

══ Simülasyon (seed varsayılan) ══════════════════════════════════════════
  t=   0s  satır 10  PHASE EAST, WEST GREEN 20 sn   [N:0 S:0 E:0 W:0]
  t=  20s  satır 11  PHASE EAST, WEST YELLOW 3 sn   [N:7 S:5 E:1 W:0]
  t=  23s  satır 12  ALL RED 2 sn   [N:9 S:5 E:2 W:0]
  t=  25s  satır 14  IF 1 == 1 OR QUEUE NORTH(10) > 3 AND QUEUE EAST(3) > 1000 → doğru → then
  t=  25s  satır 15  IF (QUEUE NORTH(10) > 100 OR QUEUE SOUTH(5) > 100) AND QUEUE EAST(3) >= 0 → yanlış → else
  t=  25s  satır 18  PHASE NORTH, SOUTH GREEN 25 sn   [N:10 S:5 E:3 W:0]
  t=  50s  satır 23  PHASE NORTH, SOUTH YELLOW 3 sn   [N:11 S:0 E:10 W:2]
  t=  53s  satır 24  ALL RED 2 sn   [N:11 S:0 E:10 W:2]
  t=  55s  BİTTİ — toplam geçen 31 araç, ort. bekleme 14.1 sn
    NORTH: geldi 25, geçti 12, bekleyen 13, ort. bekleme 22.9 sn
    SOUTH: geldi 8, geçti 7, bekleyen 1, ort. bekleme 17.0 sn
    EAST: geldi 21, geçti 10, bekleyen 11, ort. bekleme 4.1 sn
    WEST: geldi 4, geçti 2, bekleyen 2, ort. bekleme 1.0 sn
```

**Sonuç:** ✓ beklenen ile aynı

## 5. `valid/v5_else_if.tl`

**İçerik:** ELSE IF zinciri  
**Beklenen çıktı:** Derleme başarılı. İlk koşul yanlış, ikinci (QUEUE NORTH > 5) doğru → N+S 35 sn yeşil.  
**Parse tree:** [sade (SVG)](../img/v5_else_if-parse-tree-sade.svg) · [sade (PNG)](../img/v5_else_if-parse-tree-sade.png) · [tam CST (SVG)](../img/v5_else_if-parse-tree.svg)

```
// v5: ELSE IF zinciri — kuyruk boyuna göre doğru dal seçilir
INTERSECTION zincir {
  ROAD NORTH RATE 30;
  ROAD SOUTH RATE 10;
  ROAD EAST  RATE 10;

  PHASE EAST GREEN 30;
  PHASE EAST YELLOW 3;
  ALL RED 2;

  IF QUEUE NORTH > 100 {
    PHASE NORTH, SOUTH GREEN 50;
  } ELSE IF QUEUE NORTH > 5 {
    PHASE NORTH, SOUTH GREEN 35;
  } ELSE IF QUEUE NORTH > 2 {
    PHASE NORTH, SOUTH GREEN 20;
  } ELSE {
    PHASE NORTH, SOUTH GREEN 10;
  }
  PHASE NORTH, SOUTH YELLOW 3;
  ALL RED 2;
}
```

**Gerçek çıktı** (`npx tsx cli/run.ts src/examples/valid/v5_else_if.tl --sim`, çıkış kodu 0):

```
══ Derleme başarılı ══════════════════════════════════════════════════════

══ Simülasyon (seed varsayılan) ══════════════════════════════════════════
  t=   0s  satır 7   PHASE EAST GREEN 30 sn   [N:0 S:0 E:0]
  t=  30s  satır 8   PHASE EAST YELLOW 3 sn   [N:16 S:4 E:0]
  t=  33s  satır 9   ALL RED 2 sn   [N:18 S:4 E:1]
  t=  35s  satır 11  IF QUEUE NORTH(19) > 100 → yanlış → else-if
  t=  35s  satır 13  IF QUEUE NORTH(19) > 5 → doğru → then
  t=  35s  satır 14  PHASE NORTH, SOUTH GREEN 35 sn   [N:19 S:4 E:2]
  t=  70s  satır 20  PHASE NORTH, SOUTH YELLOW 3 sn   [N:20 S:0 E:7]
  t=  73s  satır 21  ALL RED 2 sn   [N:21 S:2 E:7]
  t=  75s  BİTTİ — toplam geçen 27 araç, ort. bekleme 27.6 sn
    NORTH: geldi 39, geçti 17, bekleyen 22, ort. bekleme 37.3 sn
    SOUTH: geldi 7, geçti 5, bekleyen 2, ort. bekleme 20.6 sn
    EAST: geldi 13, geçti 5, bekleyen 8, ort. bekleme 1.4 sn
```

**Sonuç:** ✓ beklenen ile aynı

## 6. `valid/v6_repeat.tl`

**İçerik:** REPEAT 4 içinde 6 deyim  
**Beklenen çıktı:** Derleme başarılı. Döngü 4 kez döner (8 yeşil faz).  
**Parse tree:** [sade (SVG)](../img/v6_repeat-parse-tree-sade.svg) · [sade (PNG)](../img/v6_repeat-parse-tree-sade.png) · [tam CST (SVG)](../img/v6_repeat-parse-tree.svg)

```
// v6: REPEAT içinde birden fazla faz — döngü sayısı kadar tekrar
INTERSECTION dongu {
  ROAD NORTH RATE 10;
  ROAD EAST  RATE 10;

  REPEAT 4 {
    PHASE NORTH GREEN 10;
    PHASE NORTH YELLOW 2;
    ALL RED 1;
    PHASE EAST GREEN 10;
    PHASE EAST YELLOW 2;
    ALL RED 1;
  }
}
```

**Gerçek çıktı** (`npx tsx cli/run.ts src/examples/valid/v6_repeat.tl --sim`, çıkış kodu 0):

```
══ Derleme başarılı ══════════════════════════════════════════════════════

══ Simülasyon (seed varsayılan) ══════════════════════════════════════════
  t=   0s  satır 6   REPEAT 1/4
  t=   0s  satır 7   PHASE NORTH GREEN 10 sn   [N:0 E:0]
  t=  10s  satır 8   PHASE NORTH YELLOW 2 sn   [N:0 E:0]
  t=  12s  satır 9   ALL RED 1 sn   [N:0 E:2]
  t=  13s  satır 10  PHASE EAST GREEN 10 sn   [N:0 E:3]
  t=  23s  satır 11  PHASE EAST YELLOW 2 sn   [N:1 E:0]
  t=  25s  satır 12  ALL RED 1 sn   [N:1 E:0]
  t=  26s  satır 6   REPEAT 2/4
  t=  26s  satır 7   PHASE NORTH GREEN 10 sn   [N:2 E:0]
  t=  36s  satır 8   PHASE NORTH YELLOW 2 sn   [N:0 E:3]
  t=  38s  satır 9   ALL RED 1 sn   [N:1 E:3]
  t=  39s  satır 10  PHASE EAST GREEN 10 sn   [N:1 E:3]
  t=  49s  satır 11  PHASE EAST YELLOW 2 sn   [N:1 E:0]
  t=  51s  satır 12  ALL RED 1 sn   [N:2 E:1]
  t=  52s  satır 6   REPEAT 3/4
  t=  52s  satır 7   PHASE NORTH GREEN 10 sn   [N:2 E:1]
  t=  62s  satır 8   PHASE NORTH YELLOW 2 sn   [N:0 E:2]
  t=  64s  satır 9   ALL RED 1 sn   [N:0 E:2]
  t=  65s  satır 10  PHASE EAST GREEN 10 sn   [N:0 E:3]
  t=  75s  satır 11  PHASE EAST YELLOW 2 sn   [N:1 E:0]
  t=  77s  satır 12  ALL RED 1 sn   [N:1 E:0]
  t=  78s  satır 6   REPEAT 4/4
  t=  78s  satır 7   PHASE NORTH GREEN 10 sn   [N:1 E:0]
  t=  88s  satır 8   PHASE NORTH YELLOW 2 sn   [N:0 E:2]
  t=  90s  satır 9   ALL RED 1 sn   [N:1 E:2]
  t=  91s  satır 10  PHASE EAST GREEN 10 sn   [N:1 E:2]
  t= 101s  satır 11  PHASE EAST YELLOW 2 sn   [N:3 E:0]
  t= 103s  satır 12  ALL RED 1 sn   [N:3 E:0]
  t= 104s  BİTTİ — toplam geçen 26 araç, ort. bekleme 7.6 sn
    NORTH: geldi 13, geçti 10, bekleyen 3, ort. bekleme 5.9 sn
    EAST: geldi 16, geçti 16, bekleyen 0, ort. bekleme 8.7 sn
```

**Sonuç:** ✓ beklenen ile aynı

## 7. `invalid/e1_noktali_virgul.tl`

**İçerik:** 6. satırın sonunda `;` eksik  
**Beklenen çıktı:** Sözdizimi hatası: `';' bekleniyordu`. Hata, eksik `;` yerine gelen ilk token'da (satır 7'deki PHASE) fark edilir.  
**Hata mesajı:** `Satır 7, sütun 3: ';' bekleniyordu, 'PHASE' bulundu`  
**Arayüz görüntüsü:** [hata-e1.png](../img/hata-e1.png)

```
// e1: 6. satırda ';' eksik
INTERSECTION main {
  ROAD NORTH;
  ROAD EAST;

  PHASE NORTH GREEN 30
  PHASE NORTH YELLOW 3;
  ALL RED 2;
}
```

**Gerçek çıktı** (`npx tsx cli/run.ts src/examples/invalid/e1_noktali_virgul.tl --sim`, çıkış kodu 1):

```
══ Derleme başarısız (Syntax) ════════════════════════════════════════════
  [Syntax] Satır 7, sütun 3: ';' bekleniyordu, 'PHASE' bulundu
```

**Sonuç:** ✓ beklenen ile aynı

## 8. `invalid/e2_eksik_blok.tl`

**İçerik:** IF bloğunun `}` karakteri eksik  
**Beklenen çıktı:** Sözdizimi hatası: `'}' bekleniyordu, dosya sonu bulundu`.  
**Hata mesajı:** `Satır 10, sütun 2: '}' bekleniyordu, dosya sonu bulundu (beklenenler: '}', 'PHASE', 'ALL', 'IF', 'ELSE', 'REPEAT')`  
**Arayüz görüntüsü:** [hata-e2.png](../img/hata-e2.png)

```
// e2: IF bloğunun '}' karakteri eksik, programın '}' karakteri bloğu kapatıyor
INTERSECTION main {
  ROAD NORTH;
  ROAD EAST;

  IF QUEUE NORTH > 5 {
    PHASE NORTH GREEN 30;
    PHASE NORTH YELLOW 3;
    ALL RED 2;
}
```

**Gerçek çıktı** (`npx tsx cli/run.ts src/examples/invalid/e2_eksik_blok.tl --sim`, çıkış kodu 1):

```
══ Derleme başarısız (Syntax) ════════════════════════════════════════════
  [Syntax] Satır 11, sütun 1: '}' bekleniyordu, dosya sonu bulundu (beklenenler: '}', 'PHASE', 'ALL', 'IF', 'ELSE', 'REPEAT')
```

**Sonuç:** ✓ beklenen ile aynı

## 9. `invalid/e3_gecersiz_karakter.tl`

**İçerik:** `@` geçersiz karakter  
**Beklenen çıktı:** Sözcük hatası: `geçersiz karakter '@'`; parser çalışmaz.  
**Hata mesajı:** `Satır 3, sütun 14: geçersiz karakter '@'`  
**Arayüz görüntüsü:** [hata-e3.png](../img/hata-e3.png)

```
// e3: '@' geçersiz karakter
INTERSECTION main {
  ROAD NORTH @;
  PHASE NORTH GREEN 30;
}
```

**Gerçek çıktı** (`npx tsx cli/run.ts src/examples/invalid/e3_gecersiz_karakter.tl --sim`, çıkış kodu 1):

```
══ Derleme başarısız (Lexical) ═══════════════════════════════════════════
  [Lexical] Satır 3, sütun 14: geçersiz karakter '@'
```

**Sonuç:** ✓ beklenen ile aynı

## 10. `invalid/e4_yanlis_kelime.tl`

**İçerik:** `PHASE` yerine `PHSE`  
**Beklenen çıktı:** Sözdizimi hatası: `ID 'PHSE' beklenmiyordu` (PHSE anahtar kelime değil, ID taranır).  
**Hata mesajı:** `Satır 4, sütun 3: ID 'PHSE' beklenmiyordu (beklenenler: 'ROAD', 'PHASE', 'ALL', 'IF', 'REPEAT'); 'PHASE' mi demek istediniz?`  
**Arayüz görüntüsü:** [hata-e4.png](../img/hata-e4.png)

```
// e4: PHASE yerine PHSE yazılmış (ID olarak taranır)
INTERSECTION main {
  ROAD NORTH;
  PHSE NORTH GREEN 30;
}
```

**Gerçek çıktı** (`npx tsx cli/run.ts src/examples/invalid/e4_yanlis_kelime.tl --sim`, çıkış kodu 1):

```
══ Derleme başarısız (Syntax) ════════════════════════════════════════════
  [Syntax] Satır 4, sütun 3: ID 'PHSE' beklenmiyordu (beklenenler: 'ROAD', 'PHASE', 'ALL', 'IF', 'REPEAT'); 'PHASE' mi demek istediniz?
```

**Sonuç:** ✓ beklenen ile aynı

## 11. `invalid/e5_negatif_sure.tl`

**İçerik:** `GREEN -5`  
**Beklenen çıktı:** Anlamsal hata: `süre pozitif olmalı, -5 verildi` (sözdizimi geçerli).  
**Hata mesajı:** `Satır 4: süre pozitif olmalı, -5 verildi`  
**Arayüz görüntüsü:** [hata-e5.png](../img/hata-e5.png)

```
// e5: negatif süre — sözdizimi geçerli, anlamsal analizde reddedilir
INTERSECTION main {
  ROAD NORTH;
  PHASE NORTH GREEN -5;
}
```

**Gerçek çıktı** (`npx tsx cli/run.ts src/examples/invalid/e5_negatif_sure.tl --sim`, çıkış kodu 1):

```
══ Derleme başarısız (Semantic) ══════════════════════════════════════════
  [Semantic] Satır 4: süre pozitif olmalı, -5 verildi
```

**Sonuç:** ✓ beklenen ile aynı

## 12. `invalid/e6_tanimsiz_yol.tl`

**İçerik:** WEST tanımlanmadan kullanılıyor  
**Beklenen çıktı:** Anlamsal hata: `WEST yolu tanımlanmadı`.  
**Hata mesajı:** `Satır 5: WEST yolu tanımlanmadı (ROAD WEST; ekleyin)`  
**Arayüz görüntüsü:** [hata-e6.png](../img/hata-e6.png)

```
// e6: WEST yolu tanımlanmadan kullanılıyor
INTERSECTION main {
  ROAD NORTH;
  ROAD EAST;
  PHASE WEST GREEN 20;
}
```

**Gerçek çıktı** (`npx tsx cli/run.ts src/examples/invalid/e6_tanimsiz_yol.tl --sim`, çıkış kodu 1):

```
══ Derleme başarısız (Semantic) ══════════════════════════════════════════
  [Semantic] Satır 5: WEST yolu tanımlanmadı (ROAD WEST; ekleyin)
```

**Sonuç:** ✓ beklenen ile aynı

## 13. `invalid/e7_catisan_yesil.tl`

**İçerik:** `PHASE NORTH, EAST GREEN 20`  
**Beklenen çıktı:** Anlamsal hata: dik yollar aynı anda yeşil olamaz.  
**Hata mesajı:** `Satır 5: NORTH ve EAST aynı anda yeşil olamaz (dik yollar)`  
**Arayüz görüntüsü:** [hata-e7.png](../img/hata-e7.png)

```
// e7: dik yollar (NORTH ve EAST) aynı fazda yeşil
INTERSECTION main {
  ROAD NORTH;
  ROAD EAST;
  PHASE NORTH, EAST GREEN 20;
}
```

**Gerçek çıktı** (`npx tsx cli/run.ts src/examples/invalid/e7_catisan_yesil.tl --sim`, çıkış kodu 1):

```
══ Derleme başarısız (Semantic) ══════════════════════════════════════════
  [Semantic] Satır 5: NORTH ve EAST aynı anda yeşil olamaz (dik yollar)
```

**Sonuç:** ✓ beklenen ile aynı

## 14. `invalid/e8_gecis_cakismasi.tl`

**İçerik:** Sarı ya da ALL RED olmadan NORTH → EAST geçişi  
**Beklenen çıktı:** Anlamsal hata (güvenli geçiş kontrolü): `NORTH hâlâ yeşilken EAST yeşile geçemez`; simülasyon hiç başlamaz.  
**Hata mesajı:** `Satır 6: NORTH hâlâ yeşilken EAST yeşile geçemez (araya YELLOW ve ALL RED ekleyin)`  
**Arayüz görüntüsü:** [hata-e8.png](../img/hata-e8.png)

```
// e8: sarı ya da ALL RED olmadan NORTH → EAST geçişi (anlamsal analizde, çalıştırmadan önce yakalanır)
INTERSECTION main {
  ROAD NORTH;
  ROAD EAST;
  PHASE NORTH GREEN 20;
  PHASE EAST GREEN 20;
}
```

**Gerçek çıktı** (`npx tsx cli/run.ts src/examples/invalid/e8_gecis_cakismasi.tl --sim`, çıkış kodu 1):

```
══ Derleme başarısız (Semantic) ══════════════════════════════════════════
  [Semantic] Satır 6: NORTH hâlâ yeşilken EAST yeşile geçemez (araya YELLOW ve ALL RED ekleyin)
```

**Sonuç:** ✓ beklenen ile aynı
