import { useEffect, useMemo, useRef } from 'react';
import { getTable, lalrStateCount } from '../../core/pipeline';
import { ExportButtons } from '../components/ExportButtons';
import { Icon } from '../components/Icon';
import { PanelHeader } from '../components/PanelHeader';
import { useZoom } from '../components/useZoom';
import { AUTO_R, autoEdgePath, groupItems, layoutAutomaton } from '../logic/automaton-layout';
import { stepView } from '../logic/replay';
import { appStore, useApp } from '../store';

export function AutomatonPanel() {
  const compiled = useApp((s) => s.compiled);
  const stage = useApp((s) => s.stage);
  const cursor = useApp((s) => s.cursor);
  const selectedState = useApp((s) => s.selectedState);
  const { selectState } = appStore.getState();

  const { automaton, table, grammar } = getTable();
  const layout = useMemo(() => layoutAutomaton(automaton), [automaton]);
  const lalr = useMemo(() => lalrStateCount(automaton), [automaton]);

  const svgRef = useRef<SVGSVGElement>(null);
  const gRef = useRef<SVGGElement>(null);
  const { fit, reveal, focus } = useZoom(svgRef, gRef, 1.6);
  const bounds = useMemo(() => ({ minX: 0, minY: 0, maxX: layout.width, maxY: layout.height }), [layout]);

  const view = stage === 'parse' ? stepView(compiled, 'parse', cursor) : {};
  const step = stage === 'parse' && cursor >= 0 ? compiled.parse?.steps[cursor] : undefined;
  const onStack = new Set(step?.stateStack ?? []);
  const active = view.activeState;
  const shown = selectedState ?? active ?? 0;

  // Açılışta okunabilir ölçek: aktif durum (yoksa I0) ortada. Bütün graf için "Sığdır".
  const activeRef = useRef(active);
  activeRef.current = active;
  useEffect(() => {
    const n = layout.nodes[activeRef.current ?? 0];
    focus(n.x, n.y, 1.1);
  }, [focus, layout]);
  useEffect(() => {
    if (active === undefined) return;
    const n = layout.nodes[active];
    reveal(n.x, n.y);
  }, [active, layout, reveal]);

  const items = useMemo(() => groupItems(automaton.states[shown], grammar), [automaton, grammar, shown]);
  const outgoing = [...automaton.transitions[shown]];
  const st = automaton.states[shown];

  return (
    <section className="panel panel-automaton" aria-label="LR(1) otomatı">
      <PanelHeader
        meta={`${automaton.states.length} durum · LALR ${lalr} · ${table.conflicts.length} çakışma`}
      >
        <ExportButtons svgRef={svgRef} part="lr1-otomat" fullContent />
        <button className="btn" onClick={() => fit(bounds)} title="Grafı pencereye sığdır">
          <Icon name="fit" /> Sığdır
        </button>
      </PanelHeader>

      <div className="auto-body">
        <div className="auto-stage">
          <svg
            ref={svgRef}
            className="tree-svg auto-svg"
            role="img"
            aria-label="Kanonik LR(1) item set grafı"
            onClick={(e) => {
              if (e.target === e.currentTarget) selectState(undefined);
            }}
          >
            <defs>
              <marker id="auto-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                <path d="M0 0L10 5L0 10z" className="auto-arrowhead" />
              </marker>
            </defs>
            <g ref={gRef}>
              <g className="auto-edges">
                {layout.edges.map((e) => {
                  const from = layout.nodes[e.from];
                  const to = layout.nodes[e.to];
                  const hot = e.from === shown;
                  return (
                    <path
                      key={`${e.from}-${e.symbol}`}
                      d={autoEdgePath(from, to, e.back)}
                      className={hot ? 'auto-edge is-hot' : 'auto-edge'}
                      markerEnd={hot ? 'url(#auto-arrow)' : undefined}
                    />
                  );
                })}
              </g>
              <g className="auto-nodes">
                {layout.nodes.map((n) => {
                  const cls = [
                    'auto-node',
                    onStack.has(n.id) && 'is-stack',
                    n.id === active && 'is-active',
                    n.id === active && view.isError && 'is-error',
                    n.id === shown && 'is-shown',
                  ]
                    .filter(Boolean)
                    .join(' ');
                  return (
                    <g
                      key={n.id}
                      className={cls}
                      transform={`translate(${n.x},${n.y})`}
                      onClick={() => selectState(n.id === selectedState ? undefined : n.id)}
                    >
                      <title>{`I${n.id}${n.accessSymbol ? ` ← ${n.accessSymbol}` : ''}`}</title>
                      <circle r={AUTO_R} />
                      <text y={4}>{n.id}</text>
                    </g>
                  );
                })}
              </g>
            </g>
          </svg>
          <p className="auto-legend">
            <span className="lg lg-active" /> aktif durum <span className="lg lg-stack" /> yığındaki durumlar
            <span className="lg lg-shown" /> incelenen
          </p>
        </div>

        <aside className="auto-items" aria-live="polite">
          <p className="ai-title">
            I<sub>{shown}</sub>
            {st.accessSymbol && (
              <span className="muted">
                {' '}
                ← <code>{st.accessSymbol}</code> ile gelinir
              </span>
            )}
            {selectedState !== undefined && (
              <button className="link-btn" onClick={() => selectState(undefined)}>
                aktife dön
              </button>
            )}
          </p>
          <ul className="item-list">
            {items.map((r) => (
              <li key={`${r.prod}.${r.dot}`} className={r.kernel ? 'item is-kernel' : 'item'}>
                <code>{r.text}</code>
              </li>
            ))}
          </ul>
          {outgoing.length > 0 && (
            <>
              <p className="ai-sub">Geçişler</p>
              <p className="chips">
                {outgoing.map(([sym, to]) => (
                  <button key={sym} className="chip chip-btn" onClick={() => selectState(to)}>
                    <code>{sym}</code> → I{to}
                  </button>
                ))}
              </p>
            </>
          )}
        </aside>
      </div>
    </section>
  );
}
