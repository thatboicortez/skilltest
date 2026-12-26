import { expect, test, type Page } from '@playwright/test';
import { button, failOnErrors, hand, problemsOf } from './helpers.ts';

test.beforeEach(({ page }) => failOnErrors(page));

/** Presses a button that does not work yet, reads the window, and closes it. */
async function expectNotice(page: Page, name: string | RegExp, text: string): Promise<void> {
  await page.getByRole('button', { name, exact: true }).first().click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('Пока недоступно');
  await expect(dialog).toContainText(text);
  await button(page, 'Понятно').click();
  await expect(dialog).toBeHidden();
}

test('every screen of the menu opens, nothing is cut', async ({ page }) => {
  const check = async (heading: string) => {
    await expect(page.getByRole('heading', { name: heading, exact: true })).toBeVisible();
    expect(await problemsOf(page), heading).toEqual([]);
  };
  await page.goto('/');
  await check('Дурак');
  await button(page, 'Все игры').click();
  await check('Все игры');
  await button(page, 'Назад').click();
  await button(page, 'Создать стол').click();
  await check('Новый стол: Дурак');
  await button(page, 'Назад').click();
  await button(page, 'Компании').click();
  await check('Компании');
  await page.getByRole('button', { name: /^Пятничный стол/ }).click();
  await check('Пятничный стол');
  await button(page, 'Назад').click();
  await button(page, 'Профиль').click();
  await check('Профиль');
  await page.getByRole('button', { name: /Изменить имя/ }).click();
  await check('Введи имя профиля');
  await button(page, 'Назад').click();
  await page.getByRole('button', { name: /^Рубашки карт/ }).click();
  await check('Рубашки карт');
  await page.getByRole('button', { name: /^Гипноз/ }).click();
  await check('Гипноз');
});

test('the home screen needs no scrolling, also between the bars of a phone browser', async ({
  page,
}) => {
  await page.goto('/');
  for (const [width, height] of [
    [393, 650],
    [375, 553],
    [360, 640],
    [390, 844],
  ] as const) {
    await page.setViewportSize({ width, height });
    const hidden = await page
      .locator('.games')
      .evaluate((element) => element.scrollHeight - element.clientHeight);
    expect(hidden, `${width}x${height}`).toBeLessThanOrEqual(0);
    await expect(button(page, 'Войти')).toBeInViewport({ ratio: 1 });
    expect(await problemsOf(page)).toEqual([]);
  }
});

test('the banner opens the rules', async ({ page }) => {
  await page.goto('/');
  await button(page, 'Правила игры').click();
  await expect(page.getByRole('heading', { name: 'Как играть' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Переводной дурак' })).toBeAttached();
  expect(await problemsOf(page)).toEqual([]);
  await button(page, 'Назад').click();
  await expect(button(page, 'Создать стол')).toBeVisible();
});

test('what does not work yet says so', async ({ page }) => {
  await page.goto('/');
  await expectNotice(page, 'Играть онлайн', 'случайными соперниками');
  await expectNotice(page, /^Сто одно/, 'Сто одно');
  await button(page, 'Войти').click();
  await expectNotice(page, 'Отправить ссылку', 'по ссылке');
  await expectNotice(page, 'Скопировать ссылку', 'по ссылке');
  await button(page, 'Назад').click();
  await button(page, 'Профиль').click();
  await expectNotice(page, 'Звук', 'Звук');
  await expectNotice(page, 'Выйти', 'аккаунт');
  await page.getByRole('button', { name: /^Рубашки карт/ }).click();
  await page.getByRole('button', { name: /^Чёрная/ }).click();
  await expectNotice(page, 'Купить за $0.99', 'Покупки');
});

test('name, face and card back are kept after a reload', async ({ page }) => {
  await page.goto('/');
  await button(page, 'Профиль').click();
  await page.getByRole('button', { name: /Изменить имя/ }).click();
  await page.getByLabel('Имя профиля').fill('Саша');
  await button(page, 'Усы').click();
  await button(page, 'Розовый').click();
  await button(page, 'Сохранить').click();
  await page.getByRole('button', { name: /^Рубашки карт/ }).click();
  await button(page, 'Воротник').click();
  await page.reload();
  await button(page, 'Профиль').click();
  await expect(page.getByRole('button', { name: /^Саша/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Рубашки карт/ })).toContainText('Воротник');
});

test('the level of the bots is chosen before the game and stays', async ({ page }) => {
  await page.goto('/?seed=2');
  await button(page, 'Играть с ботом').click();
  await expect(button(page, 'Средний')).toHaveAttribute('aria-pressed', 'true');
  await button(page, 'Высокий').click();
  for (const [width, height] of [
    [393, 650],
    [360, 640],
    [390, 844],
  ] as const) {
    await page.setViewportSize({ width, height });
    const hidden = await page
      .locator('.setup-body')
      .evaluate((element) => element.scrollHeight - element.clientHeight);
    expect(hidden, `${width}x${height}`).toBeLessThanOrEqual(0);
    expect(await problemsOf(page)).toEqual([]);
  }
  await page.reload();
  await button(page, 'Играть с ботом').click();
  await expect(button(page, 'Высокий')).toHaveAttribute('aria-pressed', 'true');
  await button(page, 'Начать партию').click();
  await expect(hand(page)).toHaveCount(6);
});

test('a table with friends: lobby, game, and back', async ({ page }) => {
  await page.goto('/?seed=2');
  await button(page, 'Войти').click();
  await expect(page.getByText('за друзей пока играют боты')).toBeVisible();
  expect(await problemsOf(page)).toEqual([]);
  await button(page, 'Начать партию').click();
  await expect(hand(page)).toHaveCount(6);
  await expect(page.getByRole('heading', { name: 'Пятничный стол' })).toBeVisible();
  for (const name of ['Макс', 'Лена', 'Бот']) {
    await expect(page.locator('.seats, .screen').getByText(name, { exact: true })).toBeVisible();
  }
});

test('my own table: empty seats wait for friends or are taken by bots', async ({ page }) => {
  await page.goto('/');
  await button(page, 'Создать стол').click();
  await page.getByLabel('Название стола').fill('Тест');
  await button(page, '6').click();
  await page.getByRole('switch', { name: /^Заполнить места/ }).click();
  await button(page, 'Создать стол').click();
  await expect(page.getByRole('heading', { name: 'Тест' })).toBeVisible();
  await expect(page.getByText('ждёт игрока')).toHaveCount(5);
  expect(await problemsOf(page)).toEqual([]);
  await expectNotice(page, 'Начать партию', 'Заполнить места ботами');
  await button(page, 'Назад').click();
  await page.getByRole('switch', { name: /^Заполнить места/ }).click();
  await button(page, 'Создать стол').click();
  await button(page, 'Начать партию').click();
  await expect(hand(page)).toHaveCount(6);
});
