import { existsSync } from 'node:fs';
import { registerHooks } from 'node:module';

const SRC = new URL('../src/', import.meta.url);
const HAS_EXTENSION = /\.(?:ts|mjs|js|json)$/;

function tsTarget(base) {
  const candidates = [`${base.href}.ts`, `${base.href}/index.ts`];
  return candidates.find((href) => existsSync(new URL(href))) ?? base.href;
}

export function registerTsResolver() {
  return registerHooks({
    resolve(specifier, context, nextResolve) {
      if (specifier.startsWith('@/')) return nextResolve(tsTarget(new URL(specifier.slice(2), SRC)), context);
      if (specifier.startsWith('.') && !HAS_EXTENSION.test(specifier)) {
        return nextResolve(tsTarget(new URL(specifier, context.parentURL)), context);
      }
      return nextResolve(specifier, context);
    },
  });
}
