import { memo, useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import type { Direction } from '../../core/pipeline';
import { ExportButtons } from '../components/ExportButtons';
import { PanelHeader } from '../components/PanelHeader';
import { describeEvent, runReplayOf, type RunReplay, type TimedEvent } from '../logic/run-replay';
import { appStore, useApp } from '../store';

const PAD_L = 64;
const PAD_R = 64;
const PAD_T = 8;
const ROW_H = 14;
const ROW_GAP = 4;
const CHART_GAP = 22;
const AXIS_H = 22;

/** Yol rengi kimliği izler (sabit sıra), sıralamayı değil. */
const ROAD_SLOT: Record<Direction, number> = { NORTH: 1, SOUTH: 2, EAST: 3, WEST: 4 };

/** Kutunun boyutu (grafik piksel ölçüsünde çizilir ki yazılar bozulmasın). */
function useSize<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, size] as const;
}

const niceMax = (m: number) => (m <= 4 ? 4 : m <= 10 ? 10 : Math.ceil(m / 5) * 5);

function seekRun(t: number) {
  const s = appStore.getState();
  if (s.stage !== 'run') s.setStage('run');
  appStore.getState().seek(t);
}

function Charts({ r, t, width, height, svgRef }: { r: RunReplay; t: number; width: number; height: number; svgRef: RefObject<SVGSVGElement | null> }) {
  const [hover, setHover] = useState<number | undefined>();
  const T = Math.max(r.duration, 1);
  const plotW = Math.max(width - PAD_L - PAD_R, 10);
  const x = (s: number) => PAD_L + (s / T) * plotW;
  const ganttH = r.roads.length * (ROW_H + ROW_GAP);
  const qTop = PAD_T + ganttH + CHART_GAP;
  const qH = Math.max(height - qTop - AXIS_H, 40);
  const qMax = niceMax(r.maxQueue);
  const y = (q: number) => qTop + qH - (q / qMax) * qH;
  const ticks = [0, qMax / 2, qMax];
  const xTicks = Array.from({ length: 6 }, (_, i) => Math.round((T * i) / 5));

  const paths = r.roads.map((d) => ({
    d,
    path: r.samples.map((s, i) => `${i ? 'L' : 'M'}${x(s.time).toFixed(1)},${y(s.queues[d] ?? 0).toFixed(1)}`).join(''),
  }));

  // Çizgi sonu etiketleri: aynı değerde bitenler üst üste binmesin diye en az 13px aralıkla dizilir.
  const labelYs = r.roads
    .map((d) => ({ d, ly: y(r.samples.at(-1)?.queues[d] ?? 0) }))
    .sort((p, q) => p.ly - q.ly);
  for (let i = 1; i < labelYs.length; i++) labelYs[i].ly = Math.max(labelYs[i].ly, labelYs[i - 1].ly + 13);
  const overflow = labelYs.at(-1) ? labelYs.at(-1)!.ly - (qTop + qH) : 0;
  if (overflow > 0) for (const l of labelYs) l.ly -= overflow;

  const tAt = (clientX: number, el: SVGSVGElement) => {
    const px = clientX - el.getBoundingClientRect().left;
    return Math.round(Math.max(0, Math.min(1, (px - PAD_L) / plotW)) * r.duration);
  };
  const hs = hover !== undefined ? r.samples[hover] : undefined;

  return (
    <div className="tl-charts">
      <svg
        ref={svgRef}
        width={width}
        height={height}
        className="tl-svg"
        role="img"
        aria-label="Faz Gantt şeması ve zamana göre kuyruk grafiği"
        onMouseMove={(e) => setHover(tAt(e.clientX, e.currentTarget))}
        onMouseLeave={() => setHover(undefined)}
        onClick={(e) => seekRun(tAt(e.clientX, e.currentTarget))}
      >
        {/* Gantt */}
        {r.roads.map((d, i) => {
          const y0 = PAD_T + i * (ROW_H + ROW_GAP);
          return (
            <g key={d}>
              <text x={PAD_L - 8} y={y0 + ROW_H - 3} className="tl-axis-label" textAnchor="end">
                {d}
              </text>
              {(r.lightSpans[d] ?? []).map((s) => (
                <rect
                  key={s.from}
                  x={x(s.from)}
                  y={y0}
                  width={Math.max(x(s.to) - x(s.from) - 1, 0.5)}
                  height={ROW_H}
                  rx={2}
                  className={`gantt gantt-${s.light}`}
                />
              ))}
            </g>
          );
        })}

        {/* Kuyruk grafiği */}
        {ticks.map((q) => (
          <g key={q}>
            <line x1={PAD_L} x2={PAD_L + plotW} y1={y(q)} y2={y(q)} className="tl-grid" />
            <text x={PAD_L - 8} y={y(q) + 4} className="tl-axis-label" textAnchor="end">
              {q}
            </text>
          </g>
        ))}
        <text x={PAD_L - 8} y={qTop - 8} className="tl-axis-title" textAnchor="end">
          kuyruk
        </text>
        {xTicks.map((s) => (
          <text key={s} x={x(s)} y={qTop + qH + 16} className="tl-axis-label" textAnchor="middle">
            {s} sn
          </text>
        ))}
        {paths.map(({ d, path }) => (
          <path key={d} d={path} className={`tl-line road-${ROAD_SLOT[d]}`} />
        ))}
        {/* Doğrudan etiketler: çizginin sonunda yol adı (renk tek başına kimlik taşımasın) */}
        {labelYs.map(({ d, ly }) => {
          return (
            <text key={d} x={PAD_L + plotW + 6} y={ly + 4} className="tl-direct">
              <tspan className={`tl-swatch road-${ROAD_SLOT[d]}`}>■</tspan> {d}
            </text>
          );
        })}

        {/* İmleç ve hover */}
        <line x1={x(t)} x2={x(t)} y1={PAD_T - 4} y2={qTop + qH} className="tl-cursor" />
        {hover !== undefined && <line x1={x(hover)} x2={x(hover)} y1={PAD_T - 4} y2={qTop + qH} className="tl-hover" />}
        {hs &&
          r.roads.map((d) => (
            <circle key={d} cx={x(hover!)} cy={y(hs.queues[d] ?? 0)} r={4} className={`tl-dot road-${ROAD_SLOT[d]}`} />
          ))}
      </svg>

      {hs && (
        <div className="tl-tip" style={{ left: Math.min(x(hover!) + 12, width - 170) }}>
          <p className="tl-tip-t">t = {hover} sn</p>
          {r.roads.map((d) => (
            <p key={d}>
              <span className={`tl-swatch road-${ROAD_SLOT[d]}`}>■</span> {d}{' '}
              <span className="muted">{hs.lights[d] === 'GREEN' ? 'yeşil' : hs.lights[d] === 'YELLOW' ? 'sarı' : 'kırmızı'}</span>{' '}
              <strong>{hs.queues[d] ?? 0}</strong>
            </p>
          ))}
        </div>
      )}
    </div>
  );
}

const LogRow = memo(function LogRow({ e, active }: { e: TimedEvent; active: boolean }) {
  return (
    <li className={`log-row log-${e.type}${active ? ' is-active' : ''}`} onClick={() => seekRun(e.time)}>
      <span className="log-t">{e.time} sn</span>
      <span className="log-line">s.{e.line}</span>
      <span className="log-msg">{describeEvent(e)}</span>
    </li>
  );
});

export function TimelinePanel() {
  const compiled = useApp((s) => s.compiled);
  const stage = useApp((s) => s.stage);
  const cursor = useApp((s) => s.cursor);
  const r = runReplayOf(compiled);
  const [box, { w: width, h: hbox }] = useSize<HTMLDivElement>();
  const log = useRef<HTMLOListElement>(null);
  const chartRef = useRef<SVGSVGElement>(null);

  const t = stage === 'run' ? Math.max(cursor, 0) : r.duration;
  const activeIdx = stage === 'run' && cursor >= 0 ? r.eventIndexAt[Math.min(t, r.eventIndexAt.length - 1)] : -1;

  useEffect(() => {
    if (activeIdx >= 0) log.current?.children[activeIdx]?.scrollIntoView({ block: 'nearest' });
  }, [activeIdx]);

  if (!compiled.ok)
    return (
      <section className="panel panel-timeline" aria-label="Zaman çizelgesi">
        <PanelHeader title="Zaman çizelgesi" />
        <p className="empty">Program derlenemediği için zaman çizelgesi yok.</p>
      </section>
    );

  const sum = r.summary;
  return (
    <section className="panel panel-timeline" aria-label="Zaman çizelgesi ve rapor">
      <PanelHeader title="Zaman çizelgesi" meta={`${r.duration} sn · ${r.events.length} olay`}>
        <ExportButtons svgRef={chartRef} part="zaman-cizelgesi" />
        <span className="tl-legend" aria-label="Işık renkleri">
          <i className="gantt-GREEN" /> yeşil <i className="gantt-YELLOW" /> sarı <i className="gantt-RED" /> kırmızı
        </span>
      </PanelHeader>
      <div className="tl-body">
        <div className="tl-chart-box" ref={box}>
          {width > 0 && hbox > 0 && <Charts r={r} t={t} width={width} height={hbox} svgRef={chartRef} />}
        </div>
        <aside className="tl-side">
          {sum && (
            <div className="tl-stats">
              <div className="stat">
                <span className="stat-v">{sum.totalPassed}</span>
                <span className="stat-k">geçen araç</span>
              </div>
              <div className="stat">
                <span className="stat-v">{sum.avgWait.toFixed(1)} sn</span>
                <span className="stat-k">ort. bekleme</span>
              </div>
              <div className="stat">
                <span className="stat-v">{sum.time} sn</span>
                <span className="stat-k">toplam süre</span>
              </div>
            </div>
          )}
          {sum && (
            <table className="trace tl-sum" aria-label="Yol bazında özet">
              <thead>
                <tr>
                  <th>Yol</th>
                  <th>Gelen</th>
                  <th>Geçen</th>
                  <th>Bekleyen</th>
                  <th>Ort. bekleme</th>
                </tr>
              </thead>
              <tbody>
                {sum.roads.map((x) => (
                  <tr key={x.dir}>
                    <td>
                      <span className={`tl-swatch road-${ROAD_SLOT[x.dir]}`}>■</span> {x.dir}
                    </td>
                    <td className="c-num">{x.arrived}</td>
                    <td className="c-num">{x.passed}</td>
                    <td className="c-num">{x.waiting}</td>
                    <td className="c-num">{x.avgWait.toFixed(1)} sn</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <p className="ai-sub">Olay günlüğü</p>
          <ol className="log" ref={log}>
            {r.events.map((e, i) => (
              <LogRow key={i} e={e} active={i === activeIdx} />
            ))}
          </ol>
        </aside>
      </div>
    </section>
  );
}
