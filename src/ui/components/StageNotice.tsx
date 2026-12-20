import { useMemo } from 'react';
import { formatError, type CompileError } from '../../core/pipeline';
import { STAGE_PAGES, routeOf } from '../logic/pages';
import { pipelineStatus, type StageGroup } from '../logic/pipeline-status';
import { allErrors, appStore, useApp } from '../store';
import { Icon } from './Icon';

const KIND_OF: Readonly<Record<StageGroup, CompileError['kind']>> = {
  scan: 'Lexical',
  parse: 'Syntax',
  semantic: 'Semantic',
  run: 'Runtime',
};

/**
 * Aşama sayfasının üstündeki bant: bu aşamada hata varsa hatalar ("Kodda göster" ile),
 * önceki bir aşamada hata yüzünden çalışmadıysa hatanın olduğu aşamaya bağlantı. Sorun yoksa görünmez.
 */
export function StageNotice({ page }: { page: StageGroup }) {
  const compiled = useApp((s) => s.compiled);
  const runtimeError = useApp((s) => s.runtimeError);
  const status = useMemo(() => pipelineStatus(compiled, runtimeError), [compiled, runtimeError]);
  const st = status[page];
  if (st.state === 'ok') return null;

  if (st.state === 'skipped') {
    const failed = STAGE_PAGES.find((p) => status[p.id as StageGroup].state === 'error');
    return (
      <div className="notice is-skipped" role="status">
        <span>
          <strong>Bu aşama çalışmadı:</strong> önceki bir aşamada hata var, derleme orada durdu.
        </span>
        {failed && (
          <a className="notice-link" href={`#/${routeOf(failed.id)}`}>
            Hata {failed.num}. aşamada: {failed.title} →
          </a>
        )}
      </div>
    );
  }

  const errors = allErrors({ compiled, runtimeError }).filter((e) => e.kind === KIND_OF[page]);
  return (
    <div className="notice is-error" role="status">
      <p className="notice-title">
        <Icon name="alert" /> {errors.length > 1 ? `Bu aşamada ${errors.length} hata bulundu` : 'Bu aşamada hata bulundu'}
      </p>
      <ul className="notice-list">
        {errors.map((e, i) => (
          <li key={i}>
            <button className="notice-row" onClick={() => appStore.getState().jumpTo(e.line, e.col)}>
              <span className="notice-msg">{formatError(e)}</span>
              <span className="notice-go">Kodda göster</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
