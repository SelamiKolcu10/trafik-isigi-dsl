/**
 * Tarayıcıda kişisel tercihleri hatırlama (web'e özgü). Gizli pencere ya da engelli depolamada
 * sessizce çalışmaz; uygulama varsayılanlarla devam eder. Mobil sürümde AsyncStorage karşılığıyla değiştirilir.
 */
export function loadJSON(key: string): unknown {
  try {
    const s = localStorage.getItem(key);
    return s ? JSON.parse(s) : undefined;
  } catch {
    return undefined;
  }
}

export function saveJSON(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* depolama yoksa yoksay */
  }
}
