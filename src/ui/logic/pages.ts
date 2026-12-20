/**
 * Sayfalar (saf TS): üstte derlemenin 4 aşaması, her biri bir sayfa. Sözdizimi analizi sayfasının
 * içinde teori sırasıyla 5 alt görünüm var. Kod sözlüğü sağ üstteki düğmeyle açılan ayrı sayfadır.
 */
import type { Stage } from './replay';

export type PageId = 'scan' | 'parse' | 'semantic' | 'run' | 'glossary';
export type ParseView = 'grammar' | 'automaton' | 'table' | 'trace' | 'tree';
/** Panel / anlatım anahtarı: "Neden böyle?" metinleri bu adlarla tutulur. */
export type ViewId = 'editor' | 'errors' | 'dfa' | 'tokens' | ParseView | 'semantic' | 'sim' | 'timeline' | 'glossary';

export interface PageInfo {
  id: PageId;
  /** Aşama numarası (üst şeritte). */
  num?: 1 | 2 | 3 | 4;
  /** Türkçe başlık. */
  title: string;
  /** Dar ekranda kısa etiket. */
  short: string;
  /** Derste geçen standart terim. */
  term: string;
  /** Bu sayfada adım çubuğunun oynattığı aşama (yoksa adım çubuğu gösterilmez). */
  stage?: Stage;
}

export interface ViewInfo {
  id: ParseView;
  title: string;
  term: string;
}

export const STAGE_PAGES: readonly PageInfo[] = [
  { id: 'scan', num: 1, title: 'Sözcük analizi', short: 'Sözcük', term: 'Scanner', stage: 'scan' },
  { id: 'parse', num: 2, title: 'Sözdizimi analizi', short: 'Sözdizimi', term: 'Parser', stage: 'parse' },
  { id: 'semantic', num: 3, title: 'Anlamsal analiz', short: 'Anlamsal', term: 'Semantic' },
  { id: 'run', num: 4, title: 'Çalıştırma', short: 'Çalıştırma', term: 'Runtime', stage: 'run' },
];

export const GLOSSARY_PAGE: PageInfo = { id: 'glossary', title: 'Kod sözlüğü', short: 'Sözlük', term: 'İngilizce → Türkçe' };

export const PAGES: readonly PageInfo[] = [...STAGE_PAGES, GLOSSARY_PAGE];

/** Sözdizimi analizi alt görünümleri: gramer → otomat → tablo → (tabloyla) iz → ağaç. */
export const PARSE_VIEWS: readonly ViewInfo[] = [
  { id: 'grammar', title: 'Gramer', term: 'BNF · FIRST / FOLLOW' },
  { id: 'automaton', title: 'LR(1) otomatı', term: 'Item set' },
  { id: 'table', title: 'Ayrıştırma tablosu', term: 'ACTION / GOTO' },
  { id: 'trace', title: 'Ayrıştırma izi', term: 'Parse Trace' },
  { id: 'tree', title: 'Ayrıştırma ağacı', term: 'Parse Tree' },
];

export const DEFAULT_PAGE: PageId = 'scan';
export const DEFAULT_PARSE_VIEW: ParseView = 'grammar';

/** Aşamanın sayfası (adım çubuğu aşaması → sayfa). */
export const STAGE_PAGE: Readonly<Record<Stage, PageId>> = { scan: 'scan', parse: 'parse', run: 'run' };

const BY_ID = new Map(PAGES.map((p) => [p.id, p]));
const VIEW_BY_ID = new Map(PARSE_VIEWS.map((v) => [v.id, v]));

export const pageInfo = (id: PageId): PageInfo => BY_ID.get(id)!;
export const viewInfo = (id: ParseView): ViewInfo => VIEW_BY_ID.get(id)!;

const VIEW_TITLES: Readonly<Record<Exclude<ViewId, ParseView>, string>> = {
  editor: 'Kaynak kod',
  errors: 'Hatalar',
  dfa: 'Tarayıcı otomatı (DFA)',
  tokens: 'Sözcük birimleri',
  semantic: 'Sembol tablosu ve kontroller',
  sim: 'Kavşak simülasyonu',
  timeline: 'Zaman çizelgesi',
  glossary: 'Kod sözlüğü',
};

export const viewTitle = (id: ViewId): string =>
  VIEW_BY_ID.get(id as ParseView)?.title ?? VIEW_TITLES[id as Exclude<ViewId, ParseView>];

/** Sayfada kaynak kod sütunu var mı (sözlük dışındaki her sayfa). */
export const hasSource = (id: PageId) => id !== 'glossary';

export interface Location {
  page: PageId;
  /** Yalnızca 'parse' sayfasında; yoksa son açılan alt görünüm korunur. */
  view?: ParseView;
}

/** Adres: `scan`, `parse/tree`, `glossary` … */
export const routeOf = (page: PageId, view?: ParseView) => (page === 'parse' && view ? `parse/${view}` : page);

/** `#/parse/tree`, `/scan`, `run` → konum; bilinmiyorsa undefined. */
export function parseRoute(route: string): Location | undefined {
  const [id, sub] = route.replace(/^#?\/?/, '').split('?')[0].split('/');
  if (!BY_ID.has(id as PageId)) return undefined;
  const page = id as PageId;
  return page === 'parse' && VIEW_BY_ID.has(sub as ParseView) ? { page, view: sub as ParseView } : { page };
}

/** PageUp / PageDown sırası: sunumdaki anlatım sırası. */
const SEQUENCE: readonly Required<Location>[] = [
  { page: 'scan', view: DEFAULT_PARSE_VIEW },
  ...PARSE_VIEWS.map((v) => ({ page: 'parse' as const, view: v.id })),
  { page: 'semantic', view: DEFAULT_PARSE_VIEW },
  { page: 'run', view: DEFAULT_PARSE_VIEW },
];

/** Sıradaki / önceki konum (uçlarda ve sözlükte undefined). */
export function adjacent(page: PageId, view: ParseView, dir: 1 | -1): Location | undefined {
  const i = SEQUENCE.findIndex((l) => l.page === page && (page !== 'parse' || l.view === view));
  if (i < 0) return undefined;
  const to = SEQUENCE[i + dir];
  return to && (to.page === 'parse' ? to : { page: to.page });
}

/** Sayfada görünen paneller (çekmecedeki "Neden böyle?" bölümleri bu sırayla). */
export function viewsOf(page: PageId, view: ParseView): ViewId[] {
  switch (page) {
    case 'scan':
      return ['dfa', 'tokens', 'editor'];
    case 'parse':
      return [view];
    case 'semantic':
      return ['semantic'];
    case 'run':
      return ['sim', 'timeline'];
    case 'glossary':
      return ['glossary'];
  }
}
