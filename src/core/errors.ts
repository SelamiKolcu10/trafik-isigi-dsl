export type ErrorKind = 'Lexical' | 'Syntax' | 'Semantic' | 'Runtime';

export interface CompileError {
  kind: ErrorKind;
  line: number;
  col: number;
  message: string;
  /** Anlamsal kontrollerde hangi kontrolden geldiği (UI ✓/✗ listesi için). */
  check?: string;
}

/** `Satır L, sütun C: mesaj` (anlamsal/çalışma zamanı hatalarında yalnızca satır). */
export function formatError(e: CompileError): string {
  const where =
    e.kind === 'Lexical' || e.kind === 'Syntax' ? `Satır ${e.line}, sütun ${e.col}` : `Satır ${e.line}`;
  return `${where}: ${e.message}`;
}
