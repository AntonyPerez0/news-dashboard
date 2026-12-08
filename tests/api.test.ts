import { afterEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_CATEGORIES, loadCategories, loadNews } from '../src/api';

const snapshot = { category: 'headlines', fetchedAt: 1, items: [] };
const categories = [{ key: 'headlines', label: 'Headlines' }];

/** A fetch stand-in that 404s /api (as on GitHub Pages) and serves data/. */
function pagesFetch() {
  const fetchMock = vi.fn(async (url: string) => {
    if (url.startsWith('api/')) return { ok: false, status: 404, json: async () => ({}) };
    const body = url === 'data/categories.json' ? categories : snapshot;
    return { ok: true, status: 200, json: async () => body };
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

const urls = (fetchMock: ReturnType<typeof pagesFetch>) => fetchMock.mock.calls.map(([url]) => url);

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe('data source', () => {
  it('tries the live API first by default (dev server, npm start)', async () => {
    const fetchMock = pagesFetch();
    await expect(loadNews('headlines')).resolves.toEqual(snapshot);
    await expect(loadCategories()).resolves.toEqual(categories);
    expect(urls(fetchMock)).toEqual([
      'api/news?category=headlines',
      'data/headlines.json',
      'api/categories',
      'data/categories.json'
    ]);
  });

  it('never calls the API in a static build', async () => {
    vi.stubEnv('VITE_DATA_SOURCE', 'static');
    const fetchMock = pagesFetch();
    await expect(loadNews('headlines')).resolves.toEqual(snapshot);
    await expect(loadCategories()).resolves.toEqual(categories);
    expect(urls(fetchMock)).toEqual(['data/headlines.json', 'data/categories.json']);
  });

  it('falls back to the built-in categories when the static list is missing', async () => {
    vi.stubEnv('VITE_DATA_SOURCE', 'static');
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false, status: 404, json: async () => ({}) })));
    await expect(loadCategories()).resolves.toEqual(DEFAULT_CATEGORIES);
  });
});
