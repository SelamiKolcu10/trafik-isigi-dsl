import { memo, useEffect, useRef } from 'react';
import { tokenCategory, type Token } from '../../core/pipeline';
import { PanelHeader } from '../components/PanelHeader';
import { stepView } from '../logic/replay';
import { appStore, useApp } from '../store';

const TokenRow = memo(function TokenRow({ t, i, fresh }: { t: Token; i: number; fresh: boolean }) {
  return (
    <tr className={fresh ? 'tok-row is-fresh' : 'tok-row'} onClick={() => appStore.getState().jumpTo(t.line, t.col)} title="Kodda göster">
      <td className="c-step">{i}</td>
      <td>
        <code className="tok-type">{t.type}</code>
      </td>
      <td>
        <code>{t.lexeme === '' ? '—' : t.lexeme}</code>
      </td>
      <td className="c-num">
        {t.line}:{t.col}
      </td>
      <td className="tok-cat">{tokenCategory(t.type)}</td>
    </tr>
  );
});

export function TokensPanel() {
  const compiled = useApp((s) => s.compiled);
  const stage = useApp((s) => s.stage);
  const cursor = useApp((s) => s.cursor);
  const body = useRef<HTMLTableSectionElement>(null);

  const all = compiled.scan.tokens;
  // Scanner aşamasında tablo imlece kadar üretilen token'larla büyür; diğer aşamalarda tam liste ('$' dahil).
  const count = stage === 'scan' ? (cursor < 0 ? 0 : (stepView(compiled, 'scan', cursor).tokenCount ?? 0)) : all.length;
  const shown = all.slice(0, count);
  const fresh = stage === 'scan' && cursor >= 0 && compiled.scan.steps[cursor]?.emitted ? count - 1 : -1;

  useEffect(() => {
    if (stage !== 'scan' || count === 0) return;
    body.current?.children[count - 1]?.scrollIntoView({ block: 'nearest' });
  }, [stage, count]);

  return (
    <section className="panel panel-tokens" aria-label="Token tablosu">
      <PanelHeader title="Sözcük birimleri" meta={stage === 'scan' ? `${count} / ${all.length - 1} token` : `${all.length} token`} />
      {shown.length === 0 ? (
        <p className="empty">▶ ile taramayı başlatın: DFA kabul durumuna ulaştıkça token'lar buraya eklenir.</p>
      ) : (
        <div className="trace-scroll">
          <table className="trace tokens">
            <thead>
              <tr>
                <th>#</th>
                <th>Tür</th>
                <th>Lexeme</th>
                <th title="satır:sütun">Konum</th>
                <th>Kategori</th>
              </tr>
            </thead>
            <tbody ref={body}>
              {shown.map((t, i) => (
                <TokenRow key={`${t.offset}-${t.type}`} t={t} i={i} fresh={i === fresh} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
