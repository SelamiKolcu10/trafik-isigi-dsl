/**
 * CodeMirror eklentileri: kendi lexer'ımızla renklendirme, adım vurgusu ve harici değişiklik işareti.
 * Renklendirme hazır bir dil paketi değil, derleyicinin kendi `scan()` çıktısıdır.
 */
import { Annotation, RangeSetBuilder, StateEffect, StateField, type Text } from '@codemirror/state';
import { Decoration, EditorView, ViewPlugin, type DecorationSet, type ViewUpdate } from '@codemirror/view';
import { scan, tokenCategory, type TokenCategory } from '../../../core/pipeline';

const CATEGORY_CLASS: Record<TokenCategory, string> = {
  'Anahtar kelime': 'tk-kw',
  Yön: 'tk-dir',
  Renk: 'tk-color',
  ID: 'tk-id',
  NUMBER: 'tk-num',
  'İlişkisel operatör': 'tk-op',
  Noktalama: 'tk-punct',
  'Dosya sonu': '',
};

const marks = new Map<string, Decoration>();
const mark = (cls: string) => {
  let m = marks.get(cls);
  if (!m) marks.set(cls, (m = Decoration.mark({ class: cls })));
  return m;
};

function highlight(view: EditorView): DecorationSet {
  const text = view.state.doc.toString();
  const spans: { from: number; to: number; cls: string }[] = [];
  for (const t of scan(text).tokens) {
    const base = CATEGORY_CLASS[tokenCategory(t.type)];
    if (!base || !t.lexeme) continue;
    const cls = base === 'tk-color' ? `${base} tk-${t.type.toLowerCase()}` : base;
    spans.push({ from: t.offset, to: t.offset + t.lexeme.length, cls });
  }
  // Yorumlar token üretmez; dilde string olmadığı için `//` satır sonuna kadar yorumdur.
  for (const m of text.matchAll(/\/\/[^\n]*/g)) spans.push({ from: m.index, to: m.index + m[0].length, cls: 'tk-comment' });
  spans.sort((a, b) => a.from - b.from);
  const b = new RangeSetBuilder<Decoration>();
  for (const s of spans) b.add(s.from, s.to, mark(s.cls));
  return b.finish();
}

export const lexerHighlight = ViewPlugin.fromClass(
  class {
    decorations: DecorationSet;
    constructor(view: EditorView) {
      this.decorations = highlight(view);
    }
    update(u: ViewUpdate) {
      if (u.docChanged) this.decorations = highlight(u.view);
    }
  },
  { decorations: (v) => v.decorations },
);

export interface ActiveRange {
  from: number;
  to: number;
  error?: boolean;
}

export const setActiveRange = StateEffect.define<ActiveRange | null>();

/** Aktif token / düğüm aralığı (adım çubuğu ya da ağaçta seçilen düğüm). */
export const activeRange = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update(deco, tr) {
    deco = deco.map(tr.changes);
    for (const e of tr.effects) {
      if (!e.is(setActiveRange)) continue;
      const r = e.value;
      deco =
        r && r.to > r.from && r.to <= tr.state.doc.length
          ? Decoration.set([mark(r.error ? 'cm-step-active is-error' : 'cm-step-active').range(r.from, r.to)])
          : Decoration.none;
    }
    return deco;
  },
  provide: (f) => EditorView.decorations.from(f),
});

/** Dosya/örnek yüklemesinden gelen değişiklik (yeniden derlemeyi tetiklemesin). */
export const External = Annotation.define<boolean>();

/** 1 tabanlı satır/sütunu belge offset'ine çevirir (sınırlara kenetlenir). */
export function toOffset(doc: Text, line: number, col: number): number {
  const l = doc.line(Math.max(1, Math.min(line, doc.lines)));
  return Math.min(l.from + Math.max(col, 1) - 1, l.to);
}
