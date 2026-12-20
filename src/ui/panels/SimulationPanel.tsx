import { useMemo } from 'react';
import { DIRECTIONS, type Direction, type Light } from '../../core/pipeline';
import { PanelHeader } from '../components/PanelHeader';
import { CAR_LEN, CAR_W, MAX_CARS, ROAD_HALF, SIM_C, SIM_SIZE, armGeometry } from '../logic/intersection-layout';
import { activeEventAt, describeEvent, eventProgress, runReplayOf } from '../logic/run-replay';
import { useApp } from '../store';

const LIGHT_TR: Record<Light, string> = { GREEN: 'yeşil', YELLOW: 'sarı', RED: 'kırmızı' };
const ORDER: Light[] = ['RED', 'YELLOW', 'GREEN'];

function Signal({ x, y, light, horizontal }: { x: number; y: number; light?: Light; horizontal: boolean }) {
  const w = horizontal ? 42 : 16;
  const h = horizontal ? 16 : 42;
  return (
    <g className="sig" transform={`translate(${x},${y})`}>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={4} className="sig-box" />
      {ORDER.map((l, i) => {
        const off = (i - 1) * 13;
        return (
          <circle
            key={l}
            cx={horizontal ? off : 0}
            cy={horizontal ? 0 : off}
            r={5}
            className={`lamp lamp-${l}${light === l ? ' is-on' : ''}`}
          />
        );
      })}
    </g>
  );
}

export function SimulationPanel() {
  const compiled = useApp((s) => s.compiled);
  const stage = useApp((s) => s.stage);
  const cursor = useApp((s) => s.cursor);
  const r = runReplayOf(compiled);
  const arms = useMemo(() => DIRECTIONS.map(armGeometry), []);

  if (!compiled.ok)
    return (
      <section className="panel panel-sim" aria-label="Simülasyon">
        <PanelHeader title="Kavşak simülasyonu" />
        <p className="empty">Program derlenemediği için simülasyon çalıştırılmadı. Üst şeritte kırmızı işaretli aşamadaki hatayı düzeltin.</p>
      </section>
    );

  // Çalıştırma aşaması dışında son durum gösterilir.
  const t = stage === 'run' ? Math.max(cursor, 0) : r.duration;
  const sample = r.samples[Math.min(t, r.samples.length - 1)];
  const ev = stage === 'run' && cursor < 0 ? undefined : activeEventAt(r, t);
  const prog = eventProgress(ev, t);
  const failed = ev?.type === 'error';
  const defined = new Set<Direction>(r.roads);

  return (
    <section className="panel panel-sim" aria-label="Simülasyon">
      <PanelHeader title="Kavşak simülasyonu" meta={`t = ${t} / ${r.duration} sn`} />

      <div className={`sim-now${failed ? ' is-error' : ''}`} aria-live="polite">
        {ev ? (
          <>
            <span className="sim-line">Satır {ev.line}</span>
            <code>{describeEvent(ev)}</code>
            {prog && <span className="muted">{prog}</span>}
          </>
        ) : (
          <span className="muted">▶ ile simülasyonu başlatın: her adım 1 saniye.</span>
        )}
      </div>

      <div className="sim-stage">
        <svg className="sim-svg" viewBox={`0 0 ${SIM_SIZE} ${SIM_SIZE}`} preserveAspectRatio="xMidYMid meet" role="img" aria-label="Kavşak simülasyonu">
          {/* Yollar */}
          <rect x={SIM_C - ROAD_HALF} y={0} width={ROAD_HALF * 2} height={SIM_SIZE} className="road" />
          <rect x={0} y={SIM_C - ROAD_HALF} width={SIM_SIZE} height={ROAD_HALF * 2} className="road" />
          <rect x={SIM_C - ROAD_HALF} y={SIM_C - ROAD_HALF} width={ROAD_HALF * 2} height={ROAD_HALF * 2} className="road-box" />
          <path
            className="lane-mark"
            d={`M ${SIM_C} 0 V ${SIM_C - ROAD_HALF} M ${SIM_C} ${SIM_C + ROAD_HALF} V ${SIM_SIZE} M 0 ${SIM_C} H ${SIM_C - ROAD_HALF} M ${SIM_C + ROAD_HALF} ${SIM_C} H ${SIM_SIZE}`}
          />

          {arms.map((a) => {
            const on = defined.has(a.dir);
            const light = sample?.lights[a.dir] as Light | undefined;
            const q = sample?.queues[a.dir] ?? 0;
            const shown = Math.min(q, MAX_CARS);
            const horizontal = a.dir === 'NORTH' || a.dir === 'SOUTH';
            return (
              <g key={a.dir} className={on ? `arm light-${light ?? 'RED'}` : 'arm is-undefined'}>
                <line x1={a.stop[0].x} y1={a.stop[0].y} x2={a.stop[1].x} y2={a.stop[1].y} className="stop-line" />
                {on && (
                  <>
                    <Signal x={a.signal.x} y={a.signal.y} light={light} horizontal={horizontal} />
                    {Array.from({ length: shown }, (_, i) => {
                      const p = a.car(i);
                      return (
                        <rect
                          key={i}
                          className="car"
                          x={-CAR_LEN / 2}
                          y={-CAR_W / 2}
                          width={CAR_LEN}
                          height={CAR_W}
                          rx={3}
                          style={{ transform: `translate(${p.x}px, ${p.y}px) rotate(${a.angle}deg)` }}
                        />
                      );
                    })}
                    {q > MAX_CARS && (
                      <text x={a.car(MAX_CARS).x} y={a.car(MAX_CARS).y + 4} className="car-more">
                        +{q - MAX_CARS}
                      </text>
                    )}
                  </>
                )}
                <text x={a.label.x} y={a.label.y} className="arm-label">
                  {a.dir}
                </text>
                <text x={a.label.x} y={a.label.y + 16} className="arm-sub">
                  {on ? `${light ? LIGHT_TR[light] : '—'} · kuyruk ${q}` : 'tanımsız'}
                </text>
              </g>
            );
          })}
        </svg>

        {failed && ev.type === 'error' && (
          <p className="sim-error" role="alert">
            Çalışma zamanı hatası (satır {ev.error.line}): {ev.error.message}. Simülasyon durdu.
          </p>
        )}
      </div>
    </section>
  );
}
