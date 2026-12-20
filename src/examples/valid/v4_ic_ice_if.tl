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
