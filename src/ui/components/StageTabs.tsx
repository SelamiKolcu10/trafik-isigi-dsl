import { useMemo } from 'react';
import { STAGE_PAGES, routeOf } from '../logic/pages';
import { pipelineStatus, type StageGroup } from '../logic/pipeline-status';
import { useApp } from '../store';

const STATE_TEXT = { ok: 'başarılı', error: 'hata var', skipped: 'çalışmadı' } as const;

/**
 * Üst şerit: derlemenin 4 aşaması, soldan sağa bir boru hattı gibi. Her başlık bir sayfa açar;
 * altında o aşamanın o anki sonucu (token sayısı, hata satırı …) yazar.
 */
export function StageTabs() {
  const page = useApp((s) => s.page);
  const parseView = useApp((s) => s.parseView);
  const compiled = useApp((s) => s.compiled);
  const runtimeError = useApp((s) => s.runtimeError);
  const status = useMemo(() => pipelineStatus(compiled, runtimeError), [compiled, runtimeError]);

  return (
    <nav className="stages" aria-label="Derleme aşamaları">
      <ol>
        {STAGE_PAGES.map((p, i) => {
          const st = status[p.id as StageGroup];
          const on = page === p.id;
          return (
            <li key={p.id}>
              {i > 0 && (
                <svg className="stage-arrow" viewBox="0 0 28 10" aria-hidden="true">
                  <path d="M1 5h25M22 1.5l4 3.5-4 3.5" />
                </svg>
              )}
              <a
                href={`#/${routeOf(p.id, parseView)}`}
                className={`stage is-${st.state}${on ? ' is-on' : ''}`}
                aria-current={on ? 'page' : undefined}
                title={`${p.num}. ${p.title} (${p.term}): ${STATE_TEXT[st.state]} · ${st.summary}`}
              >
                <span className="stage-num" aria-hidden="true">
                  {st.state === 'error' ? '!' : p.num}
                </span>
                <span className="stage-text">
                  <span className="stage-title">
                    <span className="stage-long">{p.title}</span>
                    <span className="stage-short" aria-hidden="true">
                      {p.short}
                    </span>
                  </span>
                  <span className="stage-sub">
                    {st.state !== 'skipped' && <span className="sr-only">{STATE_TEXT[st.state]}: </span>}
                    {st.summary}
                  </span>
                </span>
              </a>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
