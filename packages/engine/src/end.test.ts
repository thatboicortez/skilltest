import { describe, expect, test } from 'vitest';
import {
  attack,
  defend,
  endBout,
  pass,
  play,
  refusal,
  setup,
  take,
  toss,
} from './testing/helpers.ts';

test('the last player with cards is the fool, the first one out wins', () => {
  const state = endBout(play(setup({ hands: ['6s', '7h 9h'] }), [0, attack('6s')], [1, take]));
  expect(state.result).toEqual({ fool: 1, winner: 0 });
  expect(refusal(state, 1, attack('7h'))).toBe('GAME_OVER');
});

test('an empty hand is not out while the deck has cards', () => {
  const state = endBout(
    play(setup({ hands: ['6s', '7h 9h'], deck: 'Ac 6d' }), [0, attack('6s')], [1, take]),
  );
  expect(state.out).toEqual([]);
  expect(state.hands[0]).toEqual(['Ac', '6d']);
});

test('a draw of two players has neither a fool nor a winner', () => {
  const state = endBout(
    play(setup({ hands: ['6s', '7s'] }), [0, attack('6s')], [1, defend('6s', '7s')]),
  );
  expect(state.result).toEqual({ fool: null, winner: null });
});

test('in a draw of three or more the first one out still wins', () => {
  const game = setup({ hands: ['6s Kc', '7s 8c', '9c'], attacker: 2, defender: 0 });
  const first = endBout(play(game, [2, attack('9c')], [0, defend('9c', 'Kc')]));
  expect(first.out).toEqual([2]);
  const end = endBout(play(first, [0, attack('6s')], [1, take]));
  expect(end.result).toEqual({ fool: 1, winner: 2 });

  const draw = endBout(
    play(
      setup({ hands: ['6s', '7s', '9c Kc'], attacker: 0 }),
      [0, attack('6s')],
      [1, defend('6s', '7s')],
    ),
  );
  expect(draw.result).toEqual({ fool: 2, winner: 0 });

  const all = endBout(
    play(
      setup({ hands: ['6s', '7s 9s', '7h'], trump: 's' }),
      [0, attack('6s')],
      [1, defend('6s', '7s')],
      [2, toss('7h')],
      [1, defend('7h', '9s')],
    ),
  );
  expect(all.result).toEqual({ fool: null, winner: 0 });
});

test('players who leave in one bout are ordered by their last card', () => {
  const game = setup({ hands: ['6s 7c', '7s 9d', '6h', 'Ac Kc'], limit: 2 });
  const state = endBout(
    play(
      game,
      [0, attack('6s')],
      [2, toss('6h')],
      [1, defend('6s', '7s')],
      [1, defend('6h', '9d')],
    ),
  );
  expect(state.out).toEqual([2, 1]);
});

describe('turn passes over players who are out', () => {
  test('the defender leaves after a successful defense', () => {
    const game = setup({ hands: ['6s Kc', '7s', '9c Ac'] });
    const next = endBout(play(game, [0, attack('6s')], [1, defend('6s', '7s')]));
    expect(next.out).toEqual([1]);
    expect([next.attacker, next.defender]).toEqual([2, 0]);
  });

  test('the player after the taking defender leaves', () => {
    const game = setup({ hands: ['6s Kc', '9h 10h', '6h', 'Ac Qc'], limit: 2 });
    const next = endBout(play(game, [0, attack('6s')], [2, toss('6h')], [1, take]));
    expect(next.out).toEqual([2]);
    expect([next.attacker, next.defender]).toEqual([3, 0]);
  });

  test('a player who is out cannot act', () => {
    const game = setup({ hands: ['6s Kc', '7s', '9c Ac'] });
    const next = endBout(play(game, [0, attack('6s')], [1, defend('6s', '7s')]));
    expect(refusal(next, 1, pass)).toBe('NOT_IN_GAME');
    expect(refusal(next, 9, pass)).toBe('NOT_IN_GAME');
  });
});
