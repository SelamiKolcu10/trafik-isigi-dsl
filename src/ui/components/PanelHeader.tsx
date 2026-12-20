import type { ReactNode } from 'react';

/**
 * Panelin üst satırı: başlık (aynı sayfada birden çok panel varsa) ve bilgi solda, düğmeler sağda.
 * Tek panelli görünümlerde başlık üstteki sekmede yazdığı için verilmez.
 */
export function PanelHeader({ title, meta, children }: { title?: string; meta?: ReactNode; children?: ReactNode }) {
  if (title === undefined && meta === undefined && !children) return null;
  return (
    <header className="panel-head">
      {title && <h3 className="panel-title">{title}</h3>}
      {meta !== undefined && <span className="panel-meta">{meta}</span>}
      {children && <div className="panel-actions">{children}</div>}
    </header>
  );
}
