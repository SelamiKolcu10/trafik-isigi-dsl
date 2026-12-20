import { useEffect } from 'react';
import { Icon } from './components/Icon';
import { PageView } from './components/PageView';
import { StageTabs } from './components/StageTabs';
import { adjacent, parseRoute, routeOf } from './logic/pages';
import { onRouteChange, readRoute, replaceRoute, writeRoute } from './platform/router';
import { loadJSON, saveJSON } from './platform/storage';
import { appStore, useApp } from './store';

const WHY_KEY = 'traffic-dsl.why-open';
const currentRoute = () => {
  const s = appStore.getState();
  return routeOf(s.page, s.parseView);
};

/** Açık sayfa ↔ adres çubuğu (`#/parse/tree`): geri tuşu ve yenileme sayfayı korur. */
function useRouteSync() {
  useEffect(() => {
    const apply = (route: string) => {
      const loc = parseRoute(route);
      if (loc) appStore.getState().setPage(loc.page, loc.view);
      replaceRoute(currentRoute()); // bilinmeyen ya da eksik adresi düzelt
    };
    apply(readRoute());
    const off = onRouteChange(apply);
    const unsub = appStore.subscribe((s, prev) => {
      if (s.page !== prev.page || s.parseView !== prev.parseView) writeRoute(currentRoute());
    });
    return () => {
      off();
      unsub();
    };
  }, []);
}

/** "Neden böyle?" çekmecesinin açık/kapalı tercihi tarayıcıda hatırlanır. */
function usePersistedWhy() {
  useEffect(() => {
    if (loadJSON(WHY_KEY) === true) appStore.getState().setWhyOpen(true);
    return appStore.subscribe((s, prev) => {
      if (s.whyOpen !== prev.whyOpen) saveJSON(WHY_KEY, s.whyOpen);
    });
  }, []);
}

/** PageUp / PageDown: anlatım sırasıyla önceki / sonraki sayfa (Sözdizimi analizinin alt sekmeleri dahil). */
function usePageKeys() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'PageUp' && e.key !== 'PageDown') return;
      const t = e.target as HTMLElement | null;
      if (t?.closest('.cm-editor, input, select, textarea') || e.altKey || e.ctrlKey || e.metaKey) return;
      const s = appStore.getState();
      const to = adjacent(s.page, s.parseView, e.key === 'PageUp' ? -1 : 1);
      if (!to) return;
      e.preventDefault();
      s.setPage(to.page, to.view);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}

function TopTools() {
  const whyOpen = useApp((s) => s.whyOpen);
  const onGlossary = useApp((s) => s.page === 'glossary');
  return (
    <div className="top-tools">
      <button
        className={whyOpen ? 'btn is-on' : 'btn'}
        aria-expanded={whyOpen}
        aria-controls="why"
        onClick={() => appStore.getState().setWhyOpen(!whyOpen)}
        title="Bu adımda ne oldu, neden böyle yaptık, sık sorulan sorular"
      >
        <Icon name="help" /> <span className="btn-label">Neden böyle?</span>
      </button>
      <a
        className={onGlossary ? 'btn is-on' : 'btn'}
        href="#/glossary"
        aria-current={onGlossary ? 'page' : undefined}
        title="Koddaki İngilizce adların Türkçesi ve genel sorular"
      >
        <Icon name="book" /> <span className="btn-label">Sözlük</span>
      </a>
    </div>
  );
}

export function App() {
  useRouteSync();
  usePersistedWhy();
  usePageKeys();

  return (
    <div className="app">
      <header className="topbar">
        <a className="brand" href="#/scan" title="Başa dön: 1. Sözcük analizi">
          <span className="signal" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <div>
            <h1>Trafik Işığı DSL</h1>
            <p>Kanonik LR(1) derleyici · adım adım</p>
          </div>
        </a>
        <StageTabs />
        <TopTools />
      </header>
      <PageView />
    </div>
  );
}
