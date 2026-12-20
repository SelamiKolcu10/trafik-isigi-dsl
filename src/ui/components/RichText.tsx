/** Metindeki `ters tırnak` arası parçaları kod olarak gösterir (anlatım metinleri için). */
export function RichText({ text }: { text: string }) {
  const parts = text.split('`');
  return <>{parts.map((p, i) => (i % 2 ? <code key={i}>{p}</code> : p))}</>;
}
