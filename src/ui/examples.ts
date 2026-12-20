/** Örnek .tl dosyaları (Vite derleme anında gömer). */
const files = import.meta.glob('../examples/**/*.tl', { query: '?raw', import: 'default', eager: true }) as Record<
  string,
  string
>;

export type ExampleGroup = 'Örnek' | 'Geçerli' | 'Hatalı';

export interface Example {
  path: string; // 'valid/v1_basit.tl'
  group: ExampleGroup;
  name: string; // 'v1_basit.tl'
  source: string;
}

const groupOf = (rel: string): ExampleGroup =>
  rel.startsWith('valid/') ? 'Geçerli' : rel.startsWith('invalid/') ? 'Hatalı' : 'Örnek';

const ORDER: ExampleGroup[] = ['Örnek', 'Geçerli', 'Hatalı'];

export const EXAMPLES: Example[] = Object.entries(files)
  .map(([path, source]) => {
    const rel = path.replace('../examples/', '');
    return { path: rel, group: groupOf(rel), name: rel.split('/').pop()!, source };
  })
  .sort((a, b) => ORDER.indexOf(a.group) - ORDER.indexOf(b.group) || a.path.localeCompare(b.path));

export const DEFAULT_EXAMPLE: Example = EXAMPLES.find((e) => e.path === 'valid/v1_basit.tl') ?? EXAMPLES[0];
