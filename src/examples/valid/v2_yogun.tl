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
