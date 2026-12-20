import { describe, expect, it } from 'vitest';
import { scan } from '../src/core/lexer/lexer';

const types = (src: string) => scan(src).tokens.map((t) => t.type);

describe('lexer', () => {
  it('anahtar kelimeler önce ID olarak taranır, sonra tablodan kontrol edilir', () => {
    expect(types('INTERSECTION main PHASE phase NORTH GREEN')).toEqual([
      'INTERSECTION', 'ID', 'PHASE', 'ID', 'NORTH', 'GREEN', '$',
    ]);
  });

  it('en uzun eşleşme: >= tek token, > ve = ayrı değil', () => {
    expect(types('a>=b a>b a<=1 a==1 a!=1 a<1')).toEqual([
      'ID', '>=', 'ID', 'ID', '>', 'ID', 'ID', '<=', 'NUMBER', 'ID', '==', 'NUMBER', 'ID', '!=', 'NUMBER', 'ID', '<', 'NUMBER', '$',
    ]);
  });

  it('noktalama, sayılar ve negatif işaret', () => {
    const { tokens } = scan('{ } ( ) ; , -5 123');
    expect(tokens.map((t) => t.type)).toEqual(['{', '}', '(', ')', ';', ',', '-', 'NUMBER', 'NUMBER', '$']);
    expect(tokens[8].lexeme).toBe('123');
  });

  it('yorum ve boşluklar atlanır, satır/sütun doğru tutulur', () => {
    const { tokens, errors } = scan('// yorum > = @\n  ROAD NORTH; // sonda yorum\nALL');
    expect(errors).toEqual([]);
    expect(tokens.map((t) => [t.type, t.line, t.col])).toEqual([
      ['ROAD', 2, 3], ['NORTH', 2, 8], [';', 2, 13], ['ALL', 3, 1], ['$', 3, 4],
    ]);
  });

  it('geçersiz karakterden sonra tarama devam eder, birden fazla hata raporlanır', () => {
    const { tokens, errors } = scan('ROAD @ NORTH\n  # ;');
    expect(tokens.map((t) => t.type)).toEqual(['ROAD', 'NORTH', ';', '$']);
    expect(errors.map((e) => [e.line, e.col, e.message])).toEqual([
      [1, 6, "geçersiz karakter '@'"],
      [2, 3, "geçersiz karakter '#'"],
    ]);
    expect(errors[0].kind).toBe('Lexical');
  });

  it("tek başına '=', '!' ve '/' hatadır", () => {
    const { errors, tokens } = scan('a = b ! c / d');
    expect(errors.map((e) => e.message)).toEqual([
      "tek başına '=' geçersiz ('==' mi demek istediniz?)",
      "tek başına '!' geçersiz ('!=' mi demek istediniz?)",
      "tek başına '/' geçersiz (yorum için '//' kullanın)",
    ]);
    expect(tokens.map((t) => t.lexeme)).toEqual(['a', 'b', 'c', 'd', '']);
  });

  it('DFA adımları: her token için bir kabul adımı, geri bırakılan karakter tüketilmez', () => {
    const { steps } = scan('ab>=1');
    expect(steps.map((s) => `${s.fromState}->${s.toState}${s.consumed ? '' : '*'}`)).toEqual([
      'START->IN_ID', 'IN_ID->IN_ID', 'IN_ID->ACCEPT*', // 'ab' ('>' geri bırakılır)
      'START->GT', 'GT->ACCEPT', // '>='
      'START->IN_NUM', 'IN_NUM->ACCEPT*', // '1' (EOF'ta kabul)
    ]);
    expect(steps.filter((s) => s.emitted).map((s) => s.emitted!.lexeme)).toEqual(['ab', '>=', '1']);
  });
});
