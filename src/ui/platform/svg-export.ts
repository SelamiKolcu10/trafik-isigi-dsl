/**
 * Panel SVG'lerini rapor için dışa aktarır (web'e özgü: DOM, getComputedStyle, canvas).
 * Görünüm CSS değişkenlerine bağlı olduğu için hesaplanmış stiller her öğeye satır içi kopyalanır;
 * böylece dosya tek başına açıldığında da aynı görünür. Rapor beyaz sayfa olduğundan açık temada alınır.
 */

const STYLE_PROPS = [
  'fill', 'fill-opacity', 'stroke', 'stroke-width', 'stroke-dasharray', 'stroke-linecap', 'stroke-linejoin',
  'stroke-opacity', 'opacity', 'paint-order', 'font-family', 'font-size', 'font-weight', 'font-style',
  'letter-spacing', 'text-anchor', 'dominant-baseline', 'visibility', 'display',
];

export interface SvgExportOptions {
  /**
   * Zoom'lu panellerde (ağaç, otomat): ilk <g>'nin dönüşümünü kaldırıp içeriğin tamamını çerçevele.
   * Böylece ekrandaki görünüm değil bütün ağaç/graf dışa aktarılır.
   */
  fullContent?: boolean;
  padding?: number;
}

export interface ExportedSvg {
  text: string;
  width: number;
  height: number;
}

/** Fonksiyon çalışırken açık temayı zorlar (senkron; arada ekran boyanmaz). */
function withLightTheme<T>(fn: () => T): T {
  const root = document.documentElement;
  const prev = root.getAttribute('data-theme');
  root.setAttribute('data-theme', 'light');
  try {
    return fn();
  } finally {
    if (prev === null) root.removeAttribute('data-theme');
    else root.setAttribute('data-theme', prev);
  }
}

export function svgToString(svg: SVGSVGElement, opts: SvgExportOptions = {}): ExportedSvg {
  return withLightTheme(() => {
    const pad = opts.padding ?? 24;
    const clone = svg.cloneNode(true) as SVGSVGElement;

    const src = [svg, ...svg.querySelectorAll<SVGElement>('*')];
    const dst = [clone, ...clone.querySelectorAll<SVGElement>('*')];
    src.forEach((el, i) => {
      const cs = getComputedStyle(el);
      const out = dst[i];
      const decl = STYLE_PROPS.map((p) => `${p}:${cs.getPropertyValue(p)}`).join(';');
      const own = out.getAttribute('style');
      out.setAttribute('style', own ? `${own};${decl}` : decl);
      out.removeAttribute('class');
    });
    clone.style.removeProperty('cursor');

    let x = 0;
    let y = 0;
    let width: number;
    let height: number;
    const vb = svg.viewBox.baseVal;
    if (opts.fullContent) {
      const g = svg.querySelector('g');
      const box = g?.getBBox() ?? { x: 0, y: 0, width: 1, height: 1 };
      clone.querySelector('g')?.removeAttribute('transform');
      x = box.x - pad;
      y = box.y - pad;
      width = box.width + pad * 2;
      height = box.height + pad * 2;
    } else if (vb && vb.width && vb.height) {
      ({ x, y, width, height } = vb);
    } else {
      const r = svg.getBoundingClientRect();
      width = r.width;
      height = r.height;
    }
    clone.setAttribute('viewBox', `${x} ${y} ${width} ${height}`);
    clone.setAttribute('width', String(Math.ceil(width)));
    clone.setAttribute('height', String(Math.ceil(height)));
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    clone.removeAttribute('preserveAspectRatio');

    // Arka plan: panelin (açık tema) yüzey rengi.
    const bg = getComputedStyle(svg.closest('.panel') ?? document.body).backgroundColor;
    const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    rect.setAttribute('x', String(x));
    rect.setAttribute('y', String(y));
    rect.setAttribute('width', String(width));
    rect.setAttribute('height', String(height));
    rect.setAttribute('style', `fill:${bg}`);
    clone.insertBefore(rect, clone.firstChild);

    const text = '<?xml version="1.0" encoding="UTF-8"?>\n' + new XMLSerializer().serializeToString(clone);
    return { text, width, height };
  });
}

/** SVG metnini PNG'ye çevirir (scale = 2: rapor/projeksiyon için keskin). */
export function svgToPng(svg: ExportedSvg, scale = 2): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(new Blob([svg.text], { type: 'image/svg+xml;charset=utf-8' }));
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = Math.ceil(svg.width * scale);
      canvas.height = Math.ceil(svg.height * scale);
      const ctx = canvas.getContext('2d')!;
      ctx.scale(scale, scale);
      ctx.drawImage(img, 0, 0, svg.width, svg.height);
      URL.revokeObjectURL(url);
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('PNG oluşturulamadı'))), 'image/png');
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('SVG görüntüye çevrilemedi'));
    };
    img.src = url;
  });
}
