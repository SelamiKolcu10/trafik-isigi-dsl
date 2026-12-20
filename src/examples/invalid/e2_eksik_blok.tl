// e2: IF bloğunun '}' karakteri eksik, programın '}' karakteri bloğu kapatıyor
INTERSECTION main {
  ROAD NORTH;
  ROAD EAST;

  IF QUEUE NORTH > 5 {
    PHASE NORTH GREEN 30;
    PHASE NORTH YELLOW 3;
    ALL RED 2;
}
