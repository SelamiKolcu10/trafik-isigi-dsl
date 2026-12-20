import { select } from 'd3-selection';
import { zoom, zoomIdentity, type D3ZoomEvent, type ZoomBehavior, type ZoomTransform } from 'd3-zoom';
import { useCallback, useEffect, useRef, type RefObject } from 'react';

export interface Bounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

/** SVG'ye d3-zoom ile kaydır/yakınlaştır bağlar; sığdırma ve bir noktayı görünür tutma yardımcıları döner. */
export function useZoom(svgRef: RefObject<SVGSVGElement | null>, gRef: RefObject<SVGGElement | null>, maxScale = 2) {
  const zoomRef = useRef<ZoomBehavior<SVGSVGElement, unknown> | null>(null);
  const tRef = useRef<ZoomTransform>(zoomIdentity);

  useEffect(() => {
    const svg = svgRef.current!;
    const z = zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.05, 4])
      .on('zoom', (e: D3ZoomEvent<SVGSVGElement, unknown>) => {
        tRef.current = e.transform;
        gRef.current?.setAttribute('transform', e.transform.toString());
      });
    select(svg).call(z).on('dblclick.zoom', null);
    zoomRef.current = z;
    return () => {
      select(svg).on('.zoom', null);
    };
  }, [svgRef, gRef]);

  const fit = useCallback(
    (b: Bounds) => {
      const svg = svgRef.current;
      const z = zoomRef.current;
      if (!svg || !z) return;
      const { width, height } = svg.getBoundingClientRect();
      if (!width || !height) return;
      const bw = b.maxX - b.minX;
      const bh = b.maxY - b.minY;
      const k = Math.min(width / bw, height / bh, maxScale);
      const tx = (width - bw * k) / 2 - b.minX * k;
      const ty = (height - bh * k) / 2 - b.minY * k;
      select(svg).call(z.transform, zoomIdentity.translate(tx, ty).scale(k));
    },
    [svgRef, maxScale],
  );

  /** Nokta görünür alanın kenarına yaklaşmışsa ortaya doğru kaydır. */
  const reveal = useCallback(
    (x: number, y: number, margin = 48) => {
      const svg = svgRef.current;
      const z = zoomRef.current;
      if (!svg || !z) return;
      const { width, height } = svg.getBoundingClientRect();
      const t = tRef.current;
      const [sx, sy] = t.apply([x, y]);
      const dx = sx < margin || sx > width - margin ? width / 2 - sx : 0;
      const dy = sy < margin || sy > height - margin ? height / 2 - sy : 0;
      if (dx || dy) z.translateBy(select(svg), dx / t.k, dy / t.k);
    },
    [svgRef],
  );

  /** (x, y) noktasını k ölçeğinde ortaya getirir. */
  const focus = useCallback(
    (x: number, y: number, k: number) => {
      const svg = svgRef.current;
      const z = zoomRef.current;
      if (!svg || !z) return;
      const { width, height } = svg.getBoundingClientRect();
      if (!width || !height) return;
      select(svg).call(z.transform, zoomIdentity.translate(width / 2 - x * k, height / 2 - y * k).scale(k));
    },
    [svgRef],
  );

  return { fit, reveal, focus };
}
