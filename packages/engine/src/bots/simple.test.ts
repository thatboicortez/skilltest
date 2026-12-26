import { describe, expect, test } from 'vitest';
import { simpleMove } from './simple.ts';
import { attack, defend, pass, setup, take, toss, transfer } from '../testing/helpers.ts';
import type { GameState } from '../types.ts';
import { viewFor } from '../view.ts';

const choice = (state: GameState, player: number) => simpleMove(viewFor(state, player));

describe('attack', () => {
  test('the lowest rank, trumps are kept', () => {
    expect(choice(setup({ hands: ['6d 9s 8h', '7s 8s'] }), 0)).toEqual(attack('8h'));
  });
  test('a pair goes together, without its trump', () => {
    expect(choice(setup({ hands: ['8s 8h 8d Ks', '7s 9s Js'] }), 0)).toEqual(attack('8s 8h'));
  });
});

describe('defense', () => {
  test('the cheapest card that beats', () => {
    const game = setup({ hands: ['Kc', '6d Ks 9s 10s'], table: '8s', limit: 4 });
    expect(choice(game, 1)).toEqual(defend('8s', '9s'));
  });
  test('takes when something cannot be beaten', () => {
    const game = setup({ hands: ['Kc', '9s 7h 6c'], table: '8s 8c', limit: 3 });
    expect(choice(game, 1)).toEqual(take);
  });
  test('transfers with a card that is not a trump', () => {
    const game = setup({
      hands: ['Kc', '8h 9s Kh', '6c 7c 9c'],
      table: '8s',
      limit: 3,
      mode: 'transfer',
    });
    expect(choice(game, 1)).toEqual(transfer('8h'));
  });
});

describe('throwing in', () => {
  test('low cards yes, trumps no', () => {
    const game = setup({
      hands: ['6h Kc', '9s 10s', '6d Qc'],
      table: '6s/7s',
      deck: 'Ac 9d',
      limit: 3,
    });
    expect(choice(game, 0)).toEqual(toss('6h'));
    expect(choice(game, 2)).toEqual(pass);
  });
});

test('does nothing when it is not its turn', () => {
  expect(choice(setup({ hands: ['6h Kc', '9s 10s'] }), 1)).toBeNull();
});
