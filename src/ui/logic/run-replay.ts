/**
 * Çalıştırma aşamasının oynatma verisi (saf TS). Adım = 1 simülasyon saniyesi: cursor t → samples[t].
 * Program her derlemede bir kez çalıştırılır; sonuç `compiled` nesnesine bağlı önbellekte tutulur.
 */
import {
  DIRECTIONS, run, type CompileError, type Compiled, type Direction, type ExecEvent, type Light, type SimSample,
  type SimSummary,
} from '../../core/pipeline';

/** 'end' dışındaki olaylar (hepsi zamanlı ve bir düğüme bağlı). */
export type TimedEvent = Exclude<ExecEvent, { type: 'end' }>;

export interface LightSpan {
  from: number;
  to: number; // dahil değil
  light: Light;
}

export interface RunReplay {
  samples: SimSample[];
  events: TimedEvent[];
  /** eventIndexAt[t] = zamanı ≤ t olan son olayın indeksi (yoksa -1). */
  eventIndexAt: number[];
  /** Tanımlı yollar (NORTH, SOUTH, EAST, WEST sırasıyla). */
  roads: Direction[];
  lightSpans: Partial<Record<Direction, LightSpan[]>>;
  maxQueue: number;
  /** Toplam süre (sn) = samples.length - 1. */
  duration: number;
  summary?: SimSummary;
  error?: CompileError;
}

const EMPTY: RunReplay = { samples: [], events: [], eventIndexAt: [], roads: [], lightSpans: {}, maxQueue: 0, duration: 0 };

export function buildRunReplay(result: ReturnType<typeof run> | undefined): RunReplay {
  if (!result) return EMPTY;
  const samples = result.sim.history;
  const events = result.events.filter((e): e is TimedEvent => e.type !== 'end');
  const duration = samples.length - 1;

  const eventIndexAt: number[] = [];
  let k = -1;
  for (let t = 0; t <= duration; t++) {
    while (k + 1 < events.length && events[k + 1].time <= t) k++;
    eventIndexAt.push(k);
  }

  const roads = DIRECTIONS.filter((d) => samples[0] && d in samples[0].lights);
  const lightSpans: RunReplay['lightSpans'] = {};
  for (const d of roads) {
    const spans: LightSpan[] = [];
    // samples[t].lights = [t, t+1) aralığındaki ışık. Son örnek (t = duration) yalnızca bitiş anıdır.
    const last = Math.max(duration, 1);
    for (let t = 0; t < last; t++) {
      const light = (samples[Math.min(t, duration)].lights[d] ?? 'RED') as Light;
      const prev = spans.at(-1);
      if (prev && prev.light === light && prev.to === t) prev.to = t + 1;
      else spans.push({ from: t, to: t + 1, light });
    }
    lightSpans[d] = spans;
  }

  let maxQueue = 0;
  for (const s of samples) for (const q of Object.values(s.queues)) maxQueue = Math.max(maxQueue, q ?? 0);

  return { samples, events, eventIndexAt, roads, lightSpans, maxQueue, duration, summary: result.summary, error: result.error };
}

const cache = new WeakMap<Compiled, RunReplay>();

/** Derleme başarılıysa programı bir kez çalıştırır (önbellekli); değilse boş oynatma. */
export function runReplayOf(c: Compiled): RunReplay {
  let r = cache.get(c);
  if (!r) {
    let result: ReturnType<typeof run> | undefined;
    if (c.ok) {
      try {
        result = run(c);
      } catch {
        result = undefined;
      }
    }
    r = buildRunReplay(result);
    cache.set(c, r);
  }
  return r;
}

export function activeEventAt(r: RunReplay, t: number): TimedEvent | undefined {
  if (t < 0) return undefined;
  const i = r.eventIndexAt[Math.min(t, r.eventIndexAt.length - 1)];
  return i >= 0 ? r.events[i] : undefined;
}

/** Olayın tek satırlık açıklaması (günlük, adım çubuğu, simülasyon başlığı). */
export function describeEvent(e: TimedEvent): string {
  switch (e.type) {
    case 'phase':
      return `PHASE ${e.roads.join(', ')} ${e.color} ${e.duration}`;
    case 'allred':
      return `ALL RED ${e.duration}`;
    case 'if': {
      const branch = { then: 'IF bloğu', else: 'ELSE bloğu', 'else-if': 'ELSE IF', skip: 'atlandı' }[e.branch];
      return `IF ${e.detail} → ${branch}`;
    }
    case 'repeat':
      return `REPEAT ${e.iteration}/${e.total}`;
    case 'error':
      return `HATA: ${e.error.message}`;
  }
}

/** Süreli deyimlerde geçen süre: `12/30 sn`. */
export function eventProgress(e: TimedEvent | undefined, t: number): string | undefined {
  if (!e || (e.type !== 'phase' && e.type !== 'allred')) return undefined;
  return `${Math.min(t - e.time, e.duration)}/${e.duration} sn`;
}
