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
