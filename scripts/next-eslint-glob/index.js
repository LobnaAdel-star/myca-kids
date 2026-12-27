import { globSync as nativeGlob, statSync } from 'node:fs';
import { resolve } from 'node:path';

export function globSync(patterns, { onlyDirectories, cwd = process.cwd() } = {}) {
  if (onlyDirectories !== true) {
    throw new TypeError('Next.js root queries must request directories.');
  }

  return [...nativeGlob(patterns, { cwd })].filter((path) => statSync(resolve(cwd, path)).isDirectory());
}
