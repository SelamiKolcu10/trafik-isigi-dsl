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
