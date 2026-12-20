import type { RefObject } from 'react';
import { saveBlob, saveTextFile } from '../platform/files';
import { svgToPng, svgToString } from '../platform/svg-export';
import { useApp } from '../store';

/** SVG/PNG dışa aktarma çifti. Dosya adı: `<örnek>-<parça>.svg|png`. */
export function ExportButtons({
  svgRef,
  part,
  fullContent,
}: {
  svgRef: RefObject<SVGSVGElement | null>;
  part: string;
  fullContent?: boolean;
}) {
  const fileName = useApp((s) => s.fileName);
  const base = `${fileName.replace(/\.[^.]+$/, '')}-${part}`;
  const get = () => (svgRef.current ? svgToString(svgRef.current, { fullContent }) : undefined);

  return (
    <>
      <button
        className="btn"
        title="Vektör olarak indir (rapor için)"
        onClick={() => {
          const s = get();
          if (s) saveTextFile(`${base}.svg`, s.text);
        }}
      >
        SVG
      </button>
      <button
        className="btn"
        title="PNG olarak indir (2× çözünürlük)"
        onClick={async () => {
          const s = get();
          if (s) saveBlob(`${base}.png`, await svgToPng(s));
        }}
      >
        PNG
      </button>
    </>
  );
}
