/**
 * 4 kollu kavşağın geometrisi (saf TS). Sağdan akan trafik: bir koldan gelen araçlar, sürücünün sağındaki
 * şeritte, durma çizgisinden geriye doğru dizilir. Koordinatlar SVG viewBox'ı içindir (y aşağı).
 */
import type { Direction } from '../../core/pipeline';

export const SIM_SIZE = 520;
export const SIM_C = SIM_SIZE / 2;
/** Yolun yarı genişliği (iki şerit). */
export const ROAD_HALF = 42;
export const CAR_LEN = 16;
export const CAR_W = 11;
const CAR_GAP = 5;
/** Kolda çizilen en fazla araç; fazlası `+n` olarak yazılır. */
export const MAX_CARS = 9;

interface Vec {
  x: number;
  y: number;
}

/** Merkezden kolun dışına doğru birim vektör. */
const OUT: Record<Direction, Vec> = {
  NORTH: { x: 0, y: -1 },
  SOUTH: { x: 0, y: 1 },
  EAST: { x: 1, y: 0 },
  WEST: { x: -1, y: 0 },
};

/** u'yu saat yönünde 90° döndürür (y aşağı koordinatlarda). */
const cw = (u: Vec): Vec => ({ x: -u.y, y: u.x });

export interface ArmGeometry {
  dir: Direction;
  /** Aracın dönüş açısı (derece): araç gövdesi kol boyunca uzanır. */
  angle: number;
  /** Durma çizgisi uçları. */
  stop: [Vec, Vec];
  /** Sinyal kafası konumu (yolun sağ kenarında, durma çizgisinin önünde). */
  signal: Vec;
  /** i. bekleyen aracın merkezi (0 = durma çizgisindeki ilk araç). */
  car(i: number): Vec;
  /** Kol adının ve sayaçların yazıldığı yer (kolun dış ucu). */
  label: Vec;
}

export function armGeometry(dir: Direction): ArmGeometry {
  const u = OUT[dir];
  const v = cw(u);
  const lane = { x: -v.x * (ROAD_HALF / 2), y: -v.y * (ROAD_HALF / 2) };
  const at = (along: number, side: number): Vec => ({
    x: SIM_C + u.x * along - v.x * side,
    y: SIM_C + u.y * along - v.y * side,
  });
  const stopAt = ROAD_HALF + 8;
  return {
    dir,
    angle: dir === 'NORTH' || dir === 'SOUTH' ? 90 : 0,
    stop: [at(stopAt, 0), at(stopAt, ROAD_HALF)],
    signal: at(stopAt + 4, ROAD_HALF + 18),
    car: (i) => ({
      x: SIM_C + u.x * (stopAt + 6 + CAR_LEN / 2 + i * (CAR_LEN + CAR_GAP)) + lane.x,
      y: SIM_C + u.y * (stopAt + 6 + CAR_LEN / 2 + i * (CAR_LEN + CAR_GAP)) + lane.y,
    }),
    label: at(SIM_C - 28, -ROAD_HALF - 46),
  };
}
