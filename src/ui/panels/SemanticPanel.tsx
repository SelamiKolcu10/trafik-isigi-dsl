import { DEFAULT_RATE, DIRECTIONS } from '../../core/pipeline';
import { PanelHeader } from '../components/PanelHeader';
import { appStore, useApp } from '../store';

export function SemanticPanel() {
  const compiled = useApp((s) => s.compiled);
  const sem = compiled.semantic;
  const { jumpTo } = appStore.getState();

  if (!sem)
    return (
      <section className="panel panel-semantic" aria-label="Anlamsal analiz">
        <PanelHeader title="Sembol tablosu ve kontroller" />
        <p className="empty">
          Anlamsal analiz yapılmadı: derleme {compiled.failedAt === 'Lexical' ? 'sözcüksel' : 'sözdizimi'} aşamasında durdu.
        </p>
      </section>
    );

  const roads = DIRECTIONS.map((d) => sem.symbols.get(d)).filter((r) => r !== undefined);
  const failed = sem.checks.filter((c) => !c.ok).length;

  return (
    <section className="panel panel-semantic" aria-label="Anlamsal analiz">
      <PanelHeader title="Sembol tablosu ve kontroller" meta={failed ? `${failed} kontrol başarısız` : `${sem.checks.length} kontrol geçti`} />
      <div className="sem-body">
        <div className="sem-block">
          <h3>Sembol tablosu</h3>
          <table className="trace sem-table">
            <thead>
              <tr>
                <th>Yol</th>
                <th>Satır</th>
                <th>Varış oranı</th>
              </tr>
            </thead>
            <tbody>
              {roads.map((r) => (
                <tr key={r.dir} className="tok-row" onClick={() => jumpTo(r.line, 1)} title="Kodda göster">
                  <td>
                    <code className="tok-type">{r.dir}</code>
                  </td>
                  <td className="c-num">{r.line}</td>
                  <td>
                    {r.rate} araç/dk{' '}
                    {!r.rateGiven && <span className="muted">(varsayılan {DEFAULT_RATE})</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="sem-block">
          <h3>Kontroller</h3>
          <ul className="checks">
            {sem.checks.map((c) => (
              <li key={c.id} className={c.ok ? 'check is-ok' : 'check is-fail'}>
                <span className="check-mark" aria-hidden="true">
                  {c.ok ? '✓' : '✗'}
                </span>
                <span>{c.name}</span>
                {!c.ok && <span className="check-count">{c.errorCount} hata</span>}
                <span className="sr-only">{c.ok ? 'geçti' : 'başarısız'}</span>
              </li>
            ))}
          </ul>
          {sem.errors.length > 0 && (
            <ul className="error-list sem-errors">
              {sem.errors.map((e, i) => (
                <li key={i}>
                  <button className="error-row" onClick={() => jumpTo(e.line, e.col)} title="Kodda göster">
                    <span className="kind kind-Semantic">Semantic</span>
                    <span className="error-pos">
                      {e.line}:{e.col}
                    </span>
                    <span className="error-msg">{e.message}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
