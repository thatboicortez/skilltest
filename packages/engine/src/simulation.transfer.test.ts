import { describe, expect, test } from 'vitest';
import { simulate } from './testing/simulate.ts';
import type { Mode } from './types.ts';

/** Of every kind, by bots and by random moves. `npm run sim` plays many more. */
const GAMES = 100;
const TIME_LIMIT = 30_000;

const mode: Mode = 'transfer';

describe(mode, () => {
  describe.each([2, 3, 4, 5, 6])('%i players', (players) => {
    test.each(['low', 'medium', 'high', 'random'] as const)(
      '100 games, %s moves',
      (policy) => {
        for (let seed = 1; seed <= GAMES; seed++) {
          const { state } = simulate({
            seed,
            players,
            mode,
            policies: Array(players).fill(policy),
          });
          expect(state.result, `seed ${seed}`).not.toBeNull();
        }
      },
      TIME_LIMIT,
    );
  });
});
