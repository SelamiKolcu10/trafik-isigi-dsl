import { useMemo, useRef } from 'react';
import { classOf, DFA_STATES, FINAL_STATES, SKIP_STATES, type DfaState } from '../../core/pipeline';
import { ExportButtons } from '../components/ExportButtons';
import { PanelHeader } from '../components/PanelHeader';
import { DFA_HEIGHT, DFA_LAYOUT, DFA_R, DFA_WIDTH, dfaEdges, edgeGeometry } from '../logic/dfa-layout';
import { stepView } from '../logic/replay';
import { useApp } from '../store';

const SHORT: Partial<Record<DfaState, string>> = { COMMENT: 'COMM', ACCEPT: 'ACC', ERROR: 'ERR' };

const showChar = (ch: string) => (ch === '' ? 'EOF' : ch === '\n' ? '\\n' : ch === ' ' ? '␠' : ch === '\t' ? '\\t' : ch === '\r' ? '\\r' : ch);

export function ScannerPanel() {
  const compiled = useApp((s) => s.compiled);
  const stage = useApp((s) => s.stage);
  const cursor = useApp((s) => s.cursor);
  const edges = useMemo(dfaEdges, []);
  const svgRef = useRef<SVGSVGElement>(null);

  const scanning = stage === 'scan';
  const view = scanning ? stepView(compiled, 'scan', cursor) : {};
  const step = scanning && cursor >= 0 ? compiled.scan.steps[cursor] : undefined;
  const current: DfaState | undefined = step ? (step.emitted || step.toState === 'ACCEPT' ? 'ACCEPT' : step.toState) : scanning ? 'START' : undefined;

  return (
    <section className="panel panel-dfa" aria-label="Scanner DFA">
      <PanelHeader title="Tarayıcı otomatı (DFA)" meta={`${DFA_STATES.length} durum · ${compiled.scan.steps.length} geçiş`}>
        <ExportButtons svgRef={svgRef} part="scanner-dfa" />
      </PanelHeader>

      <div className="dfa-stage">
        <svg ref={svgRef} className="dfa-svg" viewBox={`0 0 ${DFA_WIDTH} ${DFA_HEIGHT}`} preserveAspectRatio="xMidYMid meet" role="img" aria-label="Tarayıcı DFA diyagramı">
          <defs>
            <marker id="dfa-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M0 0L10 5L0 10z" className="dfa-arrowhead" />
            </marker>
            <marker id="dfa-arrow-hot" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M0 0L10 5L0 10z" className="dfa-arrowhead is-hot" />
            </marker>
          </defs>

          <text x={12} y={DFA_HEIGHT - 10} className="dfa-legend">
            çift halka = kabul eden durum · kesikli kenar = karakter tüketilmez (↩ geri bırakılır)
          </text>

          {/* Başlangıç oku */}
          <path d={`M 8 ${DFA_LAYOUT.START.y} L ${DFA_LAYOUT.START.x - DFA_R} ${DFA_LAYOUT.START.y}`} className="dfa-edge" markerEnd="url(#dfa-arrow)" />

          {edges.map((e) => {
            const geo = edgeGeometry(e);
            const hot = !!step && e.from === view.dfaFrom && e.to === view.dfaTo;
            const cls = ['dfa-edge', e.kind === 'implicit' && 'is-implicit', hot && 'is-hot', hot && step?.error && 'is-error']
              .filter(Boolean)
              .join(' ');
            return (
              <g key={`${e.from}>${e.to}`} className={cls}>
                <path d={geo.d} markerEnd={hot ? 'url(#dfa-arrow-hot)' : 'url(#dfa-arrow)'} />
                <text x={geo.labelX} y={geo.labelY} className="dfa-label">
                  {e.label}
                </text>
              </g>
            );
          })}

          {DFA_STATES.map((s) => {
            const { x, y } = DFA_LAYOUT[s];
            const cls = [
              'dfa-node',
              FINAL_STATES.has(s) && 'is-final',
              SKIP_STATES.has(s) && 'is-skip',
              s === 'ERROR' && 'is-err',
              s === current && 'is-current',
              s === view.dfaFrom && step && s !== current && 'is-from',
            ]
              .filter(Boolean)
              .join(' ');
            return (
              <g key={s} className={cls} transform={`translate(${x},${y})`}>
                <circle r={DFA_R} />
                {FINAL_STATES.has(s) && <circle r={DFA_R - 4} className="inner" />}
                <text y={4}>{SHORT[s] ?? s}</text>
              </g>
            );
          })}
        </svg>

        <div className={`dfa-status${step?.error ? ' is-error' : ''}`} aria-live="polite">
          {!scanning ? (
            <span className="muted">DFA, Scanner aşamasında karakter karakter canlanır.</span>
          ) : !step ? (
            <span className="muted">Başlangıç: <code>START</code> · ▶ ile ilk karakteri oku</span>
          ) : (
            <>
              <span>
                Karakter <code className="ch">{showChar(step.char)}</code>
                <span className="muted"> {classOf(step.char || undefined)}</span>
              </span>
              <span>
                <code>{step.fromState}</code> → <code>{step.toState}</code>
                <span className="muted">{step.consumed ? ' · tüketildi' : ' · geri bırakıldı'}</span>
              </span>
              {step.emitted && (
                <span className="dfa-emit">
                  Token <code>{step.emitted.type}</code> «{step.emitted.lexeme}»
                </span>
              )}
              {step.error && <span className="dfa-err">{step.error}</span>}
            </>
          )}
        </div>
      </div>
    </section>
  );
}
