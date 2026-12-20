import type { Token } from '../lexer/tokens';

const quote = (terminal: string) =>
  terminal === '$' ? 'dosya sonu' : terminal === 'ID' || terminal === 'NUMBER' ? terminal : `'${terminal}'`;

export function describeFound(t: Token): string {
  if (t.type === '$') return 'dosya sonu';
  if (t.type === 'ID') return `ID '${t.lexeme}'`;
  if (t.type === 'NUMBER') return `NUMBER '${t.lexeme}'`;
  return `'${t.lexeme}'`;
}

function editDistance(a: string, b: string): number {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array<number>(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}

/** Yanlış yazılmış anahtar kelime için öneri: `PHSE` → `PHASE`. */
function suggestion(found: Token, expected: string[]): string | undefined {
  if (found.type !== 'ID') return undefined;
  const word = found.lexeme.toUpperCase();
  const candidates = expected.filter((e) => /^[A-Z]{2,}$/.test(e) && e !== 'ID' && e !== 'NUMBER');
  let best: string | undefined;
  let bestD = Infinity;
  for (const c of candidates) {
    const dist = editDistance(word, c);
    if (dist < bestD) [best, bestD] = [c, dist];
  }
  return best !== undefined && bestD <= 2 ? best : undefined;
}

/**
 * ACTION satırındaki dolu sütunlardan (beklenen terminaller) okunabilir bir mesaj üretir.
 *  - tek beklenen varsa:            `';' bekleniyordu, 'PHASE' bulundu`
 *  - dosya sonu ve '}' bekleniyorsa: `'}' bekleniyordu, dosya sonu bulundu`
 *  - ';' bekleniyorsa:              önce ';' yazılır, diğer beklenenler parantez içinde listelenir
 *  - aksi halde:                    `ID 'PHSE' beklenmiyordu (beklenenler: …)`
 */
export function syntaxErrorMessage(expected: string[], found: Token): string {
  const list = expected.map(quote).join(', ');
  const foundText = describeFound(found);
  const hint = suggestion(found, expected);
  const hintText = hint ? `; '${hint}' mi demek istediniz?` : '';

  if (expected.length === 1) return `${quote(expected[0])} bekleniyordu, ${foundText} bulundu${hintText}`;

  let primary: string | undefined;
  if (found.type === '$' && expected.includes('}')) primary = '}';
  else if (expected.includes(';')) primary = ';';

  if (primary) return `${quote(primary)} bekleniyordu, ${foundText} bulundu (beklenenler: ${list})${hintText}`;
  return `${foundText} beklenmiyordu (beklenenler: ${list})${hintText}`;
}
