export const KEYWORDS = [
  'INTERSECTION', 'ROAD', 'RATE', 'PHASE', 'ALL', 'IF', 'ELSE', 'REPEAT', 'QUEUE', 'AND', 'OR',
] as const;
export const DIRECTIONS = ['NORTH', 'SOUTH', 'EAST', 'WEST'] as const;
export const COLORS = ['GREEN', 'YELLOW', 'RED'] as const;
export const RELOPS = ['>=', '<=', '==', '!=', '>', '<'] as const;
export const PUNCTUATION = ['{', '}', '(', ')', ';', ',', '-'] as const;

export type Keyword = (typeof KEYWORDS)[number];
export type Direction = (typeof DIRECTIONS)[number];
export type Color = (typeof COLORS)[number];
export type RelOp = (typeof RELOPS)[number];
export type Punctuation = (typeof PUNCTUATION)[number];

/** Terminal adı = token türü. `$` dosya sonudur. */
export type TokenType = Keyword | Direction | Color | RelOp | Punctuation | 'ID' | 'NUMBER' | '$';

export const EOF: TokenType = '$';

/**
 * Anahtar kelime tablosu: bir kelime önce ID olarak taranır, sonra bu tabloda aranır.
 * Bulunursa ayrılmış kelimenin kendi türünü alır, bulunamazsa ID olarak kalır.
 */
export const RESERVED: ReadonlyMap<string, TokenType> = new Map(
  [...KEYWORDS, ...DIRECTIONS, ...COLORS].map((w) => [w, w as TokenType]),
);

export interface Pos {
  line: number; // 1 tabanlı
  col: number; // 1 tabanlı
  offset: number; // 0 tabanlı karakter indeksi
}

export interface Token {
  type: TokenType;
  lexeme: string;
  line: number;
  col: number;
  offset: number;
}

export type TokenCategory =
  | 'Anahtar kelime' | 'Yön' | 'Renk' | 'ID' | 'NUMBER' | 'İlişkisel operatör' | 'Noktalama' | 'Dosya sonu';

export function tokenCategory(type: TokenType): TokenCategory {
  if ((KEYWORDS as readonly string[]).includes(type)) return 'Anahtar kelime';
  if ((DIRECTIONS as readonly string[]).includes(type)) return 'Yön';
  if ((COLORS as readonly string[]).includes(type)) return 'Renk';
  if ((RELOPS as readonly string[]).includes(type)) return 'İlişkisel operatör';
  if ((PUNCTUATION as readonly string[]).includes(type)) return 'Noktalama';
  if (type === 'ID') return 'ID';
  if (type === 'NUMBER') return 'NUMBER';
  return 'Dosya sonu';
}

export function tokenEnd(t: Token): Pos {
  return { line: t.line, col: t.col + t.lexeme.length, offset: t.offset + t.lexeme.length };
}
