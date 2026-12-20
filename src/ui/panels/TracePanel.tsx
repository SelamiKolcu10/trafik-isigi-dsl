import { memo, useEffect, useMemo, useRef } from 'react';
import { describeStep, formatStack, getTable, remainingInput } from '../../core/pipeline';
import { PanelHeader } from '../components/PanelHeader';
import { appStore, useApp } from '../store';

interface Row {
  index: number;
  stack: string;
  rest: string;
  action: string;
  kind: 'shift' | 'reduce' | 'accept' | 'error';
  title?: string;
}

const keepEnd = (s: string, n: number) => (s.length > n ? '…' + s.slice(s.length - n + 1) : s);
const keepStart = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1) + '…' : s);

const TraceRow = memo(function TraceRow({ row, active }: { row: Row; active: boolean }) {
  return (
    <tr
      className={`trace-row act-${row.kind}${active ? ' is-active' : ''}`}
      aria-selected={active}
      onClick={() => {
        const s = appStore.getState();
        if (s.stage !== 'parse') s.setStage('parse');
        appStore.getState().seek(row.index);
      }}
    >
      <td className="c-step">{row.index}</td>
      <td className="c-stack" title={row.stack}>
        {keepEnd(row.stack, 56)}
      </td>
      <td className="c-rest" title={row.rest}>
        {keepStart(row.rest, 40)}
      </td>
      <td className="c-act" title={row.title ?? row.action}>
        {row.action}
      </td>
    </tr>
  );
});

export function TracePanel() {
  const compiled = useApp((s) => s.compiled);
  const stage = useApp((s) => s.stage);
  const cursor = useApp((s) => s.cursor);
  const body = useRef<HTMLTableSectionElement>(null);

  const rows = useMemo<Row[]>(() => {
    const { table } = getTable();
    return (compiled.parse?.steps ?? []).map((s) => ({
      index: s.index,
      stack: formatStack(s),
      rest: remainingInput(s, compiled.scan.tokens),
      action: s.action.kind === 'error' ? `HATA · beklenen: ${s.action.expected.join(' ')}` : describeStep(s, table),
      kind: s.action.kind,
    }));
  }, [compiled]);

  const active = stage === 'parse' ? cursor : -1;

  useEffect(() => {
    if (active < 0) return;
    body.current?.children[active]?.scrollIntoView({ block: 'nearest' });
  }, [active, rows]);

  return (
    <section className="panel panel-trace" aria-label="Parse trace">
      <PanelHeader meta={rows.length ? `${rows.length} adım` : undefined} />
      {rows.length === 0 ? (
        <p className="empty">Sözcüksel hata olduğu için parse yapılmadı.</p>
      ) : (
        <div className="trace-scroll">
          <table className="trace">
            <colgroup>
              <col className="w-step" />
              <col className="w-stack" />
              <col className="w-rest" />
              <col className="w-act" />
            </colgroup>
            <thead>
              <tr>
                <th>Adım</th>
                <th>Yığın</th>
                <th>Kalan girdi</th>
                <th>Eylem</th>
              </tr>
            </thead>
            <tbody ref={body}>
              {rows.map((r) => (
                <TraceRow key={r.index} row={r} active={r.index === active} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
