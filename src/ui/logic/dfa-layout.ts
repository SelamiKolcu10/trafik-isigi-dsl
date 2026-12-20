/**
 * Scanner DFA diyagramının yerleşimi (saf TS). 11 durum az olduğu için koordinatlar elle verilir;
 * kenarlar çekirdekteki DELTA tablosundan türetilir, böylece tablo değişirse diyagram da değişir.
 */
import { DELTA, DFA_STATES, FINAL_STATES, SKIP_STATES, type CharClass, type DfaState } from '../../core/pipeline';

export const DFA_WIDTH = 790;
export const DFA_HEIGHT = 630;
export const DFA_R = 22;

/**
 * Sütun düzeni: START solda, tek adımda ulaşılan 7 durum ortada, ACCEPT ve ERROR sağda.
 * START → ACCEPT ve START → ERROR düz kenarları sütundaki boşluklardan (GT–LT, LT–EQ) geçer.
 */
export const DFA_LAYOUT: Readonly<Record<DfaState, { x: number; y: number }>> = {
  START: { x: 100, y: 285 },
  IN_ID: { x: 330, y: 75 },
  IN_NUM: { x: 330, y: 165 },
  GT: { x: 330, y: 248 },
  LT: { x: 330, y: 322 },
  EQ: { x: 330, y: 392 },
  BANG: { x: 330, y: 468 },
  SLASH: { x: 330, y: 545 },
  COMMENT: { x: 540, y: 570 },
  ACCEPT: { x: 690, y: 285 },
  ERROR: { x: 690, y: 470 },
};

/** Kendine dönen ilmeğin yönü (derece, 0 = sağ, -90 = yukarı). */
const LOOP_ANGLE: Partial<Record<DfaState, number>> = { START: -90, IN_ID: -90, IN_NUM: -35, COMMENT: 0 };

/** Etiketin kenar üzerindeki yeri (0 = kaynak, 1 = hedef); varsayılan 0.5. */
const LABEL_AT: Partial<Record<string, number>> = {
  'START>ACCEPT': 0.5,
  'START>ERROR': 0.42,
  'START>IN_ID': 0.55,
  'START>IN_NUM': 0.6,
  'START>GT': 0.62,
  'START>LT': 0.62,
  'START>EQ': 0.62,
  'START>BANG': 0.6,
  'START>SLASH': 0.55,
  'COMMENT>START': 0.3,
};

export type DfaEdgeKind = 'delta' | 'implicit';

export interface DfaEdge {
  from: DfaState;
  to: DfaState;
  /** Karakter sınıfları (birleşik kenar). */
  classes: string[];
  label: string;
  self: boolean;
  /**
   * delta: karakter tüketilir (DELTA tablosu).
   * implicit: geçiş yok, karakter geri bırakılır — token kabulü, yorum sonu ya da hata (lexer.ts).
   */
  kind: DfaEdgeKind;
  /** Eğri miktarı (px, + saat yönü). 0 = düz. */
  bend: number;
  /** Etiketin kenar boyunca konumu (0–1). */
  labelAt: number;
}

const CLASS_LABEL: Partial<Record<CharClass, string>> = {
  LETTER: 'harf',
  DIGIT: 'rakam',
  SINGLE: '{ } ( ) ; , -',
  SPACE: 'boşluk',
  NEWLINE: '\\n',
  OTHER: 'diğer',
  EOF: 'EOF',
};

const labelOf = (classes: string[], from: DfaState, to: DfaState): string => {
  if (from === to && from === 'COMMENT') return '\\n hariç her şey';
  return classes.map((c) => CLASS_LABEL[c as CharClass] ?? c).join(', ');
};

/** Düz kenarı bir düğüme çarpmasın diye eğenler. */
const BEND: Partial<Record<string, number>> = {
  'SLASH>ERROR': 20,
  'COMMENT>START': -40,
};

/** Tabloda olmayan ama lexer'ın yaptığı geçişler (ScanStep.consumed === false ya da ERROR). */
const IMPLICIT: ReadonlyArray<[DfaState, DfaState, string]> = [
  ...[...FINAL_STATES]
    .filter((s) => s !== 'ACCEPT')
    .map((s): [DfaState, DfaState, string] => [s, 'ACCEPT', '↩']),
  ...[...SKIP_STATES].map((s): [DfaState, DfaState, string] => [s, 'START', '\\n, EOF ↩']),
  ['START', 'ERROR', 'diğer'],
  ...(['EQ', 'BANG', 'SLASH'] as DfaState[]).map((s): [DfaState, DfaState, string] => [s, 'ERROR', '↩']),
];

export function dfaEdges(): DfaEdge[] {
  const edges: DfaEdge[] = [];
  for (const from of DFA_STATES) {
    const byTarget = new Map<DfaState, string[]>();
    for (const [cls, to] of Object.entries(DELTA[from]) as [CharClass, DfaState][]) {
      if (!byTarget.has(to)) byTarget.set(to, []);
      byTarget.get(to)!.push(cls);
    }
    for (const [to, classes] of byTarget)
      edges.push({
        from,
        to,
        classes,
        label: labelOf(classes, from, to),
        self: from === to,
        kind: 'delta',
        bend: BEND[`${from}>${to}`] ?? 0,
        labelAt: LABEL_AT[`${from}>${to}`] ?? 0.5,
      });
  }
  for (const [from, to, label] of IMPLICIT) {
    // Aynı çift DELTA'da da varsa (GT/LT → ACCEPT: '=' tüketilir, diğer karakter geri bırakılır) tek kenarda birleşir.
    const same = edges.find((e) => e.from === from && e.to === to);
    if (same) {
      same.label += `, ${label}`;
      continue;
    }
    edges.push({ from, to, classes: [], label, self: false, kind: 'implicit', bend: BEND[`${from}>${to}`] ?? 0, labelAt: LABEL_AT[`${from}>${to}`] ?? 0.5 });
  }
  return edges;
}

/** Bir tarama adımının diyagramdaki kenarı (yoksa undefined). */
export function findDfaEdge(edges: DfaEdge[], from: DfaState, to: DfaState): DfaEdge | undefined {
  return edges.find((e) => e.from === from && e.to === to);
}

export interface EdgeGeometry {
  d: string;
  labelX: number;
  labelY: number;
}

/** Kenarın SVG yolu: düz, eğri (quadratic) ya da durumun dışına doğru kendine dönen ilmek. */
export function edgeGeometry(e: DfaEdge, r = DFA_R): EdgeGeometry {
  const a = DFA_LAYOUT[e.from];
  const b = DFA_LAYOUT[e.to];
  if (e.self) {
    const th = ((LOOP_ANGLE[e.from] ?? -90) * Math.PI) / 180;
    const at = (ang: number, dist: number) => ({ x: a.x + Math.cos(ang) * dist, y: a.y + Math.sin(ang) * dist });
    const s = at(th - 0.45, r);
    const t = at(th + 0.45, r);
    const c1 = at(th - 0.6, r + 42);
    const c2 = at(th + 0.6, r + 42);
    const l = at(th, r + 44);
    return { d: `M ${s.x} ${s.y} C ${c1.x} ${c1.y}, ${c2.x} ${c2.y}, ${t.x} ${t.y}`, labelX: l.x, labelY: l.y + (Math.sin(th) < -0.5 ? -2 : 4) };
  }
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const mx = (a.x + b.x) / 2 + (-dy / len) * e.bend;
  const my = (a.y + b.y) / 2 + (dx / len) * e.bend;
  // Uçları dairenin kenarına çek (kontrol noktasına doğru).
  const trim = (p: { x: number; y: number }, q: { x: number; y: number }) => {
    const l = Math.hypot(q.x - p.x, q.y - p.y) || 1;
    return { x: p.x + ((q.x - p.x) / l) * r, y: p.y + ((q.y - p.y) / l) * r };
  };
  const s = trim(a, { x: mx, y: my });
  const t = trim(b, { x: mx, y: my });
  // Quadratic eğrinin orta noktası = (s + 2c + t) / 4 → c, ortası (mx,my) olacak şekilde seçilir.
  const cx = 2 * mx - (s.x + t.x) / 2;
  const cy = 2 * my - (s.y + t.y) / 2;
  // Etiket: eğri üzerinde labelAt konumu.
  const u = e.labelAt;
  const lx = (1 - u) ** 2 * s.x + 2 * (1 - u) * u * cx + u * u * t.x;
  const ly = (1 - u) ** 2 * s.y + 2 * (1 - u) * u * cy + u * u * t.y;
  return { d: `M ${s.x} ${s.y} Q ${cx} ${cy} ${t.x} ${t.y}`, labelX: lx, labelY: ly - 4 };
}
