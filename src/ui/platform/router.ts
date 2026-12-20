/**
 * Adres çubuğundaki sayfa (web'e özgü): `#/scan`, `#/parse/tree`. Tarayıcının geri/ileri tuşları ve yenileme sayfayı korur.
 * Mobil sürümde bu dosya bir navigasyon kütüphanesinin karşılığıyla değiştirilir; sayfa mantığı `logic/pages.ts`'te kalır.
 */
export function readRoute(): string {
  try {
    return window.location.hash;
  } catch {
    return '';
  }
}

export function writeRoute(id: string): void {
  try {
    if (window.location.hash !== `#/${id}`) window.location.hash = `/${id}`;
  } catch {
    /* adres çubuğu yoksa yoksay */
  }
}

/** Adresi geçmişe yeni kayıt eklemeden düzeltir (ör. `#/parse` → `#/parse/tree`); geri tuşu takılmaz. */
export function replaceRoute(id: string): void {
  try {
    if (window.location.hash !== `#/${id}`) window.history.replaceState(null, '', `#/${id}`);
  } catch {
    /* adres çubuğu yoksa yoksay */
  }
}

export function onRouteChange(cb: (route: string) => void): () => void {
  const handler = () => cb(readRoute());
  window.addEventListener('hashchange', handler);
  return () => window.removeEventListener('hashchange', handler);
}
