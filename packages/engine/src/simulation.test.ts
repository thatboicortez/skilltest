import { expect, test } from 'vitest';
import { simulate } from './testing/simulate.ts';

test('the same seed gives the same game', () => {
  const options = {
    seed: 7,
    players: 4,
    mode: 'transfer',
    policies: Array(4).fill('bot'),
  } as const;
  expect(simulate({ ...options })).toEqual(simulate({ ...options }));
});

test('the bot plays much better than random moves', () => {
  let lost = 0;
  for (let seed = 1; seed <= 400; seed++) {
    const { state } = simulate({
      seed,
      players: 2,
      mode: 'throwIn',
      policies: seed % 2 ? ['bot', 'random'] : ['random', 'bot'],
    });
    if (state.result?.fool === (seed % 2 ? 0 : 1)) lost++;
  }
  expect(lost).toBeLessThan(80);
}, 30_000);
