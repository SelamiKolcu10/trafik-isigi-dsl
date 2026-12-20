import { readFileSync } from 'node:fs';

export const example = (path: string) =>
  readFileSync(new URL(`../src/examples/${path}`, import.meta.url), 'utf8');

/** Minimal program iskeleti: bildirimler + deyimler. */
export const program = (decls: string, stmts: string) => `INTERSECTION t {\n${decls}\n${stmts}\n}`;
