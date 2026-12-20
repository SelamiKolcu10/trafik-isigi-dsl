# Ek A — Kanonik LR(1) item set'lerinin tam listesi

Gramer: 43 kural (+ S' → program). Kanonik LR(1): **114 durum**, ACTION/GOTO çakışması: **0**. Aynı gramerin LALR(1) karşılığı: 77 durum.

`*` ile başlayan satırlar kernel item'lardır; diğerleri closure ile eklenmiştir. Aynı çekirdekli item'lar tek satırda, lookahead'ler `/` ile ayrılarak yazılmıştır: `[A → α · β, a / b]` = `[A → α · β, a]` ve `[A → α · β, b]`.

Bu dosya `npx tsx cli/rapor-ekleri.ts` ile üretilmiştir.

### I0 (başlangıç)

```
* [S' → · program, $]
  [program → · INTERSECTION ID { decl_list stmt_list }, $]
```

Geçişler: program→I1, INTERSECTION→I2  
Reduce: —

### I1 (gelinen sembol: `program`)

```
* [S' → program ·, $]
```

Geçişler: —  
Reduce: acc

### I2 (gelinen sembol: `INTERSECTION`)

```
* [program → INTERSECTION · ID { decl_list stmt_list }, $]
```

Geçişler: ID→I3  
Reduce: —

### I3 (gelinen sembol: `ID`)

```
* [program → INTERSECTION ID · { decl_list stmt_list }, $]
```

Geçişler: {→I4  
Reduce: —

### I4 (gelinen sembol: `{`)

```
* [program → INTERSECTION ID { · decl_list stmt_list }, $]
  [decl_list → · decl_list decl, ALL / IF / PHASE / REPEAT / ROAD]
  [decl_list → · decl, ALL / IF / PHASE / REPEAT / ROAD]
  [decl → · ROAD dir ;, ALL / IF / PHASE / REPEAT / ROAD]
  [decl → · ROAD dir RATE NUMBER ;, ALL / IF / PHASE / REPEAT / ROAD]
```

Geçişler: decl_list→I5, decl→I6, ROAD→I7  
Reduce: —

### I5 (gelinen sembol: `decl_list`)

```
* [program → INTERSECTION ID { decl_list · stmt_list }, $]
* [decl_list → decl_list · decl, ALL / IF / PHASE / REPEAT / ROAD]
  [decl → · ROAD dir ;, ALL / IF / PHASE / REPEAT / ROAD]
  [decl → · ROAD dir RATE NUMBER ;, ALL / IF / PHASE / REPEAT / ROAD]
  [stmt_list → · stmt_list stmt, ALL / IF / PHASE / REPEAT / }]
  [stmt_list → · stmt, ALL / IF / PHASE / REPEAT / }]
  [stmt → · phase_stmt, ALL / IF / PHASE / REPEAT / }]
  [stmt → · allred_stmt, ALL / IF / PHASE / REPEAT / }]
  [stmt → · if_stmt, ALL / IF / PHASE / REPEAT / }]
  [stmt → · repeat_stmt, ALL / IF / PHASE / REPEAT / }]
  [phase_stmt → · PHASE road_list color duration ;, ALL / IF / PHASE / REPEAT / }]
  [allred_stmt → · ALL RED duration ;, ALL / IF / PHASE / REPEAT / }]
  [if_stmt → · IF cond block, ALL / IF / PHASE / REPEAT / }]
  [if_stmt → · IF cond block ELSE block, ALL / IF / PHASE / REPEAT / }]
  [if_stmt → · IF cond block ELSE if_stmt, ALL / IF / PHASE / REPEAT / }]
  [repeat_stmt → · REPEAT NUMBER block, ALL / IF / PHASE / REPEAT / }]
```

Geçişler: stmt_list→I8, decl→I9, ROAD→I7, stmt→I10, phase_stmt→I11, allred_stmt→I12, if_stmt→I13, repeat_stmt→I14, PHASE→I15, ALL→I16, IF→I17, REPEAT→I18  
Reduce: —

### I6 (gelinen sembol: `decl`)

```
* [decl_list → decl ·, ALL / IF / PHASE / REPEAT / ROAD]
```

Geçişler: —  
Reduce: r3 [ALL], r3 [IF], r3 [PHASE], r3 [REPEAT], r3 [ROAD]

### I7 (gelinen sembol: `ROAD`)

```
* [decl → ROAD · dir ;, ALL / IF / PHASE / REPEAT / ROAD]
* [decl → ROAD · dir RATE NUMBER ;, ALL / IF / PHASE / REPEAT / ROAD]
  [dir → · NORTH, ; / RATE]
  [dir → · SOUTH, ; / RATE]
  [dir → · EAST, ; / RATE]
  [dir → · WEST, ; / RATE]
```

Geçişler: dir→I19, NORTH→I20, SOUTH→I21, EAST→I22, WEST→I23  
Reduce: —

### I8 (gelinen sembol: `stmt_list`)

```
* [program → INTERSECTION ID { decl_list stmt_list · }, $]
* [stmt_list → stmt_list · stmt, ALL / IF / PHASE / REPEAT / }]
  [stmt → · phase_stmt, ALL / IF / PHASE / REPEAT / }]
  [stmt → · allred_stmt, ALL / IF / PHASE / REPEAT / }]
  [stmt → · if_stmt, ALL / IF / PHASE / REPEAT / }]
  [stmt → · repeat_stmt, ALL / IF / PHASE / REPEAT / }]
  [phase_stmt → · PHASE road_list color duration ;, ALL / IF / PHASE / REPEAT / }]
  [allred_stmt → · ALL RED duration ;, ALL / IF / PHASE / REPEAT / }]
  [if_stmt → · IF cond block, ALL / IF / PHASE / REPEAT / }]
  [if_stmt → · IF cond block ELSE block, ALL / IF / PHASE / REPEAT / }]
  [if_stmt → · IF cond block ELSE if_stmt, ALL / IF / PHASE / REPEAT / }]
  [repeat_stmt → · REPEAT NUMBER block, ALL / IF / PHASE / REPEAT / }]
```

Geçişler: }→I24, stmt→I25, phase_stmt→I11, allred_stmt→I12, if_stmt→I13, repeat_stmt→I14, PHASE→I15, ALL→I16, IF→I17, REPEAT→I18  
Reduce: —

### I9 (gelinen sembol: `decl`)

```
* [decl_list → decl_list decl ·, ALL / IF / PHASE / REPEAT / ROAD]
```

Geçişler: —  
Reduce: r2 [ALL], r2 [IF], r2 [PHASE], r2 [REPEAT], r2 [ROAD]

### I10 (gelinen sembol: `stmt`)

```
* [stmt_list → stmt ·, ALL / IF / PHASE / REPEAT / }]
```

Geçişler: —  
Reduce: r11 [ALL], r11 [IF], r11 [PHASE], r11 [REPEAT], r11 [}]

### I11 (gelinen sembol: `phase_stmt`)

```
* [stmt → phase_stmt ·, ALL / IF / PHASE / REPEAT / }]
```

Geçişler: —  
Reduce: r12 [ALL], r12 [IF], r12 [PHASE], r12 [REPEAT], r12 [}]

### I12 (gelinen sembol: `allred_stmt`)

```
* [stmt → allred_stmt ·, ALL / IF / PHASE / REPEAT / }]
```

Geçişler: —  
Reduce: r13 [ALL], r13 [IF], r13 [PHASE], r13 [REPEAT], r13 [}]

### I13 (gelinen sembol: `if_stmt`)

```
* [stmt → if_stmt ·, ALL / IF / PHASE / REPEAT / }]
```

Geçişler: —  
Reduce: r14 [ALL], r14 [IF], r14 [PHASE], r14 [REPEAT], r14 [}]

### I14 (gelinen sembol: `repeat_stmt`)

```
* [stmt → repeat_stmt ·, ALL / IF / PHASE / REPEAT / }]
```

Geçişler: —  
Reduce: r15 [ALL], r15 [IF], r15 [PHASE], r15 [REPEAT], r15 [}]

### I15 (gelinen sembol: `PHASE`)

```
* [phase_stmt → PHASE · road_list color duration ;, ALL / IF / PHASE / REPEAT / }]
  [dir → · NORTH, , / GREEN / RED / YELLOW]
  [dir → · SOUTH, , / GREEN / RED / YELLOW]
  [dir → · EAST, , / GREEN / RED / YELLOW]
  [dir → · WEST, , / GREEN / RED / YELLOW]
  [road_list → · road_list , dir, , / GREEN / RED / YELLOW]
  [road_list → · dir, , / GREEN / RED / YELLOW]
```

Geçişler: NORTH→I26, SOUTH→I27, EAST→I28, WEST→I29, road_list→I30, dir→I31  
Reduce: —

### I16 (gelinen sembol: `ALL`)

```
* [allred_stmt → ALL · RED duration ;, ALL / IF / PHASE / REPEAT / }]
```

Geçişler: RED→I32  
Reduce: —

### I17 (gelinen sembol: `IF`)

```
* [if_stmt → IF · cond block, ALL / IF / PHASE / REPEAT / }]
* [if_stmt → IF · cond block ELSE block, ALL / IF / PHASE / REPEAT / }]
* [if_stmt → IF · cond block ELSE if_stmt, ALL / IF / PHASE / REPEAT / }]
  [cond → · cond OR and_cond, OR / {]
  [cond → · and_cond, OR / {]
  [and_cond → · and_cond AND rel, AND / OR / {]
  [and_cond → · rel, AND / OR / {]
  [rel → · operand relop operand, AND / OR / {]
  [rel → · ( cond ), AND / OR / {]
  [operand → · QUEUE dir, != / < / <= / == / > / >=]
  [operand → · NUMBER, != / < / <= / == / > / >=]
```

Geçişler: cond→I33, and_cond→I34, rel→I35, operand→I36, (→I37, QUEUE→I38, NUMBER→I39  
Reduce: —

### I18 (gelinen sembol: `REPEAT`)

```
* [repeat_stmt → REPEAT · NUMBER block, ALL / IF / PHASE / REPEAT / }]
```

Geçişler: NUMBER→I40  
Reduce: —

### I19 (gelinen sembol: `dir`)

```
* [decl → ROAD dir · ;, ALL / IF / PHASE / REPEAT / ROAD]
* [decl → ROAD dir · RATE NUMBER ;, ALL / IF / PHASE / REPEAT / ROAD]
```

Geçişler: ;→I41, RATE→I42  
Reduce: —

### I20 (gelinen sembol: `NORTH`)

```
* [dir → NORTH ·, ; / RATE]
```

Geçişler: —  
Reduce: r6 [;], r6 [RATE]

### I21 (gelinen sembol: `SOUTH`)

```
* [dir → SOUTH ·, ; / RATE]
```

Geçişler: —  
Reduce: r7 [;], r7 [RATE]

### I22 (gelinen sembol: `EAST`)

```
* [dir → EAST ·, ; / RATE]
```

Geçişler: —  
Reduce: r8 [;], r8 [RATE]

### I23 (gelinen sembol: `WEST`)

```
* [dir → WEST ·, ; / RATE]
```

Geçişler: —  
Reduce: r9 [;], r9 [RATE]

### I24 (gelinen sembol: `}`)

```
* [program → INTERSECTION ID { decl_list stmt_list } ·, $]
```

Geçişler: —  
Reduce: r1 [$]

### I25 (gelinen sembol: `stmt`)

```
* [stmt_list → stmt_list stmt ·, ALL / IF / PHASE / REPEAT / }]
```

Geçişler: —  
Reduce: r10 [ALL], r10 [IF], r10 [PHASE], r10 [REPEAT], r10 [}]

### I26 (gelinen sembol: `NORTH`)

```
* [dir → NORTH ·, , / GREEN / RED / YELLOW]
```

Geçişler: —  
Reduce: r6 [,], r6 [GREEN], r6 [RED], r6 [YELLOW]

### I27 (gelinen sembol: `SOUTH`)

```
* [dir → SOUTH ·, , / GREEN / RED / YELLOW]
```

Geçişler: —  
Reduce: r7 [,], r7 [GREEN], r7 [RED], r7 [YELLOW]

### I28 (gelinen sembol: `EAST`)

```
* [dir → EAST ·, , / GREEN / RED / YELLOW]
```

Geçişler: —  
Reduce: r8 [,], r8 [GREEN], r8 [RED], r8 [YELLOW]

### I29 (gelinen sembol: `WEST`)

```
* [dir → WEST ·, , / GREEN / RED / YELLOW]
```

Geçişler: —  
Reduce: r9 [,], r9 [GREEN], r9 [RED], r9 [YELLOW]

### I30 (gelinen sembol: `road_list`)

```
* [phase_stmt → PHASE road_list · color duration ;, ALL / IF / PHASE / REPEAT / }]
* [road_list → road_list · , dir, , / GREEN / RED / YELLOW]
  [color → · GREEN, - / NUMBER]
  [color → · YELLOW, - / NUMBER]
  [color → · RED, - / NUMBER]
```

Geçişler: color→I43, ,→I44, GREEN→I45, YELLOW→I46, RED→I47  
Reduce: —

### I31 (gelinen sembol: `dir`)

```
* [road_list → dir ·, , / GREEN / RED / YELLOW]
```

Geçişler: —  
Reduce: r18 [,], r18 [GREEN], r18 [RED], r18 [YELLOW]

### I32 (gelinen sembol: `RED`)

```
* [allred_stmt → ALL RED · duration ;, ALL / IF / PHASE / REPEAT / }]
  [duration → · NUMBER, ;]
  [duration → · - NUMBER, ;]
```

Geçişler: NUMBER→I48, -→I49, duration→I50  
Reduce: —

### I33 (gelinen sembol: `cond`)

```
* [if_stmt → IF cond · block, ALL / IF / PHASE / REPEAT / }]
* [if_stmt → IF cond · block ELSE block, ALL / IF / PHASE / REPEAT / }]
* [if_stmt → IF cond · block ELSE if_stmt, ALL / IF / PHASE / REPEAT / }]
* [cond → cond · OR and_cond, OR / {]
  [block → · { stmt_list }, ALL / ELSE / IF / PHASE / REPEAT / }]
```

Geçişler: block→I51, {→I52, OR→I53  
Reduce: —

### I34 (gelinen sembol: `and_cond`)

```
* [cond → and_cond ·, OR / {]
* [and_cond → and_cond · AND rel, AND / OR / {]
```

Geçişler: AND→I54  
Reduce: r31 [OR], r31 [{]

### I35 (gelinen sembol: `rel`)

```
* [and_cond → rel ·, AND / OR / {]
```

Geçişler: —  
Reduce: r33 [AND], r33 [OR], r33 [{]

### I36 (gelinen sembol: `operand`)

```
* [rel → operand · relop operand, AND / OR / {]
  [relop → · >, NUMBER / QUEUE]
  [relop → · <, NUMBER / QUEUE]
  [relop → · >=, NUMBER / QUEUE]
  [relop → · <=, NUMBER / QUEUE]
  [relop → · ==, NUMBER / QUEUE]
  [relop → · !=, NUMBER / QUEUE]
```

Geçişler: relop→I55, >→I56, <→I57, >=→I58, <=→I59, ==→I60, !=→I61  
Reduce: —

### I37 (gelinen sembol: `(`)

```
* [rel → ( · cond ), AND / OR / {]
  [cond → · cond OR and_cond, ) / OR]
  [cond → · and_cond, ) / OR]
  [and_cond → · and_cond AND rel, ) / AND / OR]
  [and_cond → · rel, ) / AND / OR]
  [rel → · operand relop operand, ) / AND / OR]
  [rel → · ( cond ), ) / AND / OR]
  [operand → · QUEUE dir, != / < / <= / == / > / >=]
  [operand → · NUMBER, != / < / <= / == / > / >=]
```

Geçişler: cond→I62, and_cond→I63, rel→I64, operand→I65, (→I66, QUEUE→I38, NUMBER→I39  
Reduce: —

### I38 (gelinen sembol: `QUEUE`)

```
* [operand → QUEUE · dir, != / < / <= / == / > / >=]
  [dir → · NORTH, != / < / <= / == / > / >=]
  [dir → · SOUTH, != / < / <= / == / > / >=]
  [dir → · EAST, != / < / <= / == / > / >=]
  [dir → · WEST, != / < / <= / == / > / >=]
```

Geçişler: NORTH→I67, SOUTH→I68, EAST→I69, WEST→I70, dir→I71  
Reduce: —

### I39 (gelinen sembol: `NUMBER`)

```
* [operand → NUMBER ·, != / < / <= / == / > / >=]
```

Geçişler: —  
Reduce: r37 [!=], r37 [<], r37 [<=], r37 [==], r37 [>], r37 [>=]

### I40 (gelinen sembol: `NUMBER`)

```
* [repeat_stmt → REPEAT NUMBER · block, ALL / IF / PHASE / REPEAT / }]
  [block → · { stmt_list }, ALL / IF / PHASE / REPEAT / }]
```

Geçişler: {→I72, block→I73  
Reduce: —

### I41 (gelinen sembol: `;`)

```
* [decl → ROAD dir ; ·, ALL / IF / PHASE / REPEAT / ROAD]
```

Geçişler: —  
Reduce: r4 [ALL], r4 [IF], r4 [PHASE], r4 [REPEAT], r4 [ROAD]

### I42 (gelinen sembol: `RATE`)

```
* [decl → ROAD dir RATE · NUMBER ;, ALL / IF / PHASE / REPEAT / ROAD]
```

Geçişler: NUMBER→I74  
Reduce: —

### I43 (gelinen sembol: `color`)

```
* [phase_stmt → PHASE road_list color · duration ;, ALL / IF / PHASE / REPEAT / }]
  [duration → · NUMBER, ;]
  [duration → · - NUMBER, ;]
```

Geçişler: duration→I75, NUMBER→I48, -→I49  
Reduce: —

### I44 (gelinen sembol: `,`)

```
* [road_list → road_list , · dir, , / GREEN / RED / YELLOW]
  [dir → · NORTH, , / GREEN / RED / YELLOW]
  [dir → · SOUTH, , / GREEN / RED / YELLOW]
  [dir → · EAST, , / GREEN / RED / YELLOW]
  [dir → · WEST, , / GREEN / RED / YELLOW]
```

Geçişler: NORTH→I26, SOUTH→I27, EAST→I28, WEST→I29, dir→I76  
Reduce: —

### I45 (gelinen sembol: `GREEN`)

```
* [color → GREEN ·, - / NUMBER]
```

Geçişler: —  
Reduce: r19 [-], r19 [NUMBER]

### I46 (gelinen sembol: `YELLOW`)

```
* [color → YELLOW ·, - / NUMBER]
```

Geçişler: —  
Reduce: r20 [-], r20 [NUMBER]

### I47 (gelinen sembol: `RED`)

```
* [color → RED ·, - / NUMBER]
```

Geçişler: —  
Reduce: r21 [-], r21 [NUMBER]

### I48 (gelinen sembol: `NUMBER`)

```
* [duration → NUMBER ·, ;]
```

Geçişler: —  
Reduce: r22 [;]

### I49 (gelinen sembol: `-`)

```
* [duration → - · NUMBER, ;]
```

Geçişler: NUMBER→I77  
Reduce: —

### I50 (gelinen sembol: `duration`)

```
* [allred_stmt → ALL RED duration · ;, ALL / IF / PHASE / REPEAT / }]
```

Geçişler: ;→I78  
Reduce: —

### I51 (gelinen sembol: `block`)

```
* [if_stmt → IF cond block ·, ALL / IF / PHASE / REPEAT / }]
* [if_stmt → IF cond block · ELSE block, ALL / IF / PHASE / REPEAT / }]
* [if_stmt → IF cond block · ELSE if_stmt, ALL / IF / PHASE / REPEAT / }]
```

Geçişler: ELSE→I79  
Reduce: r25 [ALL], r25 [IF], r25 [PHASE], r25 [REPEAT], r25 [}]

### I52 (gelinen sembol: `{`)

```
* [block → { · stmt_list }, ALL / ELSE / IF / PHASE / REPEAT / }]
  [stmt_list → · stmt_list stmt, ALL / IF / PHASE / REPEAT / }]
  [stmt_list → · stmt, ALL / IF / PHASE / REPEAT / }]
  [stmt → · phase_stmt, ALL / IF / PHASE / REPEAT / }]
  [stmt → · allred_stmt, ALL / IF / PHASE / REPEAT / }]
  [stmt → · if_stmt, ALL / IF / PHASE / REPEAT / }]
  [stmt → · repeat_stmt, ALL / IF / PHASE / REPEAT / }]
  [phase_stmt → · PHASE road_list color duration ;, ALL / IF / PHASE / REPEAT / }]
  [allred_stmt → · ALL RED duration ;, ALL / IF / PHASE / REPEAT / }]
  [if_stmt → · IF cond block, ALL / IF / PHASE / REPEAT / }]
  [if_stmt → · IF cond block ELSE block, ALL / IF / PHASE / REPEAT / }]
  [if_stmt → · IF cond block ELSE if_stmt, ALL / IF / PHASE / REPEAT / }]
  [repeat_stmt → · REPEAT NUMBER block, ALL / IF / PHASE / REPEAT / }]
```

Geçişler: stmt_list→I80, stmt→I10, phase_stmt→I11, allred_stmt→I12, if_stmt→I13, repeat_stmt→I14, PHASE→I15, ALL→I16, IF→I17, REPEAT→I18  
Reduce: —

### I53 (gelinen sembol: `OR`)

```
* [cond → cond OR · and_cond, OR / {]
  [and_cond → · and_cond AND rel, AND / OR / {]
  [and_cond → · rel, AND / OR / {]
  [rel → · operand relop operand, AND / OR / {]
  [rel → · ( cond ), AND / OR / {]
  [operand → · QUEUE dir, != / < / <= / == / > / >=]
  [operand → · NUMBER, != / < / <= / == / > / >=]
```

Geçişler: and_cond→I81, rel→I35, operand→I36, (→I37, QUEUE→I38, NUMBER→I39  
Reduce: —

### I54 (gelinen sembol: `AND`)

```
* [and_cond → and_cond AND · rel, AND / OR / {]
  [rel → · operand relop operand, AND / OR / {]
  [rel → · ( cond ), AND / OR / {]
  [operand → · QUEUE dir, != / < / <= / == / > / >=]
  [operand → · NUMBER, != / < / <= / == / > / >=]
```

Geçişler: rel→I82, operand→I36, (→I37, QUEUE→I38, NUMBER→I39  
Reduce: —

### I55 (gelinen sembol: `relop`)

```
* [rel → operand relop · operand, AND / OR / {]
  [operand → · QUEUE dir, AND / OR / {]
  [operand → · NUMBER, AND / OR / {]
```

Geçişler: operand→I83, QUEUE→I84, NUMBER→I85  
Reduce: —

### I56 (gelinen sembol: `>`)

```
* [relop → > ·, NUMBER / QUEUE]
```

Geçişler: —  
Reduce: r38 [NUMBER], r38 [QUEUE]

### I57 (gelinen sembol: `<`)

```
* [relop → < ·, NUMBER / QUEUE]
```

Geçişler: —  
Reduce: r39 [NUMBER], r39 [QUEUE]

### I58 (gelinen sembol: `>=`)

```
* [relop → >= ·, NUMBER / QUEUE]
```

Geçişler: —  
Reduce: r40 [NUMBER], r40 [QUEUE]

### I59 (gelinen sembol: `<=`)

```
* [relop → <= ·, NUMBER / QUEUE]
```

Geçişler: —  
Reduce: r41 [NUMBER], r41 [QUEUE]

### I60 (gelinen sembol: `==`)

```
* [relop → == ·, NUMBER / QUEUE]
```

Geçişler: —  
Reduce: r42 [NUMBER], r42 [QUEUE]

### I61 (gelinen sembol: `!=`)

```
* [relop → != ·, NUMBER / QUEUE]
```

Geçişler: —  
Reduce: r43 [NUMBER], r43 [QUEUE]

### I62 (gelinen sembol: `cond`)

```
* [cond → cond · OR and_cond, ) / OR]
* [rel → ( cond · ), AND / OR / {]
```

Geçişler: OR→I86, )→I87  
Reduce: —

### I63 (gelinen sembol: `and_cond`)

```
* [cond → and_cond ·, ) / OR]
* [and_cond → and_cond · AND rel, ) / AND / OR]
```

Geçişler: AND→I88  
Reduce: r31 [)], r31 [OR]

### I64 (gelinen sembol: `rel`)

```
* [and_cond → rel ·, ) / AND / OR]
```

Geçişler: —  
Reduce: r33 [)], r33 [AND], r33 [OR]

### I65 (gelinen sembol: `operand`)

```
* [rel → operand · relop operand, ) / AND / OR]
  [relop → · >, NUMBER / QUEUE]
  [relop → · <, NUMBER / QUEUE]
  [relop → · >=, NUMBER / QUEUE]
  [relop → · <=, NUMBER / QUEUE]
  [relop → · ==, NUMBER / QUEUE]
  [relop → · !=, NUMBER / QUEUE]
```

Geçişler: relop→I89, >→I56, <→I57, >=→I58, <=→I59, ==→I60, !=→I61  
Reduce: —

### I66 (gelinen sembol: `(`)

```
* [rel → ( · cond ), ) / AND / OR]
  [cond → · cond OR and_cond, ) / OR]
  [cond → · and_cond, ) / OR]
  [and_cond → · and_cond AND rel, ) / AND / OR]
  [and_cond → · rel, ) / AND / OR]
  [rel → · operand relop operand, ) / AND / OR]
  [rel → · ( cond ), ) / AND / OR]
  [operand → · QUEUE dir, != / < / <= / == / > / >=]
  [operand → · NUMBER, != / < / <= / == / > / >=]
```

Geçişler: cond→I90, and_cond→I63, rel→I64, operand→I65, (→I66, QUEUE→I38, NUMBER→I39  
Reduce: —

### I67 (gelinen sembol: `NORTH`)

```
* [dir → NORTH ·, != / < / <= / == / > / >=]
```

Geçişler: —  
Reduce: r6 [!=], r6 [<], r6 [<=], r6 [==], r6 [>], r6 [>=]

### I68 (gelinen sembol: `SOUTH`)

```
* [dir → SOUTH ·, != / < / <= / == / > / >=]
```

Geçişler: —  
Reduce: r7 [!=], r7 [<], r7 [<=], r7 [==], r7 [>], r7 [>=]

### I69 (gelinen sembol: `EAST`)

```
* [dir → EAST ·, != / < / <= / == / > / >=]
```

Geçişler: —  
Reduce: r8 [!=], r8 [<], r8 [<=], r8 [==], r8 [>], r8 [>=]

### I70 (gelinen sembol: `WEST`)

```
* [dir → WEST ·, != / < / <= / == / > / >=]
```

Geçişler: —  
Reduce: r9 [!=], r9 [<], r9 [<=], r9 [==], r9 [>], r9 [>=]

### I71 (gelinen sembol: `dir`)

```
* [operand → QUEUE dir ·, != / < / <= / == / > / >=]
```

Geçişler: —  
Reduce: r36 [!=], r36 [<], r36 [<=], r36 [==], r36 [>], r36 [>=]

### I72 (gelinen sembol: `{`)

```
* [block → { · stmt_list }, ALL / IF / PHASE / REPEAT / }]
  [stmt_list → · stmt_list stmt, ALL / IF / PHASE / REPEAT / }]
  [stmt_list → · stmt, ALL / IF / PHASE / REPEAT / }]
  [stmt → · phase_stmt, ALL / IF / PHASE / REPEAT / }]
  [stmt → · allred_stmt, ALL / IF / PHASE / REPEAT / }]
  [stmt → · if_stmt, ALL / IF / PHASE / REPEAT / }]
  [stmt → · repeat_stmt, ALL / IF / PHASE / REPEAT / }]
  [phase_stmt → · PHASE road_list color duration ;, ALL / IF / PHASE / REPEAT / }]
  [allred_stmt → · ALL RED duration ;, ALL / IF / PHASE / REPEAT / }]
  [if_stmt → · IF cond block, ALL / IF / PHASE / REPEAT / }]
  [if_stmt → · IF cond block ELSE block, ALL / IF / PHASE / REPEAT / }]
  [if_stmt → · IF cond block ELSE if_stmt, ALL / IF / PHASE / REPEAT / }]
  [repeat_stmt → · REPEAT NUMBER block, ALL / IF / PHASE / REPEAT / }]
```

Geçişler: stmt_list→I91, stmt→I10, phase_stmt→I11, allred_stmt→I12, if_stmt→I13, repeat_stmt→I14, PHASE→I15, ALL→I16, IF→I17, REPEAT→I18  
Reduce: —

### I73 (gelinen sembol: `block`)

```
* [repeat_stmt → REPEAT NUMBER block ·, ALL / IF / PHASE / REPEAT / }]
```

Geçişler: —  
Reduce: r29 [ALL], r29 [IF], r29 [PHASE], r29 [REPEAT], r29 [}]

### I74 (gelinen sembol: `NUMBER`)

```
* [decl → ROAD dir RATE NUMBER · ;, ALL / IF / PHASE / REPEAT / ROAD]
```

Geçişler: ;→I92  
Reduce: —

### I75 (gelinen sembol: `duration`)

```
* [phase_stmt → PHASE road_list color duration · ;, ALL / IF / PHASE / REPEAT / }]
```

Geçişler: ;→I93  
Reduce: —

### I76 (gelinen sembol: `dir`)

```
* [road_list → road_list , dir ·, , / GREEN / RED / YELLOW]
```

Geçişler: —  
Reduce: r17 [,], r17 [GREEN], r17 [RED], r17 [YELLOW]

### I77 (gelinen sembol: `NUMBER`)

```
* [duration → - NUMBER ·, ;]
```

Geçişler: —  
Reduce: r23 [;]

### I78 (gelinen sembol: `;`)

```
* [allred_stmt → ALL RED duration ; ·, ALL / IF / PHASE / REPEAT / }]
```

Geçişler: —  
Reduce: r24 [ALL], r24 [IF], r24 [PHASE], r24 [REPEAT], r24 [}]

### I79 (gelinen sembol: `ELSE`)

```
* [if_stmt → IF cond block ELSE · block, ALL / IF / PHASE / REPEAT / }]
* [if_stmt → IF cond block ELSE · if_stmt, ALL / IF / PHASE / REPEAT / }]
  [if_stmt → · IF cond block, ALL / IF / PHASE / REPEAT / }]
  [if_stmt → · IF cond block ELSE block, ALL / IF / PHASE / REPEAT / }]
  [if_stmt → · IF cond block ELSE if_stmt, ALL / IF / PHASE / REPEAT / }]
  [block → · { stmt_list }, ALL / IF / PHASE / REPEAT / }]
```

Geçişler: IF→I17, block→I94, if_stmt→I95, {→I72  
Reduce: —

### I80 (gelinen sembol: `stmt_list`)

```
* [stmt_list → stmt_list · stmt, ALL / IF / PHASE / REPEAT / }]
* [block → { stmt_list · }, ALL / ELSE / IF / PHASE / REPEAT / }]
  [stmt → · phase_stmt, ALL / IF / PHASE / REPEAT / }]
  [stmt → · allred_stmt, ALL / IF / PHASE / REPEAT / }]
  [stmt → · if_stmt, ALL / IF / PHASE / REPEAT / }]
  [stmt → · repeat_stmt, ALL / IF / PHASE / REPEAT / }]
  [phase_stmt → · PHASE road_list color duration ;, ALL / IF / PHASE / REPEAT / }]
  [allred_stmt → · ALL RED duration ;, ALL / IF / PHASE / REPEAT / }]
  [if_stmt → · IF cond block, ALL / IF / PHASE / REPEAT / }]
  [if_stmt → · IF cond block ELSE block, ALL / IF / PHASE / REPEAT / }]
  [if_stmt → · IF cond block ELSE if_stmt, ALL / IF / PHASE / REPEAT / }]
  [repeat_stmt → · REPEAT NUMBER block, ALL / IF / PHASE / REPEAT / }]
```

Geçişler: stmt→I25, phase_stmt→I11, allred_stmt→I12, if_stmt→I13, repeat_stmt→I14, PHASE→I15, ALL→I16, IF→I17, }→I96, REPEAT→I18  
Reduce: —

### I81 (gelinen sembol: `and_cond`)

```
* [cond → cond OR and_cond ·, OR / {]
* [and_cond → and_cond · AND rel, AND / OR / {]
```

Geçişler: AND→I54  
Reduce: r30 [OR], r30 [{]

### I82 (gelinen sembol: `rel`)

```
* [and_cond → and_cond AND rel ·, AND / OR / {]
```

Geçişler: —  
Reduce: r32 [AND], r32 [OR], r32 [{]

### I83 (gelinen sembol: `operand`)

```
* [rel → operand relop operand ·, AND / OR / {]
```

Geçişler: —  
Reduce: r34 [AND], r34 [OR], r34 [{]

### I84 (gelinen sembol: `QUEUE`)

```
* [operand → QUEUE · dir, AND / OR / {]
  [dir → · NORTH, AND / OR / {]
  [dir → · SOUTH, AND / OR / {]
  [dir → · EAST, AND / OR / {]
  [dir → · WEST, AND / OR / {]
```

Geçişler: NORTH→I97, SOUTH→I98, EAST→I99, WEST→I100, dir→I101  
Reduce: —

### I85 (gelinen sembol: `NUMBER`)

```
* [operand → NUMBER ·, AND / OR / {]
```

Geçişler: —  
Reduce: r37 [AND], r37 [OR], r37 [{]

### I86 (gelinen sembol: `OR`)

```
* [cond → cond OR · and_cond, ) / OR]
  [and_cond → · and_cond AND rel, ) / AND / OR]
  [and_cond → · rel, ) / AND / OR]
  [rel → · operand relop operand, ) / AND / OR]
  [rel → · ( cond ), ) / AND / OR]
  [operand → · QUEUE dir, != / < / <= / == / > / >=]
  [operand → · NUMBER, != / < / <= / == / > / >=]
```

Geçişler: and_cond→I102, rel→I64, operand→I65, (→I66, QUEUE→I38, NUMBER→I39  
Reduce: —

### I87 (gelinen sembol: `)`)

```
* [rel → ( cond ) ·, AND / OR / {]
```

Geçişler: —  
Reduce: r35 [AND], r35 [OR], r35 [{]

### I88 (gelinen sembol: `AND`)

```
* [and_cond → and_cond AND · rel, ) / AND / OR]
  [rel → · operand relop operand, ) / AND / OR]
  [rel → · ( cond ), ) / AND / OR]
  [operand → · QUEUE dir, != / < / <= / == / > / >=]
  [operand → · NUMBER, != / < / <= / == / > / >=]
```

Geçişler: rel→I103, operand→I65, (→I66, QUEUE→I38, NUMBER→I39  
Reduce: —

### I89 (gelinen sembol: `relop`)

```
* [rel → operand relop · operand, ) / AND / OR]
  [operand → · QUEUE dir, ) / AND / OR]
  [operand → · NUMBER, ) / AND / OR]
```

Geçişler: operand→I104, QUEUE→I105, NUMBER→I106  
Reduce: —

### I90 (gelinen sembol: `cond`)

```
* [cond → cond · OR and_cond, ) / OR]
* [rel → ( cond · ), ) / AND / OR]
```

Geçişler: OR→I86, )→I107  
Reduce: —

### I91 (gelinen sembol: `stmt_list`)

```
* [stmt_list → stmt_list · stmt, ALL / IF / PHASE / REPEAT / }]
* [block → { stmt_list · }, ALL / IF / PHASE / REPEAT / }]
  [stmt → · phase_stmt, ALL / IF / PHASE / REPEAT / }]
  [stmt → · allred_stmt, ALL / IF / PHASE / REPEAT / }]
  [stmt → · if_stmt, ALL / IF / PHASE / REPEAT / }]
  [stmt → · repeat_stmt, ALL / IF / PHASE / REPEAT / }]
  [phase_stmt → · PHASE road_list color duration ;, ALL / IF / PHASE / REPEAT / }]
  [allred_stmt → · ALL RED duration ;, ALL / IF / PHASE / REPEAT / }]
  [if_stmt → · IF cond block, ALL / IF / PHASE / REPEAT / }]
  [if_stmt → · IF cond block ELSE block, ALL / IF / PHASE / REPEAT / }]
  [if_stmt → · IF cond block ELSE if_stmt, ALL / IF / PHASE / REPEAT / }]
  [repeat_stmt → · REPEAT NUMBER block, ALL / IF / PHASE / REPEAT / }]
```

Geçişler: stmt→I25, phase_stmt→I11, allred_stmt→I12, if_stmt→I13, repeat_stmt→I14, PHASE→I15, ALL→I16, IF→I17, }→I108, REPEAT→I18  
Reduce: —

### I92 (gelinen sembol: `;`)

```
* [decl → ROAD dir RATE NUMBER ; ·, ALL / IF / PHASE / REPEAT / ROAD]
```

Geçişler: —  
Reduce: r5 [ALL], r5 [IF], r5 [PHASE], r5 [REPEAT], r5 [ROAD]

### I93 (gelinen sembol: `;`)

```
* [phase_stmt → PHASE road_list color duration ; ·, ALL / IF / PHASE / REPEAT / }]
```

Geçişler: —  
Reduce: r16 [ALL], r16 [IF], r16 [PHASE], r16 [REPEAT], r16 [}]

### I94 (gelinen sembol: `block`)

```
* [if_stmt → IF cond block ELSE block ·, ALL / IF / PHASE / REPEAT / }]
```

Geçişler: —  
Reduce: r26 [ALL], r26 [IF], r26 [PHASE], r26 [REPEAT], r26 [}]

### I95 (gelinen sembol: `if_stmt`)

```
* [if_stmt → IF cond block ELSE if_stmt ·, ALL / IF / PHASE / REPEAT / }]
```

Geçişler: —  
Reduce: r27 [ALL], r27 [IF], r27 [PHASE], r27 [REPEAT], r27 [}]

### I96 (gelinen sembol: `}`)

```
* [block → { stmt_list } ·, ALL / ELSE / IF / PHASE / REPEAT / }]
```

Geçişler: —  
Reduce: r28 [ALL], r28 [ELSE], r28 [IF], r28 [PHASE], r28 [REPEAT], r28 [}]

### I97 (gelinen sembol: `NORTH`)

```
* [dir → NORTH ·, AND / OR / {]
```

Geçişler: —  
Reduce: r6 [AND], r6 [OR], r6 [{]

### I98 (gelinen sembol: `SOUTH`)

```
* [dir → SOUTH ·, AND / OR / {]
```

Geçişler: —  
Reduce: r7 [AND], r7 [OR], r7 [{]

### I99 (gelinen sembol: `EAST`)

```
* [dir → EAST ·, AND / OR / {]
```

Geçişler: —  
Reduce: r8 [AND], r8 [OR], r8 [{]

### I100 (gelinen sembol: `WEST`)

```
* [dir → WEST ·, AND / OR / {]
```

Geçişler: —  
Reduce: r9 [AND], r9 [OR], r9 [{]

### I101 (gelinen sembol: `dir`)

```
* [operand → QUEUE dir ·, AND / OR / {]
```

Geçişler: —  
Reduce: r36 [AND], r36 [OR], r36 [{]

### I102 (gelinen sembol: `and_cond`)

```
* [cond → cond OR and_cond ·, ) / OR]
* [and_cond → and_cond · AND rel, ) / AND / OR]
```

Geçişler: AND→I88  
Reduce: r30 [)], r30 [OR]

### I103 (gelinen sembol: `rel`)

```
* [and_cond → and_cond AND rel ·, ) / AND / OR]
```

Geçişler: —  
Reduce: r32 [)], r32 [AND], r32 [OR]

### I104 (gelinen sembol: `operand`)

```
* [rel → operand relop operand ·, ) / AND / OR]
```

Geçişler: —  
Reduce: r34 [)], r34 [AND], r34 [OR]

### I105 (gelinen sembol: `QUEUE`)

```
* [operand → QUEUE · dir, ) / AND / OR]
  [dir → · NORTH, ) / AND / OR]
  [dir → · SOUTH, ) / AND / OR]
  [dir → · EAST, ) / AND / OR]
  [dir → · WEST, ) / AND / OR]
```

Geçişler: NORTH→I109, SOUTH→I110, EAST→I111, WEST→I112, dir→I113  
Reduce: —

### I106 (gelinen sembol: `NUMBER`)

```
* [operand → NUMBER ·, ) / AND / OR]
```

Geçişler: —  
Reduce: r37 [)], r37 [AND], r37 [OR]

### I107 (gelinen sembol: `)`)

```
* [rel → ( cond ) ·, ) / AND / OR]
```

Geçişler: —  
Reduce: r35 [)], r35 [AND], r35 [OR]

### I108 (gelinen sembol: `}`)

```
* [block → { stmt_list } ·, ALL / IF / PHASE / REPEAT / }]
```

Geçişler: —  
Reduce: r28 [ALL], r28 [IF], r28 [PHASE], r28 [REPEAT], r28 [}]

### I109 (gelinen sembol: `NORTH`)

```
* [dir → NORTH ·, ) / AND / OR]
```

Geçişler: —  
Reduce: r6 [)], r6 [AND], r6 [OR]

### I110 (gelinen sembol: `SOUTH`)

```
* [dir → SOUTH ·, ) / AND / OR]
```

Geçişler: —  
Reduce: r7 [)], r7 [AND], r7 [OR]

### I111 (gelinen sembol: `EAST`)

```
* [dir → EAST ·, ) / AND / OR]
```

Geçişler: —  
Reduce: r8 [)], r8 [AND], r8 [OR]

### I112 (gelinen sembol: `WEST`)

```
* [dir → WEST ·, ) / AND / OR]
```

Geçişler: —  
Reduce: r9 [)], r9 [AND], r9 [OR]

### I113 (gelinen sembol: `dir`)

```
* [operand → QUEUE dir ·, ) / AND / OR]
```

Geçişler: —  
Reduce: r36 [)], r36 [AND], r36 [OR]
