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
  transfer,
} from './testing/helpers.ts';

const hands = ['7s 7c Kc Qc 8c', '7h 9s 10s Js 8s', '7d 9h 10h Jh 8h', '6c Ac As Ah 9c'];
const game = setup({ hands, mode: 'transfer', trump: 's' });

test('the next player becomes the defender, the one who transferred leads', () => {
  const state = play(game, [0, attack('7c')], [1, transfer('7h')]);
  expect([state.attacker, state.defender]).toEqual([1, 2]);
  expect(state.table.map((pair) => [pair.attack, pair.by])).toEqual([
    ['7c', 0],
    ['7h', 1],
  ]);
});

test('a chain goes around the table', () => {
  const state = play(game, [0, attack('7c')], [1, transfer('7h')], [2, transfer('7d')]);
  expect([state.attacker, state.defender]).toEqual([2, 3]);
  expect(state.table).toHaveLength(3);
});

test('with two players it returns the attack', () => {
  const two = setup({ hands: ['7c Kc Qc', '7h 9s 10s'], mode: 'transfer' });
  const state = play(two, [0, attack('7c')], [1, transfer('7h')]);
  expect([state.attacker, state.defender]).toEqual([1, 0]);
  expect(refusal(state, 0, take)).toBeNull();
  expect(refusal(state, 1, take)).toBe('NOT_YOUR_TURN');
});

describe('refused', () => {
  test('in the throw-in mode', () => {
    const plain = play(setup({ hands }), [0, attack('7c')]);
    expect(refusal(plain, 1, transfer('7h'))).toBe('NO_TRANSFER_IN_THIS_MODE');
  });

  test('after a defense, after taking, before the attack', () => {
    const beaten = play(game, [0, attack('7c 7s')], [1, defend('7c', '9s')]);
    expect(refusal(beaten, 1, transfer('7h'))).toBe('ALREADY_DEFENDING');
    const taking = play(game, [0, attack('7c')], [1, take]);
    expect(refusal(taking, 1, transfer('7h'))).toBe('ALREADY_TAKING');
    expect(refusal(game, 1, transfer('7h'))).toBe('NOT_YOUR_TURN');
  });

  test('with another rank, a card of someone else, by someone else', () => {
    const state = play(game, [0, attack('7c')]);
    expect(refusal(state, 1, transfer('9s'))).toBe('WRONG_RANK');
    expect(refusal(state, 1, transfer('7d'))).toBe('CARD_NOT_IN_HAND');
    expect(refusal(state, 2, transfer('7d'))).toBe('NOT_YOUR_TURN');
  });

  test('when the next player has fewer cards than there would be attacks', () => {
    const state = setup({ hands: ['7c 7s Kc', '7h 9s Js', '9h 10h'], mode: 'transfer' });
    expect(refusal(play(state, [0, attack('7c')]), 1, transfer('7h'))).toBeNull();
    expect(refusal(play(state, [0, attack('7c 7s')]), 1, transfer('7h'))).toBe('LIMIT_REACHED');
  });
});

test('the limit is counted again for the new defender', () => {
  const state = setup({ hands: ['7c 7s Kc', '7h 9s Js', '9h 10h'], mode: 'transfer' });
  const after = play(state, [0, attack('7c')], [1, transfer('7h')]);
  expect(after.limit).toBe(2);
  expect(refusal(after, 0, toss('7s'))).toBe('LIMIT_REACHED');
});

test('it is allowed in the first bout, within five cards', () => {
  const first = setup({ hands, mode: 'transfer', bout: 1, limit: 5 });
  const state = play(first, [0, attack('7c')], [1, transfer('7h')]);
  expect(state.limit).toBe(5);
});

test('after a transfer the new lead draws first and the turn moves from the new defender', () => {
  const state = setup({
    hands: ['7c Kc', '7h 9s', '10h 10c Qh', 'Ac As'],
    deck: '6c 6h 6s 8c 8h 8s 9c 9h 6d',
    mode: 'transfer',
    trump: 'd',
  });
  const next = play(state, [0, attack('7c')], [1, transfer('7h')], [2, defend('7c', '10c')]);
  const beaten = endBout(play(next, [2, defend('7h', '10h')]));
  expect(beaten.hands[1]).toEqual(['9s', '6c', '6h', '6s', '8c', '8h']);
  expect(beaten.hands[3]).toEqual(['Ac', 'As', '8s', '9c', '9h', '6d']);
  expect(beaten.hands[0]).toEqual(['Kc']);
  expect([beaten.attacker, beaten.defender]).toEqual([2, 3]);

  const taken = endBout(play(next, [2, take]));
  expect([taken.attacker, taken.defender]).toEqual([3, 0]);
});

test('the player who transferred may throw in, the previous lead too', () => {
  const after = play(game, [0, attack('7c')], [1, transfer('7h')]);
  expect(refusal(after, 0, toss('7s'))).toBeNull();
  const beaten = play(after, [2, take]);
  expect(refusal(beaten, 0, pass)).toBeNull();
});
