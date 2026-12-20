import { useEffect } from 'react';
import { describeStep, getTable, type Compiled } from '../../core/pipeline';
import { stepCount, type Stage } from '../logic/replay';
import { showChar } from '../logic/explain-step';
import { activeEventAt, describeEvent, eventProgress, runReplayOf } from '../logic/run-replay';
import { SPEED_MAX, SPEED_MIN, appStore, useApp } from '../store';
import { Icon } from './Icon';

/** O anki adımın tek satırlık açıklaması. */
function stepCaption(c: Compiled, stage: Stage, cursor: number): string {
  if (cursor < 0) return 'Başlangıç: henüz adım uygulanmadı';
  if (stage === 'scan') {
    const s = c.scan.steps[cursor];
    if (!s) return '';
    const base = `'${showChar(s.char)}'  ${s.fromState} → ${s.toState}`;
    if (s.error) return `${base}  ·  hata: ${s.error}`;
    if (s.emitted) return `${base}  ·  token ${s.emitted.type}${s.emitted.lexeme && s.emitted.lexeme !== s.emitted.type ? ` '${s.emitted.lexeme}'` : ''}`;
    return s.consumed ? base : `${base}  (geri bırakıldı)`;
  }
  if (stage === 'run') {
    const e = activeEventAt(runReplayOf(c), cursor);
    const prog = eventProgress(e, cursor);
    return `t = ${cursor} sn${e ? `  ·  ${describeEvent(e)}` : ''}${prog ? `  ·  ${prog}` : ''}`;
  }
  const s = c.parse?.steps[cursor];
  if (!s) return '';
  const cell = `ACTION[${s.tableCell[0]}, ${s.tableCell[1]}]`;
  if (s.action.kind === 'error') return `${cell} boş  ·  beklenen: ${s.action.expected.join(' ')}`;
  const go = s.gotoCell ? `  ·  GOTO[${s.gotoCell[0]}, ${s.gotoCell[1]}]` : '';
  return `${cell} = ${describeStep(s, getTable().table)}${go}`;
}

/** Oynatma döngüsü ve klavye kısayolları. */
function usePlayback() {
  const playing = useApp((s) => s.playing);
  const speed = useApp((s) => s.speed);

  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => appStore.getState().next(), 1000 / speed);
    return () => clearInterval(id);
  }, [playing, speed]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t?.closest('.cm-editor, input, select, textarea, button') || e.altKey || e.ctrlKey || e.metaKey) return;
      const s = appStore.getState();
      const actions: Record<string, () => void> = {
        ArrowLeft: s.prev,
        ArrowRight: s.next,
        Home: s.first,
        End: s.last,
        ' ': s.togglePlay,
      };
      const act = actions[e.key];
      if (act) {
        e.preventDefault();
        act();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}

/** Adım kontrolü: aşama, açık sayfadan gelir (Sözcük → DFA adımları, Sözdizimi → shift/reduce, Çalıştırma → saniyeler). */
export function StepBar() {
  usePlayback();
  const compiled = useApp((s) => s.compiled);
  const stage = useApp((s) => s.stage);
  const cursor = useApp((s) => s.cursor);
  const playing = useApp((s) => s.playing);
  const speed = useApp((s) => s.speed);
  const { first, prev, next, last, togglePlay, setSpeed, seek } = appStore.getState();

  const total = stepCount(compiled, stage);
  const atStart = cursor < 0;
  const atEnd = cursor >= total - 1;

  return (
    <div className="stepbar" role="toolbar" aria-label="Adım kontrolü">
      <div className="transport">
        <button className="icon-btn" onClick={first} disabled={atStart} title="Başa dön (Home)" aria-label="Başa dön">
          <Icon name="first" />
        </button>
        <button className="icon-btn" onClick={prev} disabled={atStart} title="Önceki adım (←)" aria-label="Önceki adım">
          <Icon name="prev" />
        </button>
        <button
          className="icon-btn is-primary"
          onClick={togglePlay}
          disabled={total === 0}
          title="Oynat / duraklat (boşluk)"
          aria-label={playing ? 'Duraklat' : 'Oynat'}
        >
          <Icon name={playing ? 'pause' : 'play'} />
        </button>
        <button className="icon-btn" onClick={next} disabled={atEnd} title="Sonraki adım (→)" aria-label="Sonraki adım">
          <Icon name="next" />
        </button>
        <button className="icon-btn" onClick={last} disabled={atEnd} title="Sona git (End)" aria-label="Sona git">
          <Icon name="last" />
        </button>
      </div>

      <label className="scrub">
        <span className="sr-only">Adım</span>
        <input
          type="range"
          min={-1}
          max={Math.max(total - 1, -1)}
          value={cursor}
          disabled={total === 0}
          onChange={(e) => seek(Number(e.target.value))}
        />
        <span className="counter">
          {cursor + 1}
          <span className="counter-sep">/</span>
          {total}
        </span>
      </label>

      <label className="speed" title="Oynatma hızı (adım/sn)">
        <span>Hız</span>
        <input
          type="range"
          min={SPEED_MIN}
          max={SPEED_MAX}
          value={speed}
          onChange={(e) => setSpeed(Number(e.target.value))}
        />
        <span className="speed-val">{speed}/sn</span>
      </label>

      <p className="caption" aria-live="polite">
        {total === 0 ? 'Bu aşamada oynatılacak adım yok' : stepCaption(compiled, stage, cursor)}
      </p>
    </div>
  );
}
