import { Fragment, type ReactNode } from 'react';
import { PARSE_VIEWS, pageInfo, routeOf, type ParseView } from '../logic/pages';
import type { StageGroup } from '../logic/pipeline-status';
import { AutomatonPanel } from '../panels/AutomatonPanel';
import { EditorPanel } from '../panels/EditorPanel';
import { GlossaryPanel } from '../panels/GlossaryPanel';
import { GrammarPanel } from '../panels/GrammarPanel';
import { ScannerPanel } from '../panels/ScannerPanel';
import { SemanticPanel } from '../panels/SemanticPanel';
import { SimulationPanel } from '../panels/SimulationPanel';
import { TablePanel } from '../panels/TablePanel';
import { TimelinePanel } from '../panels/TimelinePanel';
import { TokensPanel } from '../panels/TokensPanel';
import { TracePanel } from '../panels/TracePanel';
import { TreePanel } from '../panels/TreePanel';
import { useApp } from '../store';
import { StageNotice } from './StageNotice';
import { StepBar } from './StepBar';
import { WhyDrawer } from './WhyDrawer';

const PARSE_PANELS: Record<ParseView, () => ReactNode> = {
  grammar: GrammarPanel,
  automaton: AutomatonPanel,
  table: TablePanel,
  trace: TracePanel,
  tree: TreePanel,
};

/** Sözdizimi analizi alt sekmeleri: soldan sağa her biri bir öncekinden üretilir. */
function ParseTabs({ view }: { view: ParseView }) {
  return (
    <nav className="subtabs" aria-label="Sözdizimi analizi görünümleri">
      {PARSE_VIEWS.map((v, i) => (
        <Fragment key={v.id}>
          {i > 0 && (
            <span className="subtab-sep" aria-hidden="true">
              ›
            </span>
          )}
          <a
            href={`#/${routeOf('parse', v.id)}`}
            className="subtab"
            aria-current={v.id === view ? 'page' : undefined}
            title={v.term}
          >
            {v.title}
          </a>
        </Fragment>
      ))}
    </nav>
  );
}

/** Sayfanın gövdesi. Aşama sayfalarında kaynak kod hep solda aynı yerde durur. */
function Layout({ page, view }: { page: StageGroup | 'glossary'; view: ParseView }) {
  switch (page) {
    case 'scan':
      return (
        <div className="layout layout-scan">
          <EditorPanel />
          <ScannerPanel />
          <TokensPanel />
        </div>
      );
    case 'parse': {
      const Panel = PARSE_PANELS[view];
      return (
        <div className="layout layout-side">
          <EditorPanel />
          <div className="slot" key={view}>
            <Panel />
          </div>
        </div>
      );
    }
    case 'semantic':
      return (
        <div className="layout layout-side">
          <EditorPanel steps={false} />
          <SemanticPanel />
        </div>
      );
    case 'run':
      return (
        <div className="layout layout-run">
          <EditorPanel />
          <SimulationPanel />
          <TimelinePanel />
        </div>
      );
    case 'glossary':
      return <GlossaryPanel />;
  }
}

/** Açık sayfa: araç satırı (alt sekmeler + adım çubuğu), hata bandı, gövde (+ "Neden böyle?" çekmecesi). */
export function PageView() {
  const page = useApp((s) => s.page);
  const view = useApp((s) => s.parseView);
  const whyOpen = useApp((s) => s.whyOpen);
  const info = pageInfo(page);

  return (
    <main className={`page page-${page}${whyOpen ? ' has-why' : ''}`} aria-labelledby="page-title">
      <h2 id="page-title" className="sr-only">
        {info.num ? `${info.num}. ${info.title}` : info.title}
      </h2>
      {page !== 'glossary' && (
        <div className="toolbar">
          {page === 'parse' && <ParseTabs view={view} />}
          {info.stage ? (
            <StepBar />
          ) : (
            <p className="toolbar-note">
              Anlamsal analiz adım adım oynatılmaz: ağaç bir kez gezilir, bütün kontroller birlikte yapılır ve hatalar satır
              sırasıyla listelenir.
            </p>
          )}
        </div>
      )}
      {page !== 'glossary' && <StageNotice page={page} />}
      <div className="page-body">
        {whyOpen && <WhyDrawer page={page} view={view} />}
        <div className="page-main" key={page}>
          <Layout page={page} view={view} />
        </div>
      </div>
    </main>
  );
}
