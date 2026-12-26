import { describe, expect, test } from 'vitest';
import { DECK, strengthOf, suitOf } from './cards.ts';
import { createGame, shuffle } from './create.ts';
import { seeded } from './testing/seeded.ts';
import type { GameConfig } from './types.ts';

const config = (players: number, more: Partial<GameConfig> = {}): GameConfig => ({
  players,
  mode: 'throwIn',
  fiveInFirstBout: true,
  ...more,
});

test('the deck has 36 different cards', () => {
  expect(DECK).toHaveLength(36);
  expect(new Set(DECK).size).toBe(36);
});

test('shuffle keeps every card and gives each one an equal chance for the first place', () => {
  const random = seeded(1);
  const first = new Map<string, number>();
  for (let i = 0; i < 36_000; i++) {
    const deck = shuffle(DECK, random);
    if (i < 100) expect([...deck].sort()).toEqual([...DECK].sort());
    first.set(deck[0] as string, (first.get(deck[0] as string) ?? 0) + 1);
  }
  expect(first.size).toBe(36);
  for (const count of first.values()) expect(Math.abs(count - 1000)).toBeLessThan(200);
});

describe('deal', () => {
  test.each([2, 3, 4, 5, 6])('%i players get six cards each', (players) => {
    const game = createGame(config(players), seeded(players));
    expect(game.hands.map((hand) => hand.length)).toEqual(Array(players).fill(6));
    expect(game.deck).toHaveLength(36 - players * 6);
    expect(new Set([...game.hands.flat(), ...game.deck]).size).toBe(36);
  });

  test('the trump card lies at the bottom of the deck', () => {
    const game = createGame(config(3), seeded(5));
    expect(game.trump).toBe(suitOf(game.deck.at(-1) ?? '6s'));
  });

  test('with six players the last dealt card sets the trump and stays with its player', () => {
    const game = createGame(config(6), seeded(5));
    expect(game.deck).toEqual([]);
    expect(game.trump).toBe(suitOf(game.hands[5]?.at(-1) ?? '6s'));
  });

  test.each([1, 7, 2.5])('%d players is an error', (players) => {
    expect(() => createGame(config(players), seeded(1))).toThrow(RangeError);
  });
});

describe('first move', () => {
  test('the lowest trump attacks in the first game', () => {
    for (let seed = 0; seed < 300; seed++) {
      const game = createGame(config(4), seeded(seed));
      const lowest = game.hands
        .flatMap((hand, player) => hand.map((card) => ({ card, player })))
        .filter(({ card }) => suitOf(card) === game.trump)
        .sort((a, b) => strengthOf(a.card) - strengthOf(b.card))[0];
      if (lowest) expect(game.attacker).toBe(lowest.player);
      expect(game.defender).toBe((game.attacker + 1) % 4);
    }
  });

  test('a random player attacks when nobody has a trump', () => {
    const starters = new Set<number>();
    for (let seed = 0; seed < 5000; seed++) {
      const game = createGame(config(2), seeded(seed));
      if (!game.hands.flat().some((card) => suitOf(card) === game.trump)) {
        starters.add(game.attacker);
      }
    }
    expect([...starters].sort()).toEqual([0, 1]);
  });

  test('in the next game the last fool defends first', () => {
    const game = createGame(config(4), seeded(9), { fool: 0 });
    expect([game.attacker, game.defender]).toEqual([3, 0]);
  });

  test('after a draw the lowest trump attacks again', () => {
    expect(createGame(config(4), seeded(9), { fool: null })).toEqual(
      createGame(config(4), seeded(9)),
    );
  });
});

test('the first bout is limited to five cards, unless the table turns it off', () => {
  expect(createGame(config(3), seeded(2)).limit).toBe(5);
  expect(createGame(config(3, { fiveInFirstBout: false }), seeded(2)).limit).toBe(6);
});
