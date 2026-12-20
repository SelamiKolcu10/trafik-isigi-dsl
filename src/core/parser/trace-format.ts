/**
 * Parse trace satırlarının metin biçimi (CLI ve arayüz ortak kullanır).
 * Satır: `Adım │ Stack │ Kalan girdi │ Eylem`.
 */
import type { Token } from '../lexer/tokens';
import { describeAction, type ParseTable } from '../lr1/table';
import type { ParseStep } from './lr1-parser';

/** Yığın, durum ve sembollerin iç içe yazımıyla: `0 ROAD 3 NORTH 7`. */
export function formatStack(step: ParseStep): string {
  return step.stateStack.map((st, i) => (i === 0 ? `${st}` : `${step.symbolStack[i - 1]} ${st}`)).join(' ');
}

/** Henüz okunmamış token türleri (lookahead dahil): `; PHASE NORTH … $`. */
export function remainingInput(step: ParseStep, tokens: readonly Token[]): string {
  return tokens
    .slice(step.inputPos)
    .map((t) => t.type)
    .join(' ');
}

/** `shift 5`, `reduce 16: phase_stmt → …`, `accept` veya `HATA`. */
export function describeStep(step: ParseStep, table: ParseTable): string {
  return step.action.kind === 'error' ? 'HATA' : describeAction(step.action, table);
}
