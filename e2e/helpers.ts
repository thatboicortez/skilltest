import type { Page } from '@playwright/test';

export const hand = (page: Page) => page.locator('.place-hand .card-button');
export const card = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
export const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

export function failOnErrors(page: Page): void {
  page.on('pageerror', (error) => {
    throw error;
  });
  page.on('console', (message) => {
    if (message.type() === 'error') throw new Error(message.text());
  });
}

/** Buttons that are too small, cut, or outside the screen. */
export async function problemsOf(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const found: string[] = [];
    const { scrollWidth, scrollHeight, clientWidth, clientHeight } = document.documentElement;
    if (scrollWidth > clientWidth || scrollHeight > clientHeight) found.push('page scrolls');
    for (const element of document.querySelectorAll('.screen button:not(.card-button)')) {
      const { width, height, bottom, right } = element.getBoundingClientRect();
      if (width === 0) continue;
      const name = element.getAttribute('aria-label') ?? element.textContent;
      if (width < 43.9 || height < 43.9) found.push(`${name} is ${width}x${height}`);
      // What is in a list can be scrolled to.
      const list = element.closest('.shelf, .scroll, .setup-body');
      if (!list && (bottom > innerHeight || right > innerWidth)) found.push(`${name} is outside`);
      if (right > innerWidth && !element.closest('.shelf')) found.push(`${name} is too wide`);
      // The check mark of a chosen card back sticks out on purpose.
      if (element.scrollWidth > element.clientWidth + 1 && !element.matches('.back-tile'))
        found.push(`${name} is cut`);
    }
    return found;
  });
}
