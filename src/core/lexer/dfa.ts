/**
 * Tabloyla çalışan tarayıcı DFA'sı. Tablo veri olarak dışa açıktır, arayüz bu tabloyu kullanarak diyagramı çizer.
 *
 * Kurallar:
 *  - Bir durumdan geçiş varsa karakter tüketilir.
 *  - Geçiş yoksa ve durum kabul eden bir durumsa token üretilir. Karakter tüketilmez (geri bırakılır).
 *    En uzun eşleşme (maximal munch) bu şekilde sağlanır.
 *  - Geçiş yoksa ve durum kabul eden bir durum değilse sözcük hatası oluşur.
 */

export const DFA_STATES = [
  'START', 'IN_ID', 'IN_NUM', 'GT', 'LT', 'EQ', 'BANG', 'SLASH', 'COMMENT', 'ACCEPT', 'ERROR',
] as const;
export type DfaState = (typeof DFA_STATES)[number];

export const CHAR_CLASSES = [
  'LETTER', 'DIGIT', '>', '<', '=', '!', '/', 'NEWLINE', 'SPACE', 'SINGLE', 'OTHER', 'EOF',
] as const;
export type CharClass = (typeof CHAR_CLASSES)[number];

/** Tek karakterlik ve hemen kabul edilen noktalama işaretleri. */
export const SINGLE_CHARS = '{}();,-';

export function classOf(ch: string | undefined): CharClass {
  if (ch === undefined) return 'EOF';
  if (/[A-Za-z_]/.test(ch)) return 'LETTER';
  if (/[0-9]/.test(ch)) return 'DIGIT';
  if (ch === '>' || ch === '<' || ch === '=' || ch === '!' || ch === '/') return ch;
  if (ch === '\n') return 'NEWLINE';
  if (ch === ' ' || ch === '\t' || ch === '\r') return 'SPACE';
  if (SINGLE_CHARS.includes(ch)) return 'SINGLE';
  return 'OTHER';
}

/** Geçiş tablosu: delta[durum][karakter sınıfı] = sonraki durum. */
export const DELTA: Readonly<Record<DfaState, Partial<Record<CharClass, DfaState>>>> = {
  START: {
    LETTER: 'IN_ID', DIGIT: 'IN_NUM',
    '>': 'GT', '<': 'LT', '=': 'EQ', '!': 'BANG', '/': 'SLASH',
    SINGLE: 'ACCEPT', SPACE: 'START', NEWLINE: 'START',
  },
  IN_ID: { LETTER: 'IN_ID', DIGIT: 'IN_ID' },
  IN_NUM: { DIGIT: 'IN_NUM' },
  GT: { '=': 'ACCEPT' },
  LT: { '=': 'ACCEPT' },
  EQ: { '=': 'ACCEPT' },
  BANG: { '=': 'ACCEPT' },
  SLASH: { '/': 'COMMENT' },
  COMMENT: {
    LETTER: 'COMMENT', DIGIT: 'COMMENT', '>': 'COMMENT', '<': 'COMMENT', '=': 'COMMENT', '!': 'COMMENT',
    '/': 'COMMENT', SPACE: 'COMMENT', SINGLE: 'COMMENT', OTHER: 'COMMENT',
  },
  ACCEPT: {},
  ERROR: {},
};

/**
 * Kabul eden durumlar: burada takılınca token üretilir.
 * IN_ID için tür anahtar kelime tablosundan belirlenir (lexer.ts). ACCEPT için tür lexeme'in kendisidir.
 */
export const FINAL_STATES: ReadonlySet<DfaState> = new Set<DfaState>(['IN_ID', 'IN_NUM', 'GT', 'LT', 'ACCEPT']);

/** Yorum durumu bitince token üretilmez, okunan kısım atlanır. */
export const SKIP_STATES: ReadonlySet<DfaState> = new Set<DfaState>(['COMMENT']);
