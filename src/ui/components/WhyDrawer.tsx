import { Fragment, useMemo } from 'react';
import { explainStep, type StepExplanation } from '../logic/explain-step';
import { pageInfo, viewTitle, viewsOf, type PageId, type ParseView, type ViewId } from '../logic/pages';
import { pipelineStatus, type StageGroup } from '../logic/pipeline-status';
import { PIPELINE, WHY } from '../logic/why';
import { appStore, useApp } from '../store';
import { Icon } from './Icon';
import { RichText } from './RichText';

function StepCard({ ex }: { ex: StepExplanation }) {
  const at = ex.itemsAt ?? ex.lines.length;
  const items = ex.items?.length ? (
    <ul className="why-items">
      {ex.items.map((it) => (
        <li key={it}>
          <code>{it}</code>
        </li>
      ))}
    </ul>
  ) : null;
  return (
    <section className={`why-step tone-${ex.tone}`} aria-live="polite">
      <p className="why-label">Bu adımda ne oldu?</p>
      <h4>{ex.title}</h4>
      {ex.facts.length > 0 && (
        <dl className="why-facts">
          {ex.facts.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      )}
      {ex.lines.map((l, i) => (
        <Fragment key={i}>
          <p>
            <RichText text={l} />
          </p>
          {i === at - 1 && items}
        </Fragment>
      ))}
      {at === 0 && items}
    </section>
  );
}

/** Aşamanın tek kartlık özeti: girdi → çıktı, ne yapar, neden var. */
function StageCard({ group }: { group: StageGroup }) {
  const st = PIPELINE.find((p) => p.group === group)!;
  return (
    <section className="why-stage">
      <p className="why-label">Bu aşama</p>
      <p className="why-io">
        <span>{st.input}</span>
        <span aria-hidden="true">→</span>
        <span className="sr-only">girdi, çıktı:</span>
        <span>{st.output}</span>
      </p>
      <p>{st.does}</p>
      <p className="why-because">
        <strong>Neden:</strong> {st.why}
      </p>
    </section>
  );
}

/** Bir görünümün gerekçeleri ve soruları. Sayfada birden çok görünüm varsa başlıkla ayrılır. */
function ViewSection({ id, titled }: { id: ViewId; titled: boolean }) {
  const entry = WHY[id];
  const body = (
    <>
      <p>
        <RichText text={entry.what} />
      </p>
      <p className="why-label">Neden böyle yaptık?</p>
      <ul className="why-list">
        {entry.why.map((w) => (
          <li key={w}>
            <RichText text={w} />
          </li>
        ))}
      </ul>
      {entry.qa.length > 0 && (
        <>
          <p className="why-label">Sık sorulan sorular</p>
          {entry.qa.map(({ q, a }) => (
            <details className="qa" key={q}>
              <summary>
                <RichText text={q} />
              </summary>
              <p>
                <RichText text={a} />
              </p>
            </details>
          ))}
        </>
      )}
      {entry.code.length > 0 && (
        <p className="why-code">
          <span className="why-label">İlgili kod</span>
          {entry.code.map((f) => (
            <code key={f}>{f}</code>
          ))}
        </p>
      )}
    </>
  );
  return (
    <section className="why-view">
      {titled ? <h4 className="why-view-title">{viewTitle(id)}</h4> : <p className="why-label">Bu görünüm ne gösteriyor?</p>}
      {body}
    </section>
  );
}

/**
 * "Neden böyle?" çekmecesi: o anki adımın açıklaması, aşamanın özeti, sayfadaki görünümlerin
 * gerekçeleri ve sık sorulan sorular. Aşamada hata varsa hata davranışı da eklenir.
 */
export function WhyDrawer({ page, view }: { page: PageId; view: ParseView }) {
  const compiled = useApp((s) => s.compiled);
  const runtimeError = useApp((s) => s.runtimeError);
  const stage = useApp((s) => s.stage);
  const cursor = useApp((s) => s.cursor);
  const hasSteps = pageInfo(page).stage !== undefined;
  const ex = useMemo(() => (hasSteps ? explainStep(compiled, stage, cursor) : undefined), [hasSteps, compiled, stage, cursor]);
  const group = page === 'glossary' ? undefined : (page as StageGroup);
  const failed = useMemo(
    () => group !== undefined && pipelineStatus(compiled, runtimeError)[group].state === 'error',
    [group, compiled, runtimeError],
  );
  const views: ViewId[] = [...viewsOf(page, view), ...(failed ? (['errors'] as const) : [])];

  return (
    <aside id="why" className="why" aria-label="Neden böyle?">
      <header className="why-head">
        <h3>
          <Icon name="help" /> Neden böyle?
        </h3>
        <button className="icon-btn ghost-btn" onClick={() => appStore.getState().setWhyOpen(false)} aria-label="Kapat" title="Kapat">
          <Icon name="close" />
        </button>
      </header>
      <div className="why-scroll">
        {ex && <StepCard ex={ex} />}
        {group && <StageCard group={group} />}
        {views.map((v) => (
          <ViewSection key={v} id={v} titled={views.length > 1} />
        ))}
        {page !== 'glossary' && (
          <a className="why-link" href="#/glossary">
            <Icon name="book" /> Koddaki İngilizce adların Türkçesi: Kod sözlüğü
          </a>
        )}
      </div>
    </aside>
  );
}
