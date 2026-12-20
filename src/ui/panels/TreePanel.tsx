import { select } from 'd3-selection';
import { zoom, zoomIdentity, type D3ZoomEvent, type ZoomBehavior, type ZoomTransform } from 'd3-zoom';
import { useCallback, useEffect, useMemo, useRef } from 'react';
import { formatProduction, getTable, type ParseNode } from '../../core/pipeline';
import { ExportButtons } from '../components/ExportButtons';
import { Icon } from '../components/Icon';
import { PanelHeader } from '../components/PanelHeader';
import { forestAt, stepView } from '../logic/replay';
import { countLeaves, isPunctuationType, simplifyForest, visibleId } from '../logic/simplify-tree';
import { NODE_DX, layoutForest, type LaidNode } from '../logic/tree-layout';
import { appStore, useApp } from '../store';

const BOX_H = 36;
const CHAR_W = 7.2;
const boxWidth = (n: { label: string; sub?: string }) =>
  Math.max(44, Math.max(n.label.length, n.sub?.length ?? 0) * CHAR_W + 18);

/** Ebeveynin alt kenarından çocuğun üst kenarına yumuşak kavis. */
const linkPath = (p: LaidNode, c: LaidNode) => {
  const y1 = p.y + BOX_H / 2;
  const y2 = c.y - BOX_H / 2;
  const my = (y1 + y2) / 2;
  return `M${p.x},${y1} C${p.x},${my} ${c.x},${my} ${c.x},${y2}`;
};

const EMPTY = new Map<number, ParseNode>();

export function TreePanel() {
  const compiled = useApp((s) => s.compiled);
  const replay = useApp((s) => s.replay);
  const stage = useApp((s) => s.stage);
  const cursor = useApp((s) => s.cursor);
  const selectedNodeId = useApp((s) => s.selectedNodeId);
  const treeMode = useApp((s) => s.treeMode);
  const { selectNode, setTreeMode } = appStore.getState();
  const simple = treeMode === 'simple';

  const svgRef = useRef<SVGSVGElement>(null);
  const gRef = useRef<SVGGElement>(null);
  const zoomRef = useRef<ZoomBehavior<SVGSVGElement, unknown> | null>(null);
  const tRef = useRef<ZoomTransform>(zoomIdentity);

  const parse = compiled.parse;
  const nodes = parse?.nodes ?? EMPTY;
  const finalRoots = useMemo(
    () => (parse?.tree ? [parse.tree.id] : (replay.forests.at(-1) ?? [])),
    [parse, replay],
  );
  const roots = useMemo(
    () => (stage === 'parse' ? forestAt(replay, cursor) : finalRoots),
    [stage, replay, cursor, finalRoots],
  );
  // Sade görünüm yalnızca gösterimdir: orman her adımda sadeleştirilir, gizli id'ler görünür ataya eşlenir.
  const shownForest = useMemo(() => (simple ? simplifyForest(roots, nodes) : undefined), [simple, roots, nodes]);
  const vis = (id: number | undefined) => (shownForest ? visibleId(shownForest, id) : id);
  const layout = useMemo(
    () => (shownForest ? layoutForest(shownForest.rootIds, shownForest.nodes) : layoutForest(roots, nodes)),
    [shownForest, roots, nodes],
  );
  const byId = useMemo(() => new Map(layout.nodes.map((n) => [n.id, n])), [layout]);
  // Çalıştırma aşamasında son ağaç gösterilir, o an çalışan deyim düğümü vurgulanır.
  const rawView = stage === 'parse' || stage === 'run' ? stepView(compiled, stage, cursor) : {};
  const view = { ...rawView, activeNodeId: vis(rawView.activeNodeId) };
  const children = new Set((rawView.childNodeIds ?? []).map(vis).filter((id) => id !== view.activeNodeId));
  const shownSelected = vis(selectedNodeId);

  // Henüz okunmamış girdi: yaprak satırında soluk "hayalet" token'lar.
  const tokens = compiled.scan.tokens;
  const leafCount = layout.nodes.reduce((k, n) => k + (n.leaf ? 1 : 0), 0);
  const consumed = useMemo(() => countLeaves(roots, nodes), [roots, nodes]);
  const ghosts = parse
    ? tokens.slice(consumed, -1).filter((t) => !(simple && isPunctuationType(t.type)))
    : [];

  // Sığdırma sınırları: son ağaç + tüm girdi (her adımın yerleşimi bunun içinde kalır).
  const full = useMemo(() => {
    if (!simple) return layoutForest(finalRoots, nodes);
    const f = simplifyForest(finalRoots, nodes);
    return layoutForest(f.rootIds, f.nodes);
  }, [simple, finalRoots, nodes]);
  const bounds = useMemo(() => {
    const maxX = Math.max(full.maxX, (tokens.length - 2) * NODE_DX);
    return { minX: full.minX - 60, maxX: maxX + 60, minY: full.minY - 40, maxY: 40 };
  }, [full, tokens]);

  const fit = useCallback(() => {
    const svg = svgRef.current;
    const z = zoomRef.current;
    if (!svg || !z) return;
    const { width, height } = svg.getBoundingClientRect();
    if (!width || !height) return;
    const bw = bounds.maxX - bounds.minX;
    const bh = bounds.maxY - bounds.minY;
    const k = Math.min(width / bw, height / bh, 1.25);
    const tx = (width - bw * k) / 2 - bounds.minX * k;
    const ty = (height - bh * k) / 2 - bounds.minY * k;
    select(svg).call(z.transform, zoomIdentity.translate(tx, ty).scale(k));
  }, [bounds]);

  useEffect(() => {
    const svg = svgRef.current!;
    const z = zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.04, 4])
      .on('zoom', (e: D3ZoomEvent<SVGSVGElement, unknown>) => {
        tRef.current = e.transform;
        gRef.current?.setAttribute('transform', e.transform.toString());
      });
    select(svg).call(z).on('dblclick.zoom', null);
    zoomRef.current = z;
    return () => {
      select(svg).on('.zoom', null);
    };
  }, []);

  const active = view.activeNodeId !== undefined ? byId.get(view.activeNodeId) : undefined;
  const activeRef = useRef(active);
  activeRef.current = active;

  /**
   * Açılış görünümü: okunabilir ölçek (tüm ağaç sığmıyorsa 0.9), yaprak satırı altta,
   * yatayda aktif düğüm ya da kök ortada. Bütünü görmek için "Sığdır".
   */
  const focusReadable = useCallback(() => {
    const svg = svgRef.current;
    const z = zoomRef.current;
    if (!svg || !z) return;
    const { width, height } = svg.getBoundingClientRect();
    if (!width || !height) return;
    const bw = bounds.maxX - bounds.minX;
    const bh = bounds.maxY - bounds.minY;
    const fitK = Math.min(width / bw, height / bh, 1.25);
    if (fitK >= 0.9) return fit();
    const k = 0.9;
    // Yerleşim postorder: son düğüm (son) kök.
    const focus = activeRef.current ?? full.nodes.at(-1) ?? { x: 0, y: 0 };
    const tx = width / 2 - focus.x * k;
    // Yapraklar altta; odak düğümü üstte taşarsa görünür olacak kadar aşağı kaydır.
    const ty = Math.max(height - 56, 56 - focus.y * k);
    select(svg).call(z.transform, zoomIdentity.translate(tx, ty).scale(k));
  }, [bounds, fit, full]);

  useEffect(focusReadable, [focusReadable]);

  // Oynatırken aktif düğüm görünür alan dışına çıkarsa kamerayı gerektiği kadar kaydır.
  useEffect(() => {
    const svg = svgRef.current;
    const z = zoomRef.current;
    if (!svg || !z || !active) return;
    const { width, height } = svg.getBoundingClientRect();
    const t = tRef.current;
    const [sx, sy] = t.apply([active.x, active.y]);
    const m = 64;
    const dx = sx < m || sx > width - m ? width / 2 - sx : 0;
    const dy = sy < m ? m * 1.5 - sy : sy > height - m ? height - m * 1.5 - sy : 0;
    if (dx || dy) z.translateBy(select(svg), dx / t.k, dy / t.k);
  }, [active]);

  const selected = selectedNodeId !== undefined ? nodes.get(selectedNodeId) : undefined;
  const g = getTable().grammar;

  let empty: string | undefined;
  if (!parse) empty = 'Sözcüksel hata olduğu için parse tree oluşturulmadı.';
  else if (stage === 'parse' && cursor < 0) empty = '▶ ile başlatın: her shift bir yaprak ekler, her reduce bir ebeveyn kurar.';

  return (
    <section className="panel panel-tree" aria-label="Parse tree">
      <PanelHeader
        meta={parse ? `${layout.nodes.length} düğüm${roots.length > 1 ? ` · yığında ${roots.length} alt ağaç` : ''}` : undefined}
      >
        <div className="seg" role="radiogroup" aria-label="Ağaç görünümü">
          {(
            [
              ['full', 'Tam', 'Somut ağaç (CST): her kural ve noktalama'],
              ['simple', 'Sade', 'Noktalama gizli, tek çocuklu zincirler tek düğüm'],
            ] as const
          ).map(([m, label, title]) => (
            <button key={m} role="radio" aria-checked={treeMode === m} className={treeMode === m ? 'is-on' : undefined} title={title} onClick={() => setTreeMode(m)}>
              {label}
            </button>
          ))}
        </div>
        <ExportButtons svgRef={svgRef} part={simple ? 'parse-tree-sade' : 'parse-tree'} fullContent />
        <button className="btn" onClick={fit} title="Ağacı pencereye sığdır">
          <Icon name="fit" /> Sığdır
        </button>
      </PanelHeader>

      <div className="tree-stage">
        <svg
          ref={svgRef}
          className="tree-svg"
          role="img"
          aria-label="Somut parse tree"
          onClick={(e) => {
            if (e.target === e.currentTarget) selectNode(undefined);
          }}
        >
          <g ref={gRef}>
            <g className="links">
              {layout.links.map((l) => {
                const p = byId.get(l.parent)!;
                const c = byId.get(l.child)!;
                const hot = p.id === view.activeNodeId && children.has(c.id);
                return <path key={`${l.parent}-${l.child}`} d={linkPath(p, c)} className={hot ? 'link is-hot' : 'link'} />;
              })}
            </g>
            <g className="ghosts">
              {ghosts.map((t, i) => {
                const w = boxWidth({ label: t.type });
                return (
                  <g
                    key={`${t.offset}-${t.type}`}
                    className={i === 0 ? 'ghost is-lookahead' : 'ghost'}
                    transform={`translate(${(leafCount + i) * NODE_DX},0)`}
                  >
                    <rect x={-w / 2} y={-BOX_H / 2} width={w} height={BOX_H} rx={6} />
                    <text y={4}>{t.type}</text>
                  </g>
                );
              })}
            </g>
            <g className="nodes">
              {layout.nodes.map((n) => {
                const w = boxWidth(n);
                const cls = [
                  'tnode',
                  n.leaf ? 'is-leaf' : 'is-inner',
                  n.id === view.activeNodeId && 'is-new',
                  children.has(n.id) && 'is-child',
                  n.id === shownSelected && 'is-selected',
                ]
                  .filter(Boolean)
                  .join(' ');
                return (
                  <g
                    key={n.id}
                    className={cls}
                    style={{ transform: `translate(${n.x}px, ${n.y}px)` }}
                    onClick={() => selectNode(n.id === shownSelected ? undefined : n.id)}
                  >
                    <g className="tnode-body">
                      <rect x={-w / 2} y={-BOX_H / 2} width={w} height={BOX_H} rx={6} />
                      <text className="t-label" y={n.sub ? -3 : 4}>
                        {n.label}
                      </text>
                      {n.sub && (
                        <text className="t-sub" y={12}>
                          {n.sub}
                        </text>
                      )}
                    </g>
                  </g>
                );
              })}
            </g>
          </g>
        </svg>

        {empty && <p className="tree-hint">{empty}</p>}

        {selected && (
          <aside className="node-info" aria-live="polite">
            <button className="icon-btn ghost-btn" onClick={() => selectNode(undefined)} aria-label="Kapat">
              <Icon name="close" size={14} />
            </button>
            {selected.token ? (
              <>
                <p className="ni-title">
                  Yaprak · <code>{selected.token.type}</code>
                </p>
                <p>
                  Lexeme <code>{selected.token.lexeme}</code>
                </p>
              </>
            ) : (
              <>
                <p className="ni-title">
                  <code>{selected.symbol}</code> · P{selected.production}
                </p>
                <p className="ni-rule">
                  <code>{formatProduction(g.productions[selected.production!])}</code>
                </p>
              </>
            )}
            <p className="ni-span">
              Satır {selected.span.from.line}:{selected.span.from.col} – {selected.span.to.line}:{selected.span.to.col}
            </p>
          </aside>
        )}
      </div>
    </section>
  );
}
