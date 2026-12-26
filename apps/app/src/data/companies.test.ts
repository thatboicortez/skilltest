import { expect, test } from 'vitest';
import { addGame, byPlace, EXAMPLES } from './companies.ts';
import { bot, FRIENDS } from './people.ts';

const seats = [FRIENDS.max, FRIENDS.lena, bot(1, 'Бот')];

test('a game is added to everybody at the table, one win and one fool', () => {
  const before = { max: { games: 3, wins: 1, fools: 1 }, dima: { games: 2, wins: 1, fools: 0 } };
  expect(addGame(before, seats, { winner: 1, fool: 0 })).toEqual({
    max: { games: 4, wins: 1, fools: 2 },
    lena: { games: 1, wins: 1, fools: 0 },
    bot1: { games: 1, wins: 0, fools: 0 },
    dima: { games: 2, wins: 1, fools: 0 },
  });
});

test('a draw has no fool', () => {
  const { max } = addGame({}, seats, { winner: null, fool: null });
  expect(max).toEqual({ games: 1, wins: 0, fools: 0 });
});

test('places: wins minus fools, then who was a fool less often', () => {
  const [a, b, c] = [
    { games: 9, wins: 9, fools: 9 },
    { games: 9, wins: 6, fools: 6 },
    { games: 9, wins: 2, fools: 1 },
  ];
  expect([a, b, c].sort(byPlace)).toEqual([c, b, a]);
});

test('numbers of the examples are possible', () => {
  for (const { scores, name } of EXAMPLES) {
    const all = Object.values(scores);
    const sum = (key: 'wins' | 'fools') => all.reduce((total, score) => total + score[key], 0);
    const games = Math.max(...all.map((score) => score.games));
    expect(sum('wins'), name).toBeLessThanOrEqual(games);
    expect(sum('fools'), name).toBeLessThanOrEqual(games);
  }
});
