// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/** The raw index.html, as a crawler or a visitor without JavaScript gets it. */
const page = new DOMParser().parseFromString(
  readFileSync('index.html', 'utf8'),
  'text/html'
);

describe('index.html about footer', () => {
  const about = page.getElementById('about')!;

  it('is visible: not visually hidden and outside the settings panel', () => {
    expect(about).not.toBeNull();
    expect(about.className).not.toContain('visually-hidden');
    expect(about.hasAttribute('hidden')).toBe(false);
    expect(about.getAttribute('aria-hidden')).toBeNull();
  });

  it('carries the heading, the product description and a link to the source', () => {
    expect(about.querySelector('h1')?.textContent).toBe('News Dashboard');
    const text = about.querySelector('p')?.textContent?.replace(/\s+/g, ' ');
    expect(text).toContain('Ambient live news for your second monitor.');
    expect(text).toContain('Free, open source, no API keys.');
    expect(text).toContain('Six categories');
    const link = about.querySelector('a')!;
    expect(link.getAttribute('href')).toBe('https://github.com/AntonyPerez0/news-dashboard');
    expect(link.textContent).toBe('Source on GitHub');
  });
});
