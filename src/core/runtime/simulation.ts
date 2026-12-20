import { DIRECTIONS, type Direction } from '../lexer/tokens';
import type { SymbolTable } from '../semantic/symbol-table';

export type Light = 'GREEN' | 'YELLOW' | 'RED';
export type Lights = Partial<Record<Direction, Light>>;
export type Queues = Partial<Record<Direction, number>>;

/** Yeşil yanan yoldan kaç saniyede bir araç geçer. */
export const DISCHARGE_INTERVAL = 2;
export const DEFAULT_SEED = 42;

export interface RoadSim {
  dir: Direction;
  rate: number; // araç/dakika
  light: Light;
  queue: number[]; // bekleyen araçların varış zamanları (FIFO)
  greenFor: number; // kesintisiz yeşil süresi (sn)
  arrived: number;
  passed: number;
  totalWait: number;
}

export interface SimSample {
  time: number;
  lights: Lights;
  queues: Queues;
}

export interface Sim {
  time: number; // sn
  roads: RoadSim[]; // NORTH, SOUTH, EAST, WEST sırasıyla (tanımlı olanlar)
  rand: () => number;
  /** Her saniyenin sonundaki durum (kuyruk grafiği ve animasyon için). history[0] = t=0 */
  history: SimSample[];
}

export interface RoadSummary {
  dir: Direction;
  arrived: number;
  passed: number;
  waiting: number;
  avgWait: number;
}

export interface SimSummary {
  time: number;
  roads: RoadSummary[];
  totalPassed: number;
  avgWait: number;
}

/** Tekrarlanabilir testler için küçük ve hızlı tohumlu PRNG (mulberry32). */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function lightsOf(sim: Sim): Lights {
  return Object.fromEntries(sim.roads.map((r) => [r.dir, r.light]));
}

export function queuesOf(sim: Sim): Queues {
  return Object.fromEntries(sim.roads.map((r) => [r.dir, r.queue.length]));
}

const sample = (sim: Sim): SimSample => ({ time: sim.time, lights: lightsOf(sim), queues: queuesOf(sim) });

export function createSim(symbols: SymbolTable, seed = DEFAULT_SEED): Sim {
  const roads: RoadSim[] = DIRECTIONS.filter((d) => symbols.has(d)).map((d) => ({
    dir: d,
    rate: symbols.get(d)!.rate,
    light: 'RED',
    queue: [],
    greenFor: 0,
    arrived: 0,
    passed: 0,
    totalWait: 0,
  }));
  const sim: Sim = { time: 0, roads, rand: mulberry32(seed), history: [] };
  sim.history.push(sample(sim));
  return sim;
}

export function queueOf(sim: Sim, dir: Direction): number {
  return sim.roads.find((r) => r.dir === dir)?.queue.length ?? 0;
}

/** Fazda adı geçmeyen yollar kırmızı olur. */
export function setLights(sim: Sim, lights: Lights): void {
  for (const r of sim.roads) {
    const next = lights[r.dir] ?? 'RED';
    if (next !== 'GREEN' || r.light !== 'GREEN') r.greenFor = 0;
    r.light = next;
  }
  sim.history[sim.history.length - 1] = sample(sim);
}

/** 1 saniyelik adım: önce varışlar (olasılık rate/60), sonra yeşil yollardan geçiş. */
function tick(sim: Sim): void {
  for (const r of sim.roads) {
    if (sim.rand() < r.rate / 60) {
      r.queue.push(sim.time);
      r.arrived++;
    }
  }
  for (const r of sim.roads) {
    if (r.light !== 'GREEN') continue;
    r.greenFor++;
    if (r.greenFor % DISCHARGE_INTERVAL === 0 && r.queue.length) {
      const arrivedAt = r.queue.shift()!;
      r.passed++;
      r.totalWait += sim.time + 1 - arrivedAt;
    }
  }
  sim.time++;
  sim.history.push(sample(sim));
}

export function advance(sim: Sim, seconds: number): void {
  for (let s = 0; s < seconds; s++) tick(sim);
}

export function summarize(sim: Sim): SimSummary {
  const roads = sim.roads.map((r) => ({
    dir: r.dir,
    arrived: r.arrived,
    passed: r.passed,
    waiting: r.queue.length,
    avgWait: r.passed ? r.totalWait / r.passed : 0,
  }));
  const totalPassed = roads.reduce((s, r) => s + r.passed, 0);
  const totalWait = sim.roads.reduce((s, r) => s + r.totalWait, 0);
  return { time: sim.time, roads, totalPassed, avgWait: totalPassed ? totalWait / totalPassed : 0 };
}
