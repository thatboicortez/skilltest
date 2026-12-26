import { describe, expect, test } from 'vitest';
import { viewFor } from '../view.ts';
import {
  attack,
  defend,
  eventsOf,
  pass,
  play,
  setup,
  take,
  toss,
  transfer,
} from '../testing/helpers.ts';
import { seeded } from '../testing/seeded.ts';
import { simulate } from '../testing/simulate.ts';
import type { GameState } from '../types.ts';
import { BOT_LEVELS, chooseAction, type BotLevel } from './choose.ts';
import { newMemory, remember, type Memory } from './memory.ts';

/** Everything that is not in the game now was beaten before, and everybody remembers it. */
const memoryOf = (state: GameState): Memory => ({
  ...newMemory(viewFor(state, 0)),
  gone: [...state.discard],
});
const move = (state: GameState, player: number, level: BotLevel, seed = 1) =>
  chooseAction(viewFor(state, player), { level, memory: memoryOf(state), random: seeded(seed) });

/** Two games with the same cards, the players change places. */
function lossesOf(level: BotLevel, against: BotLevel, games: number): number {
  let lost = 0;
  for (let seed = 1; seed <= games; seed++) {
    const policies = seed % 2 ? [level, against] : [against, level];
    const { state } = simulate({ seed: seed * 4 + 1, players: 2, mode: 'throwIn', policies });
    if (state.result?.fool === (seed % 2 ? 0 : 1)) lost++;
  }
  return lost;
}

describe('the levels differ', () => {
  test('low loses to medium', () => {
    expect(lossesOf('low', 'medium', 300)).toBeGreaterThan(190);
  }, 30_000);
  test('high beats medium, even when it thinks little', () => {
    expect(lossesOf('high', 'medium', 200)).toBeLessThan(70);
  }, 60_000);
});

test.each(BOT_LEVELS)('%s waits when it is not its turn', (level) => {
  expect(move(setup({ hands: ['6h Kc', '9s 10s'] }), 1, level)).toBeNull();
});

test.each(BOT_LEVELS)('%s makes the only move there is', (level) => {
  expect(move(setup({ hands: ['6h', '9s 10s'] }), 0, level)).toEqual(attack('6h'));
});

describe('high', () => {
  test('counts the cards of an open ending', () => {
    // The nine is the usual move, but it would be beaten and the ace would stay.
    const game = setup({ hands: ['9s Ac', '10s 6h'], trump: 'd' });
    expect(move(game, 0, 'high')).toEqual(attack('Ac'));
  });
  test('does not look at hidden cards', () => {
    // The same view and memory, other cards in the hand of the opponent and in the deck.
    const one = setup({ hands: ['6s 8c Kd', '7s 9h Ac'], deck: 'Qh Js 10d' });
    const two = { ...one, hands: [one.hands[0], ['Qh', 'Js', 'Ac']], deck: ['7s', '9h', '10d'] };
    for (let seed = 1; seed <= 5; seed++) {
      expect(move(two as GameState, 0, 'high', seed)).toEqual(move(one, 0, 'high', seed));
    }
  });
});

describe('memory', () => {
  const steps = (state: GameState, ...moves: Parameters<typeof play>[1][]) => {
    let memory = newMemory(viewFor(state, 0));
    let now = state;
    for (const [player, action] of moves) {
      const next = play(now, [player, action]);
      memory = remember(memory, eventsOf(now, player, action));
      now = next;
    }
    return memory;
  };

  test('cards that were taken are known until they are played', () => {
    const game = setup({ hands: ['6s 6h Kc', '9h 10c Jc'] });
    const taken = steps(game, [0, attack('6s')], [1, take], [0, toss('6h')], [0, pass]);
    expect(taken.known).toEqual([[], ['6s', '6h']]);
  });
  test('beaten cards are gone', () => {
    const game = setup({ hands: ['6s Kc', '9s 10c'] });
    const beaten = steps(game, [0, attack('6s')], [1, defend('6s', '9s')], [0, pass]);
    expect(beaten.gone).toEqual(['6s', '9s']);
  });
  test('who draws the open trump is known', () => {
    const game = setup({ hands: ['6s Kc Kh Ks Qs Qh', '9s 10c 10h Js Jc Jh'], deck: '7c 6d' });
    const drawn = steps(game, [0, attack('6s')], [1, defend('6s', '9s')], [0, pass]);
    expect(drawn.known).toEqual([[], ['6d']]);
    expect(drawn.deckCount).toBe(0);
  });
  test('a transfer is remembered as a played card', () => {
    const game = setup({ hands: ['6s Kc', '6h 10c', '7c 8c'], mode: 'transfer' });
    const memory = steps(
      game,
      [0, attack('6s')],
      [1, transfer('6h')],
      [2, take],
      [1, pass],
      [0, pass],
    );
    expect(memory.known).toEqual([[], [], ['6s', '6h']]);
  });
});
