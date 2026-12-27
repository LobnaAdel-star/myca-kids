import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import test from 'node:test';

const hooks = registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith('@/')) {
      return nextResolve(new URL(`../../${specifier.slice(2)}.ts`, import.meta.url).href, context);
    }
    if (specifier.startsWith('.') && !/\.[cm]?[jt]s$/.test(specifier)) {
      return nextResolve(new URL(`${specifier}.ts`, context.parentURL).href, context);
    }
    return nextResolve(specifier, context);
  },
});
const { prefillCourseItems } = await import('./prefill.ts');
hooks.deregister();

const course = { id: 19, slug: 'networking-basics', title: 'أساسيات الشبكات', thumbnail: 'https://cdn.test/course.jpg' };
const booklet = { id: 7, slug: 'fiber-handbook', title: 'كتيّب الألياف', thumbnail: 'https://cdn.test/booklet.jpg' };

function catalogue(entries) {
  const byPath = new Map(entries.map((entry) => [`/courses/${entry.id}`, entry]));
  return async (_method, path) => {
    const entry = byPath.get(path);
    if (!entry) {
      const failure = new Error(`GET ${path} → 404`);
      failure.status = 404;
      throw failure;
    }
    return { data: entry };
  };
}

test('a booklet id from the app lands in the cart as a course line', async () => {
  const items = await prefillCourseItems(catalogue([course, booklet]), ['19', '7']);
  assert.deepEqual(items, [
    { type: 'course', id: '19', slug: 'networking-basics', title: 'أساسيات الشبكات', thumbnailUrl: 'https://cdn.test/course.jpg' },
    { type: 'course', id: '7', slug: 'fiber-handbook', title: 'كتيّب الألياف', thumbnailUrl: 'https://cdn.test/booklet.jpg' },
  ]);
});

test('the requested order is kept when the booklet comes first', async () => {
  const items = await prefillCourseItems(catalogue([course, booklet]), ['7', '19']);
  assert.deepEqual(items.map((item) => item.id), ['7', '19']);
});

test('an id that is neither a course nor a booklet is dropped', async () => {
  const items = await prefillCourseItems(catalogue([course, booklet]), ['19', '404', '7']);
  assert.deepEqual(items.map((item) => item.id), ['19', '7']);
});

test('duplicates collapse and the cart limit holds', async () => {
  const many = Array.from({ length: 25 }, (_, index) => ({ ...course, id: index + 1 }));
  const items = await prefillCourseItems(catalogue(many), ['1', '1', ...many.map((entry) => String(entry.id))]);
  assert.equal(items.length, 20);
  assert.equal(items[0].id, '1');
  assert.equal(items[19].id, '20');
});

test('no ids means no lookups', async () => {
  const http = async (_method, path) => {
    throw new Error(`unexpected GET ${path}`);
  };
  assert.deepEqual(await prefillCourseItems(http, []), []);
});
