import { memo, useEffect, useMemo, useRef } from 'react';
import { describeAction, formatAction, getTable, tableToCSV, tableToMarkdown, type Action, type Conflict } from '../../core/pipeline';
import { PanelHeader } from '../components/PanelHeader';
import { saveTextFile } from '../platform/files';
import { stepView } from '../logic/replay';
import { appStore, useApp } from '../store';

interface RowHot {
  /** Kullanılan ACTION sütunu. */
  col?: string;
  /** Reduce sonrası GOTO sütunu (bu satırda). */
  goto?: string;
  /** Hata adımı: satırdaki dolu sütunlar = beklenen terminaller. */
  error?: boolean;
}

const actionClass = (a: Action | undefined) => (a ? `a-${a.kind}` : '');

/** Satır başlığı: o durumun öğe kümesini otomat sayfasında aç. */
function openState(state: number) {
  const st = appStore.getState();
  st.selectState(state);
  st.setPage('parse', 'automaton');
}

const Row = memo(function Row({ state, hot, conflicts }: { state: number; hot?: RowHot; conflicts?: Map<string, Conflict> }) {
  const { table } = getTable();
  const action = table.action[state];
  const gt = table.goto[state];
  return (
    <tr className={hot ? (hot.error ? 'is-row is-error' : 'is-row') : undefined}>
      <th scope="row" onClick={() => openState(state)} title={`I${state}'i LR(1) otomatı görünümünde incele`}>
        {state}
      </th>
      {table.terminals.map((t) => {
        const a = action.get(t);
        const c = conflicts?.get(t);
        const cls = [actionClass(a), hot?.col === t && 'is-cell', c && 'is-conflict'].filter(Boolean).join(' ');
        return (
          <td
            key={t}
            className={cls || undefined}
            data-cell={hot?.col === t ? 'act' : undefined}
            title={c ? `${c.type} çakışması: ${c.actions.map(formatAction).join(' / ')} → ${formatAction(c.chosen)}` : a ? describeAction(a, table) : undefined}
          >
            {a ? formatAction(a) : ''}
          </td>
        );
      })}
      {table.nonterminals.map((n, i) => {
        const j = gt.get(n);
        const cls = [i === 0 && 'goto-first', j !== undefined && 'a-goto', hot?.goto === n && 'is-cell'].filter(Boolean).join(' ');
        return (
          <td key={n} className={cls || undefined}>
            {j ?? ''}
          </td>
        );
      })}
    </tr>
  );
});

export function TablePanel() {
  const compiled = useApp((s) => s.compiled);
  const stage = useApp((s) => s.stage);
  const cursor = useApp((s) => s.cursor);
  const scroller = useRef<HTMLDivElement>(null);

  const { table } = getTable();
  const conflictsByState = useMemo(() => {
    const m = new Map<number, Map<string, Conflict>>();
    for (const c of table.conflicts) {
      if (!m.has(c.state)) m.set(c.state, new Map());
      m.get(c.state)!.set(c.symbol, c);
    }
    return m;
  }, [table]);

  const view = stage === 'parse' ? stepView(compiled, 'parse', cursor) : {};
  const hotRows = new Map<number, RowHot>();
  if (view.tableCell) hotRows.set(view.tableCell[0], { col: view.tableCell[1], error: view.isError });
  if (view.gotoCell) {
    const [s, n] = view.gotoCell;
    hotRows.set(s, { ...hotRows.get(s), goto: n });
  }
  const activeCol = view.tableCell?.[1];
  const gotoCol = view.gotoCell?.[1];

  useEffect(() => {
    scroller.current?.querySelector('[data-cell="act"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [view.tableCell?.[0], view.tableCell?.[1]]);

  const T = table.terminals.length;
  const N = table.nonterminals.length;

  return (
    <section className="panel panel-table" aria-label="ACTION/GOTO tablosu">
      <PanelHeader
        meta={`${table.action.length} durum × ${T} terminal + ${N} nonterminal · ${table.conflicts.length} çakışma`}
      >
        <button className="btn" onClick={() => saveTextFile('lr1-tablo.csv', tableToCSV(table))}>
          CSV
        </button>
        <button className="btn" onClick={() => saveTextFile('lr1-tablo.md', tableToMarkdown(table))}>
          Markdown
        </button>
      </PanelHeader>

      <div className="table-scroll" ref={scroller}>
        <table className="lr-table">
          <colgroup>
            <col className="col-state" />
            {table.terminals.map((t) => (
              <col key={t} className={t === activeCol ? 'is-col' : undefined} />
            ))}
            {table.nonterminals.map((n) => (
              <col key={n} className={n === gotoCol ? 'is-col' : undefined} />
            ))}
          </colgroup>
          <thead>
            <tr className="grp">
              <th rowSpan={2} className="corner">
                Durum
              </th>
              <th colSpan={T}>ACTION</th>
              <th colSpan={N} className="goto-first">
                GOTO
              </th>
            </tr>
            <tr className="syms">
              {table.terminals.map((t) => (
                <th key={t} className={t === activeCol ? 'is-col' : undefined}>
                  {t}
                </th>
              ))}
              {table.nonterminals.map((n, i) => (
                <th key={n} className={[i === 0 && 'goto-first', n === gotoCol && 'is-col'].filter(Boolean).join(' ') || undefined}>
                  {n}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.action.map((_, s) => (
              <Row key={s} state={s} hot={hotRows.get(s)} conflicts={conflictsByState.get(s)} />
            ))}
          </tbody>
        </table>
      </div>
      <p className="table-legend">
        <span className="a-shift">s<i>n</i></span> shift · <span className="a-reduce">r<i>k</i></span> reduce · <span className="a-accept">acc</span> kabul · boş hücre = hata
        {view.isError && <strong className="dfa-err"> · Hata: bu satırdaki dolu ACTION sütunları beklenen token'lardır</strong>}
      </p>
    </section>
  );
}
