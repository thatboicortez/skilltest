import { expect, test, type Locator, type Page } from '@playwright/test';
import { button, card, failOnErrors, hand, problemsOf } from './helpers.ts';

test.beforeEach(({ page }) => failOnErrors(page));

/** Drags the card by its visible corner. Returns false if it does not fit the place. */
async function dragTo(page: Page, from: Locator, place: Locator): Promise<boolean> {
  const [start, end] = [await from.boundingBox(), await place.boundingBox()];
  if (!start || !end) return false;
  await page.mouse.move(start.x + 16, start.y + 24);
  await page.mouse.down();
  await page.mouse.move(start.x + 30, start.y - 30, { steps: 2 });
  await page.mouse.move(end.x + end.width / 2, end.y + end.height / 2, { steps: 3 });
  // The place lights up when the card fits.
  const fits = (await page.locator('.slot-aimed').count()) > 0;
  if (!fits) await page.mouse.move(start.x + 30, start.y + 40, { steps: 2 });
  await page.mouse.up();
  return fits;
}

/** Taps the cards: a card that fits asks to be dragged, the others explain why they do not. */
const findCard = (page: Page): Promise<number> =>
  page.evaluate(async () => {
    const cards = [...document.querySelectorAll('.place-hand .card-button')];
    for (const [i, element] of cards.entries()) {
      element.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
      await new Promise((done) => setTimeout(done, 10));
      if (document.querySelector('.refusal')?.textContent?.startsWith('Перетащи')) return i;
    }
    return -1;
  });

/** Plays with the mouse as a person does, until the game is over. Returns how many cards it played. */
async function playToTheEnd(page: Page): Promise<number> {
  let played = 0;
  const slots = page.locator('.slot');
  let quietSince = Date.now();
  for (;;) {
    if ((await page.locator('.end').count()) > 0) return played;
    expect(Date.now() - quietSince, 'the game is stuck').toBeLessThan(10_000);
    let acted = false;
    const count = await slots.count();
    const index = count > 0 ? await findCard(page) : -1;
    for (let i = 0; i < count && index >= 0 && !acted; i++) {
      // A bot can end the bout meanwhile.
      if ((await slots.count()) <= i || (await hand(page).count()) <= index) break;
      acted = await dragTo(page, hand(page).nth(index), slots.nth(i));
    }
    if (acted) played += 1;
    else {
      acted = await page
        .locator('.edge-button')
        .click({ timeout: 200 })
        .then(
          () => true,
          () => false,
        );
    }
    if (acted) quietSince = Date.now();
    await page.waitForTimeout(40);
  }
}

for (const { mode, players, seed, level } of [
  { mode: 'Подкидной', players: 2, seed: 3, level: 'Высокий' },
  { mode: 'Переводной', players: 4, seed: 5, level: 'Средний' },
  { mode: 'Подкидной', players: 6, seed: 8, level: 'Низкий' },
]) {
  test(`a whole game: ${mode}, ${players}, ${level}`, async ({ page }) => {
    // Up to two games. A game that hangs is noticed after 10 seconds, see playToTheEnd.
    test.setTimeout(90_000);
    await page.goto(`/?seed=${seed}&speed=12`);
    await button(page, 'Играть с ботом').click();
    await page.getByRole('button', { name: mode }).click();
    await button(page, String(players)).click();
    await button(page, level).click();
    await button(page, 'Начать партию').click();
    await expect(hand(page)).toHaveCount(6);
    expect(await playToTheEnd(page)).toBeGreaterThan(1);
    await expect(page.locator('.statistics tbody tr')).toHaveCount(players);

    // One rematch is enough to see that the statistics go on.
    if (players > 2) return;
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

test('cards are only dragged: a tap plays nothing, it says what to do', async ({ page }) => {
  await page.goto('/?scene=defend');
  await expect(page.locator('.edge-button')).toHaveText(['Взять']);
  await card(page, 'Дама червей').click({ position: { x: 14, y: 22 } });
  await expect(page.getByRole('status')).toHaveText('Перетащи карту на стол');
  await expect(card(page, 'Дама червей')).toBeVisible();
});

test('a card that was dragged and put back still answers a tap without a pointer', async ({
  page,
}) => {
  await page.goto('/?scene=defend');
  const queen = card(page, 'Дама червей');
  await expect(queen).toBeVisible();
  const box = await queen.boundingBox();
  if (!box) throw new Error('no card');
  await page.mouse.move(box.x + 16, box.y + 24);
  await page.mouse.down();
  await page.mouse.move(box.x + 40, box.y - 20, { steps: 4 });
  await page.mouse.move(box.x + 30, box.y + 40, { steps: 4 });
  await page.mouse.up();
  await page.waitForTimeout(300);
  await expect(page.getByRole('status')).toHaveCount(0);
  // Screen readers click like this.
  await queen.dispatchEvent('click', { detail: 1 });
  await expect(page.getByRole('status')).toHaveText('Перетащи карту на стол');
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

test('the place decides: beat or transfer', async ({ page }) => {
  await page.goto('/?scene=transfer');
  await expect(page.locator('.slot')).toHaveCount(2);
  await expect(page.locator('.slot').last()).toHaveText('Перевести');
  const seven = card(page, 'Семёрка бубен');
  // The cards are still arriving in the hand.
  await page.waitForTimeout(900);
  expect(await dragTo(page, seven, page.locator('.slot').first())).toBe(true);
  // Nobody answers in a scene, the card flies back.
  await page.waitForTimeout(700);
  expect(await dragTo(page, seven, page.locator('.slot').last())).toBe(true);
  // A nine can neither beat a seven of hearts nor transfer it.
  expect(await dragTo(page, card(page, 'Девятка пик'), page.locator('.slot').last())).toBe(false);
});

test('every attack has its place', async ({ page }) => {
  await page.goto('/?scene=twoattacks');
  await page.waitForTimeout(900);
  const [hearts, clubs] = [page.locator('.slot').first(), page.locator('.slot').last()];
  expect(await dragTo(page, card(page, 'Восьмёрка червей'), hearts)).toBe(true);
  expect(await dragTo(page, card(page, 'Восьмёрка червей'), clubs)).toBe(false);
  expect(await dragTo(page, card(page, 'Туз бубен'), clubs)).toBe(true);
});

test('a card can be played from a keyboard', async ({ page }) => {
  await page.goto('/?seed=3');
  await button(page, 'Играть с ботом').click();
  await button(page, 'Начать партию').click();
  await expect(page.locator('.slot').first()).toBeVisible({ timeout: 20_000 });
  await expect(async () => {
    const count = await hand(page).count();
    for (let i = 0; i < count; i++) {
      await hand(page).nth(i).press('Enter', { timeout: 500 });
      if ((await page.locator('.slot').count()) === 0) return;
    }
    throw new Error('no card was played');
  }).toPass({ timeout: 15_000 });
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

for (const way of ['the app is hidden', 'the window about leaving is open']) {
  test(`time goes on while ${way}`, async ({ page }) => {
    await page.clock.install();
    await page.goto('/?seed=3');
    await button(page, 'Играть с ботом').click();
    await button(page, 'Начать партию').click();
    await expect(page.locator('.slot').first()).toBeVisible({ timeout: 20_000 });
    await expect(hand(page)).toHaveCount(6);
    if (way === 'the app is hidden') {
      // Two minutes pass at once, as on a phone that was asleep.
      await page.clock.fastForward(120_000);
      await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    } else {
      await button(page, 'Выйти из партии').click();
      await page.clock.fastForward(32_000);
      await button(page, 'Продолжить игру').click();
    }
    // The game attacked with a card or took the cards for the player.
    await expect(hand(page)).not.toHaveCount(6);
  });
}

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
  for (const scene of ['six', 'many', 'transfer', 'fool8', 'foolsix', 'other', 'draw']) {
    await page.goto(`/?scene=${scene}`);
    await page.locator('.screen button').first().waitFor();
    await page.waitForTimeout(400);
    expect(await problemsOf(page), scene).toEqual([]);
  }
});
