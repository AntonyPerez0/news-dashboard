import type { Category, NewsData } from './types';

export const DEFAULT_CATEGORIES: Category[] = [
  { key: 'headlines', label: 'Headlines' },
  { key: 'world', label: 'World' },
  { key: 'technology', label: 'Technology' },
  { key: 'gaming', label: 'Gaming' },
  { key: 'esports', label: 'CS Esports' },
  { key: 'wowforever', label: 'WoW: Forever' }
];

/**
 * Whether to try the live Node API before the static snapshots. A build made
 * with VITE_DATA_SOURCE=static (the GitHub Pages deploy) has no API behind it,
 * so it skips the doomed /api requests and reads data/*.json directly.
 * Every other build, and the dev server, keeps the API-first behavior.
 */
export function usesLiveApi(): boolean {
  return import.meta.env.VITE_DATA_SOURCE !== 'static';
}

/**
 * Live Node API first (`npm start`); when that's absent, fall back to the
 * static JSON snapshots the deploy action builds.
 */
export async function loadNews(category: string): Promise<NewsData> {
  if (usesLiveApi()) {
    try {
      const res = await fetch(`api/news?category=${encodeURIComponent(category)}`);
      if (res.ok) return (await res.json()) as NewsData;
    } catch {
      /* no API available */
    }
  }
  const res = await fetch(`data/${encodeURIComponent(category)}.json`, { cache: 'no-cache' });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return (await res.json()) as NewsData;
}

/** The server's category list: the live API, else the list the static build
 *  wrote next to the snapshots, else the built-in defaults. */
export async function loadCategories(): Promise<Category[]> {
  const sources = usesLiveApi() ? ['api/categories', 'data/categories.json'] : ['data/categories.json'];
  for (const url of sources) {
    try {
      const res = await fetch(url);
      if (!res.ok) continue;
      const data: unknown = await res.json();
      if (Array.isArray(data) && data.length && data.every(isCategory)) return data;
    } catch {
      /* not there (or not JSON) — try the next source */
    }
  }
  return DEFAULT_CATEGORIES;
}

function isCategory(value: unknown): value is Category {
  const cat = value as Category | null;
  return typeof cat?.key === 'string' && typeof cat.label === 'string';
}
