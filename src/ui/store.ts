/**
 * Ortak adım kontrolcüsü. Tüm paneller aynı imlece (stage + cursor) bağlıdır.
 * Store React'siz kurulur (zustand/vanilla): Node'da test edilir, mobil sürümde aynen kullanılabilir.
 */
import { useStore } from 'zustand';
import { createStore, type StoreApi } from 'zustand/vanilla';
import { compile, type CompileError, type Compiled } from '../core/pipeline';
import { runReplayOf } from './logic/run-replay';
import { DEFAULT_EXAMPLE } from './examples';
import { buildParseReplay, stepCount, type ParseReplay, type Stage } from './logic/replay';
import { DEFAULT_PAGE, DEFAULT_PARSE_VIEW, STAGE_PAGE, hasSource, pageInfo, type PageId, type ParseView } from './logic/pages';

export interface JumpRequest {
  line: number;
  col: number;
  /** Aynı yere ikinci tıklamada da tetiklensin diye artan sayaç. */
  seq: number;
}

export interface AppState {
  source: string;
  fileName: string;
  compiled: Compiled;
  /** Derleme başarılıysa programın bir kez çalıştırılmasıyla bulunan çalışma zamanı hatası. */
  runtimeError?: CompileError;
  replay: ParseReplay;
  stage: Stage;
  /** -1 = başlangıç, k = k. adım uygulandı. */
  cursor: number;
  playing: boolean;
  /** adım / saniye */
  speed: number;
  selectedNodeId?: number;
  jump?: JumpRequest;
  /** Açık sayfa: 4 aşamadan biri ya da kod sözlüğü. */
  page: PageId;
  /** Sözdizimi analizi sayfasında açık alt görünüm (sayfadan çıkınca da hatırlanır). */
  parseView: ParseView;
  /** Otomat panelinde tıklanan durum (yoksa aktif durum gösterilir). */
  selectedState?: number;
  /** Parse Tree görünümü: tam CST ya da sadeleştirilmiş. */
  treeMode: 'full' | 'simple';
  /** "Neden böyle?" çekmecesi açık mı. */
  whyOpen: boolean;

  setSource(source: string, fileName?: string): void;
  setStage(stage: Stage): void;
  first(): void;
  prev(): void;
  next(): void;
  last(): void;
  seek(k: number): void;
  togglePlay(): void;
  setSpeed(speed: number): void;
  selectNode(id?: number): void;
  /** Kaynak kodda konuma git (kod sütunu olmayan sayfadaysan Sözcük analizi sayfasına geçer). */
  jumpTo(line: number, col: number): void;
  /** Editör isteği uyguladıktan sonra çağırır (sayfaya yeniden girince eski istek tekrar uygulanmasın). */
  consumeJump(): void;
  setPage(page: PageId, view?: ParseView): void;
  selectState(id?: number): void;
  setTreeMode(mode: 'full' | 'simple'): void;
  setWhyOpen(open: boolean): void;
}

export const SPEED_MIN = 1;
export const SPEED_MAX = 20;

function derive(source: string) {
  const compiled = compile(source);
  const runtimeError = runReplayOf(compiled).error;
  return { compiled, runtimeError, replay: buildParseReplay(compiled.parse) };
}

/** Hata bandı ve editör için: derleme hataları + (varsa) çalışma zamanı hatası. */
export const allErrors = (s: Pick<AppState, 'compiled' | 'runtimeError'>): CompileError[] =>
  s.runtimeError ? [...s.compiled.errors, s.runtimeError] : s.compiled.errors;

export const lastIndex = (s: Pick<AppState, 'compiled' | 'stage'>) => stepCount(s.compiled, s.stage) - 1;

export function createAppStore(source: string, fileName: string): StoreApi<AppState> {
  return createStore<AppState>()((set, get) => {
    const clamp = (k: number) => Math.max(-1, Math.min(k, lastIndex(get())));
    const seek = (k: number) => {
      const cursor = clamp(k);
      set({ cursor, playing: get().playing && cursor < lastIndex(get()) });
    };
    const initial = derive(source);
    /** Aşamaya girerken imleç sona gider: tam sonuç görünür, ▶ baştan oynatır. */
    const enterStage = (stage: Stage) => ({
      stage,
      cursor: stepCount(get().compiled, stage) - 1,
      playing: false,
      selectedNodeId: undefined,
    });

    return {
      source,
      fileName,
      ...initial,
      stage: pageInfo(DEFAULT_PAGE).stage ?? 'parse',
      cursor: stepCount(initial.compiled, pageInfo(DEFAULT_PAGE).stage ?? 'parse') - 1,
      playing: false,
      speed: 4,
      page: DEFAULT_PAGE,
      parseView: DEFAULT_PARSE_VIEW,
      treeMode: 'full',
      whyOpen: false,

      setSource(src, name) {
        const d = derive(src);
        set({
          source: src,
          fileName: name ?? get().fileName,
          ...d,
          cursor: stepCount(d.compiled, get().stage) - 1, // tam sonuç görünsün
          playing: false,
          selectedNodeId: undefined,
        });
      },
      /** Aşamayı değiştirmek = o aşamanın sayfasına gitmek. */
      setStage(stage) {
        get().setPage(STAGE_PAGE[stage]);
      },
      setPage(page, view) {
        const parseView = view ?? get().parseView;
        const stage = pageInfo(page).stage;
        if (stage && stage !== get().stage) set({ ...enterStage(stage), page, parseView });
        else set({ page, parseView });
      },
      first: () => seek(-1),
      prev: () => seek(get().cursor - 1),
      next: () => seek(get().cursor + 1),
      last: () => seek(lastIndex(get())),
      seek,
      togglePlay() {
        const s = get();
        if (s.playing) return set({ playing: false });
        if (lastIndex(s) < 0) return;
        // Sondaysa baştan oynat
        set({ playing: true, cursor: s.cursor >= lastIndex(s) ? -1 : s.cursor });
      },
      setSpeed(speed) {
        set({ speed: Math.max(SPEED_MIN, Math.min(speed, SPEED_MAX)) });
      },
      selectNode(id) {
        set({ selectedNodeId: id });
      },
      jumpTo(line, col) {
        const jump = { line, col, seq: (get().jump?.seq ?? 0) + 1 };
        if (!hasSource(get().page)) get().setPage('scan');
        set({ jump });
      },
      consumeJump() {
        if (get().jump) set({ jump: undefined });
      },
      selectState(id) {
        set({ selectedState: id });
      },
      setTreeMode(treeMode) {
        set({ treeMode });
      },
      setWhyOpen(whyOpen) {
        set({ whyOpen });
      },
    };
  });
}

export const appStore = createAppStore(DEFAULT_EXAMPLE.source, DEFAULT_EXAMPLE.name);

export function useApp<T>(selector: (s: AppState) => T): T {
  return useStore(appStore, selector);
}
