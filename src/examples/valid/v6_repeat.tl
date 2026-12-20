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
