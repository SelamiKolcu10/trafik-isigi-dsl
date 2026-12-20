/**
 * Üst şeritteki aşama başlıkları ve hata bandı için her aşamanın o anki durumu (saf TS): başarılı, hatalı ya da çalışmadı.
 */
import type { CompileError, Compiled } from '../../core/pipeline';
import { runReplayOf } from './run-replay';

export type StageGroup = 'scan' | 'parse' | 'semantic' | 'run';

export interface StageStatus {
  state: 'ok' | 'error' | 'skipped';
  summary: string;
}

const firstLine = (errors: readonly CompileError[]) => (errors[0] ? `satır ${errors[0].line}` : '');

export function pipelineStatus(c: Compiled, runtimeError?: CompileError): Record<StageGroup, StageStatus> {
  const at = c.failedAt;
  const scan: StageStatus =
    at === 'Lexical'
      ? { state: 'error', summary: `${c.errors.length} sözcük hatası (${firstLine(c.errors)})` }
      : { state: 'ok', summary: `${c.scan.tokens.length} token · ${c.scan.steps.length} DFA adımı` };

  const parse: StageStatus =
    at === 'Lexical'
      ? { state: 'skipped', summary: 'Çalışmadı: sözcük hatası' }
      : at === 'Syntax'
        ? { state: 'error', summary: `Sözdizimi hatası (${firstLine(c.errors)})` }
        : { state: 'ok', summary: `${c.parse!.steps.length} adım · ${c.parse!.nodes.size} düğüm` };

  const semantic: StageStatus =
    at === 'Lexical' || at === 'Syntax'
      ? { state: 'skipped', summary: 'Çalışmadı: ağaç yok' }
      : at === 'Semantic'
        ? { state: 'error', summary: `${c.errors.length} anlamsal hata (${firstLine(c.errors)})` }
        : { state: 'ok', summary: `${c.semantic!.symbols.size} yol · ${c.semantic!.checks.length} kontrol geçti` };

  let run: StageStatus;
  if (!c.ok) run = { state: 'skipped', summary: 'Çalışmadı: derleme hatalı' };
  else if (runtimeError) run = { state: 'error', summary: `Çalışma zamanı hatası (satır ${runtimeError.line})` };
  else {
    const r = runReplayOf(c);
    run = { state: 'ok', summary: `${r.duration} sn · ${r.summary?.totalPassed ?? 0} araç geçti` };
  }
  return { scan, parse, semantic, run };
}
