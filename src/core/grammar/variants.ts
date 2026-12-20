import { makeGrammar, TRAFFIC_RULES } from './grammar';

/**
 * Rapor için dangling-else demosu: bloklar süslü parantezsiz olursa
 * `IF c IF c s ELSE s` iki şekilde ayrıştırılabilir ve tablo üreteci shift/reduce çakışması bulur.
 * Çözüm: çakışmada shift tercih edilir (ELSE en yakın IF'e bağlanır) ya da gramere `{ }` zorunluluğu getirilir
 * (asıl gramerimizin yaptığı budur).
 */
const DANGLING_RULES: ReadonlyArray<readonly [string, string]> = [
  ...TRAFFIC_RULES.filter(([lhs]) => lhs !== 'if_stmt'),
  ['if_stmt', 'IF cond stmt'],
  ['if_stmt', 'IF cond stmt ELSE stmt'],
];

export const DANGLING_ELSE_GRAMMAR = makeGrammar('Dangling-else varyantı (parantezsiz IF)', 'program', DANGLING_RULES);
