# Ek D — Parantezsiz IF varyantında çakışma deneyi

Kendi LR(1) üretecimiz üç gramerle çalıştırıldı. Yalnızca IF (ve matched/unmatched yeniden yazımında `stmt`) kuralları farklıdır; diğer kurallar projedeki gramerle aynıdır. Varyantlarda kural numaraları kaydığı için buradaki numaralar projedekiyle eşleşmez.

| Gramer | Kural | LR(1) durum | LR(1) çakışma | LALR(1) durum | SLR(1) çakışma |
|---|---|---|---|---|---|
| Projedeki gramer (bloklar `{ }` ile) | 43 | 114 | 0 | 77 | 0 |
| Parantezsiz IF: `IF cond stmt [ELSE stmt]` | 42 | 134 | 1 | 76 | 1 |
| Parantezsiz IF, matched/unmatched yeniden yazımı | 44 | 136 | 0 | 79 | 0 |

Parantezsiz varyantın kuralları:

```
41  if_stmt → IF cond stmt
42  if_stmt → IF cond stmt ELSE stmt
```

Matched/unmatched varyantının kuralları:

```
37  stmt → matched
38  stmt → unmatched
39  matched → phase_stmt
40  matched → allred_stmt
41  matched → repeat_stmt
42  matched → IF cond matched ELSE matched
43  unmatched → IF cond stmt
44  unmatched → IF cond matched ELSE unmatched
```

### Çakışma: durum I109, sembol `ELSE` (shift/reduce)

Hücredeki eylemler: s125 ve r41 → tabloda kalan (shift tercihi): **s125**

- `r41`: if_stmt → IF cond stmt

I109 durumunun item'ları:

```
* [if_stmt → IF cond stmt ·, ALL / ELSE / IF / PHASE / REPEAT / }]
* [if_stmt → IF cond stmt · ELSE stmt, ALL / ELSE / IF / PHASE / REPEAT / }]
```

## Belirsiz örnek

```
INTERSECTION t { ROAD NORTH; IF QUEUE NORTH > 1 IF QUEUE NORTH > 2 PHASE NORTH GREEN 5; ELSE PHASE NORTH RED 5; }
```

`ELSE` okunduğunda yığının tepesinde `IF cond stmt` vardır. Reduce seçilirse içteki IF kapanır ve ELSE dıştaki IF'e bağlanır; shift seçilirse ELSE içteki (en yakın) IF'e bağlanır. Shift tercihi C, Java ve Pascal'daki kuralın aynısıdır.

Bu dosya `npx tsx cli/rapor-ekleri.ts` ile üretilmiştir.
