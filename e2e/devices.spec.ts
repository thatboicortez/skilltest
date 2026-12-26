import { expect, test, type Page } from '@playwright/test';
import { button, failOnErrors, problemsOf } from './helpers.ts';

/** Sizes in CSS pixels. "Browser" means between the bars of Safari or Chrome. */
const DEVICES: Record<string, [number, number]> = {
  'iPhone SE 1, the smallest': [320, 568],
  'iPhone SE, browser': [375, 553],
  'iPhone 13 mini, browser': [375, 629],
  'iPhone 15, browser': [393, 650],
  'iPhone 17 Pro': [402, 874],
  'iPhone Pro Max': [440, 956],
  'Galaxy S, browser': [360, 640],
  'Galaxy S Ultra': [412, 915],
  'Galaxy Fold, closed': [344, 882],
  'Galaxy Fold, open': [768, 884],
  'Galaxy Fold, open on its side': [884, 768],
  'iPad mini': [744, 1133],
  'iPad mini on its side, browser': [1133, 650],
  iPad: [820, 1180],
  'iPad on its side': [1180, 820],
  'iPad, half of the screen': [507, 1100],
  'iPad Pro 13': [1032, 1376],
  'iPad Pro 13 on its side': [1376, 1032],
  'Galaxy Tab': [800, 1280],
  'Galaxy Tab on its side, browser': [1280, 690],
  'big monitor': [1920, 1080],
};

test.use({ contextOptions: { reducedMotion: 'reduce' } });
test.beforeEach(({ page }) => failOnErrors(page));

/** Texts and cards that stick out of the screen. */
const outside = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('.screen :is(h1, h2, p, strong, span), .place')]
      .filter((element) => {
        const { width, left, right, bottom } = element.getBoundingClientRect();
        const isCard = element.matches('.place');
        const onPurpose = element.closest('.shelf, .hero-cards, .fool-art, [class*="back"]');
        return (
          width > 0 &&
          (isCard || !onPurpose) &&
          (left < -1 || right > innerWidth + 1 || (isCard && bottom > innerHeight + 1))
        );
      })
      .map((element) => `${element.className} "${element.textContent}" is outside`),
  );

async function problems(page: Page, needsNoScrolling?: string): Promise<string[]> {
  const found = [...(await problemsOf(page)), ...(await outside(page))];
  if (needsNoScrolling) {
    const hidden = await page
      .locator(needsNoScrolling)
      .evaluate((element) => element.scrollHeight - element.clientHeight);
    if (hidden > 1) found.push(`${hidden}px have to be scrolled`);
  }
  return found;
}

/** Shows everything that is wrong at once, not only the first device. */
const softly = expect.configure({ soft: true, timeout: 2_000 });

async function checkDevices(page: Page, needsNoScrolling?: string): Promise<void> {
  for (const [device, [width, height]] of Object.entries(DEVICES)) {
    await page.setViewportSize({ width, height });
    // The new size is applied in the next frames.
    await page.waitForTimeout(100);
    await softly.poll(() => problems(page, needsNoScrolling), { message: device }).toEqual([]);
  }
}

const MENU: [name: string, path: (string | RegExp)[], needsNoScrolling?: string][] = [
  ['home', [], '.games'],
  ['rules', ['Правила игры']],
  ['all games', ['Все игры']],
  ['companies', ['Компании']],
  ['company', ['Компании', /^Пятничный стол/], '.company'],
  ['profile', ['Профиль']],
  ['name and face', ['Профиль', /Изменить имя/], '.face-editor .scroll'],
  ['card backs', ['Профиль', /^Рубашки карт/]],
  ['buying a back', ['Профиль', /^Рубашки карт/, /^Гипноз/], '.buy'],
  ['new table', ['Создать стол'], '.setup-body'],
  ['lobby', ['Создать стол', '6', 'Создать стол'], '.lobby'],
  ['game with bots', ['Играть с ботом'], '.setup-body'],
];

for (const [name, path, needsNoScrolling] of MENU) {
  test(`${name} fits every device`, async ({ page }) => {
    await page.goto('/');
    for (const step of path) {
      await page.getByRole('button', { name: step, exact: true }).first().click();
    }
    await checkDevices(page, needsNoScrolling);
  });
}

for (const scene of ['defend', 'six', 'transfer', 'many', 'fool8', 'foolsix', 'other', 'draw']) {
  test(`the game fits every device: ${scene}`, async ({ page }) => {
    await page.goto(`/?scene=${scene}`);
    await expect(page.locator('.screen')).toBeVisible();
    await checkDevices(page);
  });
}

test('everything grows on a tablet', async ({ page }) => {
  await page.goto('/');
  const heightAt = async (width: number, height: number) => {
    await page.setViewportSize({ width, height });
    return (await button(page, 'Создать стол').boundingBox())?.height ?? 0;
  };
  const phone = await heightAt(390, 844);
  expect(await heightAt(820, 1180)).toBeGreaterThan(phone * 1.2);
  expect(await heightAt(1032, 1376)).toBeGreaterThan(phone * 1.4);
});

test('a phone on its side asks to be turned, a tablet does not', async ({ page }) => {
  await page.goto('/');
  const request = page.getByText('Поверни телефон вертикально');
  for (const [width, height] of [
    [568, 320],
    [844, 390],
    [956, 440],
  ] as const) {
    await page.setViewportSize({ width, height });
    await expect(request, `${width}x${height}`).toBeVisible();
  }
  for (const [width, height] of [
    [390, 844],
    [1133, 650],
    // The keyboard is open.
    [393, 380],
  ] as const) {
    await page.setViewportSize({ width, height });
    await expect(request, `${width}x${height}`).toBeHidden();
  }
});

test('on its side a tablet is filled from edge to edge, the hand is one row', async ({ page }) => {
  for (const [width, height] of [
    [1180, 820],
    [1133, 650],
    [1376, 1032],
  ] as const) {
    await page.setViewportSize({ width, height });
    await page.goto('/?scene=many');
    const table = await page.locator('.table').boundingBox();
    expect(table?.width).toBeGreaterThan(width * 0.94);
    const cards = page.locator('.place-hand');
    await expect(cards).toHaveCount(22);
    await expect
      .poll(() =>
        cards.evaluateAll((all) => {
          const left = all.map((card) => Math.round(card.getBoundingClientRect().left));
          return left.every((x, i) => i === 0 || x > (left[i - 1] ?? 0));
        }),
      )
      .toBe(true);
    await page.goto('/');
    expect((await page.locator('.screen').boundingBox())?.width).toBe(width);
  }
});
