import type { Direction } from '../lexer/tokens';

/** RATE yazılmamışsa kullanılan varış oranı (araç/dakika). */
export const DEFAULT_RATE = 5;

export interface RoadInfo {
  dir: Direction;
  line: number;
  rate: number; // araç/dakika
  rateGiven: boolean;
  nodeId: number; // decl düğümü
}

export type SymbolTable = Map<Direction, RoadInfo>;

export type Axis = 'NS' | 'EW';
export const axisOf = (d: Direction): Axis => (d === 'NORTH' || d === 'SOUTH' ? 'NS' : 'EW');
/** Uyumlu çiftler: NORTH–SOUTH ve EAST–WEST. Farklı eksendeki yollar diktir. */
export const arePerpendicular = (a: Direction, b: Direction) => axisOf(a) !== axisOf(b);
