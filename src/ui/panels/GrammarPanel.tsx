import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { EPSILON, getTable, type Production } from '../../core/pipeline';
import { PanelHeader } from '../components/PanelHeader';
import { stepView } from '../logic/replay';
import { appStore, useApp } from '../store';

type View = 'rules' | 'sets' | 'symbols';

const RuleRow = memo(function RuleRow({ p, first, hot }: { p: Production; first: boolean; hot: boolean }) {
  return (
    <li
      className={`rule${first ? ' is-first' : ''}${hot ? ' is-hot' : ''}`}
      data-prod={p.id}
      title="Bu kuralla yapılan sonraki reduce adımına git"
      onClick={() => seekNextReduce(p.id)}
    >
      <span className="rule-no">P{p.id}</span>
      <span className="rule-lhs">{first ? p.lhs : ''}</span>
      <span className="rule-arrow">{first ? '→' : '|'}</span>
      <span className="rule-rhs">
        {p.rhs.length === 0
          ? EPSILON
          : p.rhs.map((s, i) => (
              <span key={i} className={getTable().grammar.isNonterminal(s) ? 'sym-nt' : 'sym-t'}>
                {s}
              </span>
            ))}
      </span>
    </li>
  );
});

/** İmleçten sonra bu kuralı kullanan ilk reduce adımına (yoksa baştan ilkine) gider. */
function seekNextReduce(prod: number) {
  const s = appStore.getState();
  const steps = s.compiled.parse?.steps ?? [];
  const uses = steps.filter((st) => st.action.kind === 'reduce' && st.action.prod === prod).map((st) => st.index);
  if (!uses.length) return;
  const cur = s.stage === 'parse' ? s.cursor : -1;
  if (s.stage !== 'parse') s.setStage('parse');
  appStore.getState().seek(uses.find((k) => k > cur) ?? uses[0]);
}

const setText = (set: ReadonlySet<string> | undefined) => [...(set ?? [])].join('  ');

export function GrammarPanel() {
  const compiled = useApp((s) => s.compiled);
  const stage = useApp((s) => s.stage);
  const cursor = useApp((s) => s.cursor);
  const [view, setView] = useState<View>('rules');
  const list = useRef<HTMLOListElement>(null);

  const { grammar: g, firstFollow: ff } = getTable();
  const hot = stage === 'parse' ? stepView(compiled, 'parse', cursor).reduceProd : undefined;

  const usage = useMemo(() => {
    const m = new Map<number, number>();
    for (const st of compiled.parse?.steps ?? [])
      if (st.action.kind === 'reduce') m.set(st.action.prod, (m.get(st.action.prod) ?? 0) + 1);
    return m;
  }, [compiled]);

  useEffect(() => {
    if (hot === undefined || view !== 'rules') return;
    list.current?.querySelector(`[data-prod="${hot}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [hot, view]);

  const rules = g.productions.slice(1);
  const nts = g.nonterminals.filter((n) => n !== g.start);
  const terms = g.terminals;

  return (
    <section className="panel panel-grammar" aria-label="Gramer">
      <PanelHeader meta={`${rules.length} kural`}>
        <div className="seg" role="tablist" aria-label="Gramer görünümü">
          {(
            [
              ['rules', 'BNF'],
              ['sets', 'FIRST/FOLLOW'],
              ['symbols', 'Semboller'],
            ] as const
          ).map(([v, label]) => (
            <button key={v} role="tab" aria-selected={view === v} className={view === v ? 'is-on' : ''} onClick={() => setView(v)}>
              {label}
            </button>
          ))}
        </div>
      </PanelHeader>

      <div className="grammar-scroll">
        {view === 'rules' && (
          <ol className="rules" ref={list}>
            <li className="rule is-aug" data-prod={0}>
              <span className="rule-no">P0</span>
              <span className="rule-lhs">{g.start}</span>
              <span className="rule-arrow">→</span>
              <span className="rule-rhs">
                <span className="sym-nt">{g.productions[0].rhs[0]}</span>
              </span>
            </li>
            {rules.map((p, i) => (
              <RuleRow key={p.id} p={p} first={i === 0 || rules[i - 1].lhs !== p.lhs} hot={p.id === hot} />
            ))}
          </ol>
        )}

        {view === 'sets' && (
          <table className="sets">
            <thead>
              <tr>
                <th>Nonterminal</th>
                <th>FIRST</th>
                <th>FOLLOW</th>
              </tr>
            </thead>
            <tbody>
              {nts.map((n) => (
                <tr key={n}>
                  <td className="sym-nt">
                    {n}
                    {ff.nullable.has(n) && <span className="nullable" title="ε türetebilir"> ε</span>}
                  </td>
                  <td>{setText(ff.first.get(n))}</td>
                  <td>{setText(ff.follow.get(n))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {view === 'symbols' && (
          <div className="symbols">
            <h3>Terminaller (token türleri)</h3>
            <p className="chips">
              {terms.map((t) => (
                <code key={t} className="chip sym-t">
                  {t}
                </code>
              ))}
            </p>
            <h3>Nonterminaller</h3>
            <p className="chips">
              {nts.map((n) => (
                <code key={n} className="chip sym-nt">
                  {n}
                </code>
              ))}
            </p>
            {usage.size > 0 && (
              <>
                <h3>Bu programda kullanılan kurallar</h3>
                <p className="chips">
                  {[...usage.entries()]
                    .sort((a, b) => a[0] - b[0])
                    .map(([p, k]) => (
                      <button key={p} className="chip chip-btn" onClick={() => seekNextReduce(p)} title={`${k} kez reduce`}>
                        P{p} <span className="chip-count">×{k}</span>
                      </button>
                    ))}
                </p>
              </>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
