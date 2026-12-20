import { useMemo, useState } from 'react';
import { Icon } from '../components/Icon';
import { PanelHeader } from '../components/PanelHeader';
import { RichText } from '../components/RichText';
import { GLOSSARY, searchGlossary } from '../logic/glossary';
import { GENERAL_QA, GENERAL_WHY } from '../logic/why';

const TOTAL = GLOSSARY.reduce((n, g) => n + g.entries.length, 0);

/** Projenin genel kararları ve genel sorular (sözlükte arama yokken en üstte). */
function General() {
  return (
    <section className="gl-general" aria-labelledby="gl-general-title">
      <h3 id="gl-general-title">Genel kararlar</h3>
      <ul className="why-list">
        {GENERAL_WHY.map((w) => (
          <li key={w}>
            <RichText text={w} />
          </li>
        ))}
      </ul>
      <h3>Genel sorular</h3>
      {GENERAL_QA.map(({ q, a }) => (
        <details className="qa" key={q}>
          <summary>
            <RichText text={q} />
          </summary>
          <p>
            <RichText text={a} />
          </p>
        </details>
      ))}
    </section>
  );
}

/** Kod sözlüğü: koddaki İngilizce adların Türkçe karşılıkları (aramalı) + genel sorular. */
export function GlossaryPanel() {
  const [query, setQuery] = useState('');
  const groups = useMemo(() => searchGlossary(query), [query]);
  const shown = groups.reduce((n, g) => n + g.entries.length, 0);

  return (
    <section className="panel panel-glossary" aria-label="Kod sözlüğü">
      <PanelHeader title="Kod sözlüğü" meta={query ? `${shown} / ${TOTAL} ad` : `${TOTAL} ad`}>
        <label className="gl-search">
          <Icon name="search" />
          <span className="sr-only">Sözlükte ara</span>
          <input
            type="search"
            value={query}
            placeholder="Ara: greenFor, closure, kuyruk…"
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
      </PanelHeader>
      <div className="gl-scroll">
        {!query && <General />}
        {groups.length === 0 && <p className="empty">"{query}" için sonuç yok.</p>}
        {groups.map((g) => (
          <section key={g.title} className="gl-group" aria-label={g.title}>
            <h3>{g.title}</h3>
            <div className="gl-head" aria-hidden="true">
              <span>Koddaki ad</span>
              <span>Türkçesi</span>
              <span>Ne işe yarar?</span>
              <span>Dosya</span>
            </div>
            <ul className="gl-list">
              {g.entries.map((e) => (
                <li key={e.term} className="gl-row">
                  <code className="gl-term">{e.term}</code>
                  <span className="gl-tr">{e.tr}</span>
                  <span className="gl-desc">{e.desc}</span>
                  <span className="gl-file">{e.file ? <code>{e.file.replace(/^src\//, '')}</code> : <span className="muted">genel terim</span>}</span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </section>
  );
}
