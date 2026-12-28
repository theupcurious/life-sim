// Lets Node run the TypeScript sources directly: resolves the "@/" alias and extensionless imports.
import { existsSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { fileURLToPath } from 'node:url';

const src = new URL('../src/', import.meta.url);

registerHooks({
  resolve(specifier, context, nextResolve) {
    const isAlias = specifier.startsWith('@/');
    if (isAlias || specifier.startsWith('.')) {
      const url = isAlias ? new URL(specifier.slice(2), src) : new URL(specifier, context.parentURL);
      const withExtension = new URL(`${url.href}.ts`);
      if (existsSync(fileURLToPath(withExtension))) return nextResolve(withExtension.href, context);
    }
    return nextResolve(specifier, context);
  },
});

const storage = new Map();
globalThis.localStorage = {
  getItem: (key) => storage.get(key) ?? null,
  setItem: (key, value) => void storage.set(key, String(value)),
  removeItem: (key) => void storage.delete(key),
  clear: () => storage.clear(),
};
