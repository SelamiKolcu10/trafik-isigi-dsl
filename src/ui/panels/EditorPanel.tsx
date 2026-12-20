import { lintGutter, setDiagnostics, type Diagnostic } from '@codemirror/lint';
import type { StateEffect } from '@codemirror/state';
import { EditorView } from '@codemirror/view';
import { basicSetup } from 'codemirror';
import { useEffect, useMemo, useRef } from 'react';
import { PanelHeader } from '../components/PanelHeader';
import { Icon } from '../components/Icon';
import { EXAMPLES, type ExampleGroup } from '../examples';
import { nodeRange, stepView } from '../logic/replay';
import { openTextFile, saveTextFile } from '../platform/files';
import { allErrors, appStore, useApp } from '../store';
import { External, activeRange, lexerHighlight, setActiveRange, toOffset, type ActiveRange } from './editor/extensions';

const GROUPS: ExampleGroup[] = ['Örnek', 'Geçerli', 'Hatalı'];

/**
 * Kaynak kod: her aşama sayfasının solunda aynı yerde durur. Adım oynarken o adımın karakteri, token'ı
 * ya da deyimi vurgulanır (`steps` false ise yalnızca hatalar ve seçimler gösterilir).
 */
export function EditorPanel({ steps = true }: { steps?: boolean }) {
  const host = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);

  const source = useApp((s) => s.source);
  const fileName = useApp((s) => s.fileName);
  const compiled = useApp((s) => s.compiled);
  const runtimeError = useApp((s) => s.runtimeError);
  const stage = useApp((s) => s.stage);
  const cursor = useApp((s) => s.cursor);
  const selectedNodeId = useApp((s) => s.selectedNodeId);
  const jump = useApp((s) => s.jump);

  // Editör sayfa açılınca kurulur; kullanıcı yazınca 250 ms sonra yeniden derlenir.
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let pending = false;
    const view = new EditorView({
      parent: host.current!,
      doc: appStore.getState().source,
      extensions: [
        basicSetup,
        EditorView.lineWrapping,
        lintGutter(),
        lexerHighlight,
        activeRange,
        EditorView.updateListener.of((u) => {
          if (!u.docChanged || u.transactions.some((t) => t.annotation(External))) return;
          clearTimeout(timer);
          pending = true;
          timer = setTimeout(() => {
            pending = false;
            appStore.getState().setSource(u.state.doc.toString());
          }, 250);
        }),
      ],
    });
    viewRef.current = view;
    return () => {
      clearTimeout(timer);
      // Sayfadan çıkarken bekleyen yazım kaybolmasın.
      if (pending) appStore.getState().setSource(view.state.doc.toString());
      view.destroy();
      viewRef.current = null;
    };
  }, []);

  // Örnek ya da dosya yüklenince belgeyi değiştir.
  useEffect(() => {
    const view = viewRef.current;
    if (!view || view.state.doc.toString() === source) return;
    view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: source }, annotations: External.of(true) });
  }, [source]);

  // Hataların altını çiz.
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const doc = view.state.doc;
    const diagnostics: Diagnostic[] = allErrors({ compiled, runtimeError }).map((e) => {
      const from = toOffset(doc, e.line, e.col);
      const word = view.state.wordAt(from);
      const to = word && word.from === from ? word.to : Math.min(from + 1, doc.length);
      return { from, to, severity: 'error', source: e.kind, message: e.message };
    });
    view.dispatch(setDiagnostics(view.state, diagnostics));
  }, [compiled, runtimeError]);

  // Adım vurgusu (ağaçta seçili düğüm öncelikli).
  const range = useMemo<ActiveRange | null>(() => {
    const node = selectedNodeId !== undefined ? compiled.parse?.nodes.get(selectedNodeId) : undefined;
    if (node) return nodeRange(node);
    if (!steps) return null;
    const v = stepView(compiled, stage, cursor);
    return v.range ? { ...v.range, error: v.isError } : null;
  }, [compiled, stage, cursor, selectedNodeId, steps]);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const effects: StateEffect<unknown>[] = [setActiveRange.of(range)];
    if (range && range.to <= view.state.doc.length)
      effects.push(EditorView.scrollIntoView(range.from, { y: 'nearest', yMargin: 48 }));
    view.dispatch({ effects });
  }, [range]);

  // Başka sayfadan "editörde göster" isteği: uygulanınca tüketilir (sayfaya yeniden girince tekrarlanmasın).
  useEffect(() => {
    const view = viewRef.current;
    if (!view || !jump) return;
    const pos = toOffset(view.state.doc, jump.line, jump.col);
    view.dispatch({ selection: { anchor: pos }, effects: EditorView.scrollIntoView(pos, { y: 'center' }) });
    view.focus();
    appStore.getState().consumeJump();
  }, [jump]);

  const { setSource } = appStore.getState();
  const current = EXAMPLES.find((e) => e.name === fileName);

  return (
    <section className="panel panel-editor" aria-label="Kaynak kod">
      <PanelHeader title="Kaynak kod" meta={current ? undefined : <span className="file-name">{fileName}</span>}>
        <select
          className="select"
          aria-label="Örnek program"
          value={current?.path ?? ''}
          onChange={(e) => {
            const ex = EXAMPLES.find((x) => x.path === e.target.value);
            if (ex) setSource(ex.source, ex.name);
          }}
        >
          {!current && <option value="">Örnek seç…</option>}
          {GROUPS.map((g) => (
            <optgroup key={g} label={g}>
              {EXAMPLES.filter((x) => x.group === g).map((x) => (
                <option key={x.path} value={x.path}>
                  {x.name}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
        <button
          className="icon-btn"
          aria-label="Dosya aç"
          title="Dosya aç (.tl)"
          onClick={async () => {
            const f = await openTextFile();
            if (f) setSource(f.text, f.name);
          }}
        >
          <Icon name="open" />
        </button>
        <button
          className="icon-btn"
          aria-label="Kaydet"
          title="Kaydet"
          onClick={() => saveTextFile(fileName || 'program.tl', viewRef.current?.state.doc.toString() ?? source)}
        >
          <Icon name="save" />
        </button>
      </PanelHeader>
      <div className="editor-host" ref={host} />
    </section>
  );
}
