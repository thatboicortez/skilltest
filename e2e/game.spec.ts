import { expect, test, type Page } from '@playwright/test';

const hand = (page: Page) => page.locator('.place-hand .card-button');
const card = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

test.beforeEach(({ page }) => {
  page.on('pageerror', (error) => {
    throw error;
  });
  page.on('console', (message) => {
    if (message.type() === 'error') throw new Error(message.text());
  });
});

/**
 * Taps what a person would tap until the game is over. It runs inside the page to be fast,
 * and it taps points of the screen, so a covered card or button is noticed.
 */
async function playToTheEnd(page: Page): Promise<number> {
  const { taps, problem } = await page.evaluate(async () => {
    let count = 0;
    let lastChange = performance.now();
    const pause = (ms: number) => new Promise((done) => setTimeout(done, ms));
    const find = (selector: string) => document.querySelector<HTMLElement>(selector);
    const tap = (element: HTMLElement, dx: number, dy: number): boolean => {
      const { left, top } = element.getBoundingClientRect();
      const hit = document.elementFromPoint(left + dx, top + dy)?.closest('button');
      if (hit !== element) return false;
      hit.click();
      count += 1;
      return true;
    };
    for (;;) {
      if (find('.end')) return { taps: count, problem: null };
      if (performance.now() - lastChange > 8_000) {
        return { taps: count, problem: `stuck: ${find('.controls')?.innerText ?? 'no buttons'}` };
      }
      const main = find('.controls button.flame, .controls button.bone');
      const other = find('.controls button');
      const cards = [...document.querySelectorAll<HTMLElement>('.place-hand .card-button')];
      const choosing = find('.controls .off')?.innerText === 'Выбери карту';
      let tapped = false;
      if (main) tapped = tap(main, 40, 27);
      else if (choosing) {
        for (const card of cards) {
          tapped = tap(card, 16, 20) || tapped;
          await pause(20);
          if (find('.controls button.flame, .controls button.bone')) break;
        }
      } else if (other) tapped = tap(other, 40, 27);
      if (tapped) lastChange = performance.now();
      await pause(20);
    }
  });
  expect(problem).toBeNull();
  return taps;
}

for (const { mode, players, seed } of [
  { mode: 'Подкидной', players: 2, seed: 3 },
  { mode: 'Переводной', players: 4, seed: 5 },
  { mode: 'Подкидной', players: 6, seed: 8 },
]) {
  test(`a whole game: ${mode}, ${players}`, async ({ page }) => {
    // Two games. A game that hangs is noticed after 8 seconds, see playToTheEnd.
    test.setTimeout(90_000);
    await page.goto(`/?seed=${seed}&speed=40`);
    await button(page, 'Играть с ботом').click();
    await page.getByRole('button', { name: mode }).click();
    await button(page, String(players)).click();
    await button(page, 'Начать партию').click();
    await expect(hand(page)).toHaveCount(6);
    expect(await playToTheEnd(page)).toBeGreaterThan(5);
    await expect(page.locator('.statistics tbody tr')).toHaveCount(players);

    await button(page, 'Реванш').click();
    await expect(hand(page)).toHaveCount(6);
    await playToTheEnd(page);
    await expect(page.locator('.statistics tbody tr').first().locator('td').first()).toHaveText(
      '2',
    );
    await button(page, 'На главную').click();
    await expect(button(page, 'Играть с ботом')).toBeVisible();
  });
}

test('a card is lifted, the button says what will happen', async ({ page }) => {
  await page.goto('/?scene=defend');
  await expect(page.getByText('Выбери карту')).toBeVisible();
  await card(page, 'Дама червей').click({ position: { x: 14, y: 22 } });
  await expect(card(page, 'Дама червей')).toHaveAttribute('aria-pressed', 'true');
  await expect(button(page, 'Отбить дамой')).toBeVisible();
  await card(page, 'Дама червей').click({ position: { x: 14, y: 22 } });
  await expect(page.getByText('Выбери карту')).toBeVisible();
});

test('a wrong card explains itself', async ({ page }) => {
  await page.goto('/?scene=defend');
  await card(page, 'Девятка пик').click({ position: { x: 14, y: 22 } });
  await expect(page.getByRole('status')).toHaveText(
    'Девятка пик не бьёт десятку червей: другая масть',
  );
});

test('«Бито» is there with nothing to throw in, and the table says what happened', async ({
  page,
}) => {
  await page.goto('/?scene=beaten');
  await expect(button(page, 'Бито')).toBeVisible();
  await expect(page.getByRole('status')).toHaveText('Всё отбито');
  await page.goto('/?scene=taking');
  await expect(button(page, 'Бито')).toBeVisible();
  await expect(page.getByRole('status')).toHaveText('Бот 1 берёт карты');
});

test('a trump of the same rank gives both choices', async ({ page }) => {
  await page.goto('/?scene=transfer');
  await card(page, 'Семёрка бубен').click({ position: { x: 14, y: 22 } });
  await expect(button(page, 'Отбить')).toBeVisible();
  await expect(button(page, 'Перевести')).toBeVisible();
  await expect(button(page, 'Взять')).toBeVisible();
});

test('a card can be dragged to the table', async ({ page }) => {
  await page.goto('/?seed=3');
  await button(page, 'Играть с ботом').click();
  await button(page, 'Начать партию').click();
  await expect(hand(page)).toHaveCount(6);
  // Seed 3: wait for a turn when some card can be played.
  await expect(page.getByText('Выбери карту')).toBeVisible({ timeout: 20_000 });
  await page.waitForTimeout(600);
  const before = await page.locator('.place-attack, .place-defense').count();
  const table = await page.locator('.table').boundingBox();
  const count = await hand(page).count();
  let played = false;
  for (let i = 0; i < count && !played; i++) {
    const box = await hand(page).nth(i).boundingBox();
    if (!box || !table) throw new Error('no card or table');
    await page.mouse.move(box.x + 14, box.y + 40);
    await page.mouse.down();
    await page.mouse.move(box.x + 40, box.y - 60, { steps: 4 });
    await page.mouse.move(table.x + table.width / 2, table.y + table.height / 2, { steps: 6 });
    await page.mouse.up();
    await page.waitForTimeout(300);
    played = (await page.locator('.place-attack, .place-defense').count()) > before;
  }
  expect(played).toBe(true);
});

test('leaving asks first', async ({ page }) => {
  await page.goto('/?seed=4');
  await button(page, 'Играть с ботом').click();
  await button(page, 'Начать партию').click();
  await button(page, 'Выйти из партии').click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await button(page, 'Продолжить игру').click();
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(hand(page)).toHaveCount(6);
  await button(page, 'Выйти из партии').click();
  await button(page, 'Выйти').click();
  await expect(button(page, 'Играть с ботом')).toBeVisible();
});

test('the choice is kept after a reload', async ({ page }) => {
  await page.goto('/');
  await button(page, 'Играть с ботом').click();
  await page.getByRole('button', { name: 'Переводной' }).click();
  await button(page, '5').click();
  await page.reload();
  await button(page, 'Играть с ботом').click();
  await expect(page.getByRole('button', { name: 'Переводной' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(button(page, '5')).toHaveAttribute('aria-pressed', 'true');
});

test('without motion cards are in place at once', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/?scene=fool1');
  const running = () =>
    page.evaluate(
      () => document.getAnimations().filter(({ playState }) => playState === 'running').length,
    );
  await expect(button(page, 'Реванш')).toBeVisible();
  expect(await running()).toBe(0);
});

test('nothing is cut and every button is big enough', async ({ page }) => {
  for (const scene of ['', 'six', 'many', 'transfer', 'fool8', 'foolsix', 'other', 'draw']) {
    await page.goto(scene ? `/?scene=${scene}` : '/');
    await page.locator('.screen button').first().waitFor();
    await page.waitForTimeout(400);
    const problems = await page.evaluate(() => {
      const found: string[] = [];
      const { scrollWidth, scrollHeight, clientWidth, clientHeight } = document.documentElement;
      if (scrollWidth > clientWidth || scrollHeight > clientHeight) found.push('page scrolls');
      for (const element of document.querySelectorAll('button:not(.card-button)')) {
        const { width, height, bottom, right } = element.getBoundingClientRect();
        if (width === 0) continue;
        const name = element.getAttribute('aria-label') ?? element.textContent;
        if (width < 44 || height < 43.9) found.push(`${name} is ${width}x${height}`);
        if (bottom > innerHeight || right > innerWidth) found.push(`${name} is outside`);
        if (element.scrollWidth > element.clientWidth + 1) found.push(`${name} is cut`);
      }
      return found;
    });
    expect(problems, scene).toEqual([]);
  }
});
