import { describe, expect, test } from 'vitest';
import { applyAction } from '../apply.ts';
import { createGame } from '../create.ts';
import { at } from '../table.ts';
import { seeded } from '../testing/seeded.ts';
import type { GameState } from '../types.ts';
import { actionOf, fastFrom, type FastGame } from './fast.ts';

/** Everything the rules depend on, the same for both. */
const look = (game: FastGame) => ({
  plain: [...game.plain],
  trump: [...game.trump],
  deck: [...game.deck.slice(game.top, game.end)],
  table: Array.from({ length: game.pairs }, (_, i) => [game.attacks[i], game.defenses[i]]),
  open: game.open,
  ranks: game.ranks,
  taking: game.taking,
  passed: game.passed,
  out: game.out,
  winner: game.winner,
});

describe.each(['throwIn', 'transfer'] as const)('%s', (mode) => {
  test.each([2, 3, 4, 5, 6])(
    '%i players: the same game as by the real rules',
    (players) => {
      for (let seed = 1; seed <= 60; seed++) {
        const random = seeded(seed);
        let state: GameState = createGame({ players, mode, fiveInFirstBout: seed % 2 > 0 }, random);
        const game = fastFrom(state);
        const list: number[] = [];
        while (!state.result) {
          const player = game.toMove();
          const options = game.options(player, list);
          const quick = game.quickMove(player);
          expect(options, `seed ${seed}`).toContain(quick);
          // Half of the games are sensible, the others are wild.
          const code = seed % 4 < 2 ? quick : at(options, random(options.length));
          const step = applyAction(state, player, actionOf(code, game, state.trump));
          if (!step.ok) throw new Error(`seed ${seed}: ${step.reason}`);
          game.apply(player, code);
          state = step.state;
          if (state.result) break;
          expect(look(game), `seed ${seed}`).toEqual(look(fastFrom(state)));
          expect([game.attacker, game.defender, game.limit]).toEqual([
            state.attacker,
            state.defender,
            state.limit,
          ]);
        }
        expect(game.over).toBe(true);
        expect([game.fool, game.winner]).toEqual([
          state.result.fool ?? -1,
          state.result.winner ?? -1,
        ]);
      }
    },
    30_000,
  );
});
