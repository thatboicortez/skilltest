import { describe, expect, test } from 'vitest';
import { legalActions, waitingFor } from './legal.ts';
import {
  attack,
  defend,
  endBout,
  eventsOf,
  pass,
  play,
  refusal,
  setup,
  take,
  toss,
} from './testing/helpers.ts';

describe('attack', () => {
  const game = setup({ hands: ['6s 6h 7c 9d', '7s 8s 9s 10s', 'Js Qs'] });

  test('one card or several of the same rank', () => {
    expect(play(game, [0, attack('6s')]).table).toHaveLength(1);
    expect(play(game, [0, attack('6s 6h')]).table).toHaveLength(2);
    expect(refusal(game, 0, attack('6s 7c'))).toBe('RANKS_DIFFER');
    expect(refusal(game, 0, attack(''))).toBe('NO_CARDS');
    expect(refusal(game, 0, attack('6s 6s'))).toBe('SAME_CARD_TWICE');
  });

  test('only the lead attacker starts, and only with own cards', () => {
    expect(refusal(game, 2, attack('Js'))).toBe('NOT_YOUR_TURN');
    expect(refusal(game, 1, attack('7s'))).toBe('NOT_YOUR_TURN');
    expect(refusal(game, 0, attack('Js'))).toBe('CARD_NOT_IN_HAND');
    expect(refusal(play(game, [0, attack('6s')]), 0, attack('6h'))).toBe('BOUT_STARTED');
  });

  test('not more cards than the defender holds', () => {
    const small = setup({ hands: ['6s 6h 6c', '7s 8s'] });
    expect(refusal(small, 0, attack('6s 6h 6c'))).toBe('LIMIT_REACHED');
  });

  test('a refused move does not change the state', () => {
    const before = JSON.stringify(game);
    refusal(game, 0, attack('6s 7c'));
    play(game, [0, attack('6s')], [1, take]);
    expect(JSON.stringify(game)).toBe(before);
  });
});

describe('defense, trump is diamonds', () => {
  const game = setup({ hands: ['As', '9s Js 9h 6d 8d Kd'], table: '10s 7d', limit: 6 });

  test('a higher card of the same suit or any trump beats', () => {
    expect(refusal(game, 1, defend('10s', 'Js'))).toBeNull();
    expect(refusal(game, 1, defend('10s', '6d'))).toBeNull();
    expect(refusal(game, 1, defend('7d', '8d'))).toBeNull();
  });

  test('a lower card, another suit and a lower trump do not beat', () => {
    expect(refusal(game, 1, defend('10s', '9s'))).toBe('TOO_LOW');
    expect(refusal(game, 1, defend('10s', '9h'))).toBe('WRONG_SUIT');
    expect(refusal(game, 1, defend('7d', '6d'))).toBe('TOO_LOW');
    expect(refusal(game, 1, defend('7d', 'Js'))).toBe('NEEDS_HIGHER_TRUMP');
  });

  test('only the defender beats, once per card, with own cards', () => {
    expect(refusal(game, 0, defend('10s', 'As'))).toBe('NOT_YOUR_TURN');
    expect(refusal(game, 1, defend('10s', 'As'))).toBe('CARD_NOT_IN_HAND');
    expect(refusal(game, 1, defend('6c', 'Js'))).toBe('NO_SUCH_ATTACK');
    expect(refusal(play(game, [1, defend('10s', 'Js')]), 1, defend('10s', 'Kd'))).toBe(
      'ALREADY_BEATEN',
    );
  });
});

describe('throwing in', () => {
  const game = setup({
    hands: ['6h 9c 7c Kc', '7s 8s 9s 10s Jh', '6c 7h Qc', '8c Ac'],
    table: '6s/7s',
    limit: 5,
  });

  test('anyone but the defender, ranks of both attack and defense', () => {
    expect(refusal(game, 0, toss('6h'))).toBeNull();
    expect(refusal(game, 2, toss('7h'))).toBeNull();
    expect(refusal(game, 0, toss('Kc'))).toBe('RANK_NOT_ON_TABLE');
    expect(refusal(game, 1, toss('8s'))).toBe('DEFENDER_CANNOT_THROW');
    expect(refusal(game, 3, toss('6h'))).toBe('CARD_NOT_IN_HAND');
  });

  test('without waiting for the defense', () => {
    const two = play(game, [0, toss('6h')], [2, toss('6c')]);
    expect(two.table.filter((pair) => !pair.defense)).toHaveLength(2);
  });

  test('not over the limit', () => {
    const full = setup({ hands: ['6h Kc', '9s', 'Qc'], table: '6s/7s 6c', limit: 2 });
    expect(refusal(full, 0, toss('6h'))).toBe('LIMIT_REACHED');
  });

  test('not before the bout starts', () => {
    expect(refusal(setup({ hands: ['6h', '7s', '6c'] }), 2, toss('6c'))).toBe('NOT_YOUR_TURN');
  });

  test('the limit is counted from the cards the defender had when the bout started', () => {
    let state = setup({ hands: ['6s 6h 6c 6d 7c', '7s 7h Ks', 'Qc Qh'], trump: 'h' });
    state = play(state, [0, attack('6s')], [1, defend('6s', '7s')], [0, toss('6h')]);
    state = play(state, [1, defend('6h', '7h')], [0, toss('6c')]);
    expect(state.hands[1]).toEqual(['Ks']);
    expect(refusal(state, 0, toss('6d'))).toBe('LIMIT_REACHED');
  });

  test('the first bout stops at five attack cards even with six in hand', () => {
    const first = setup({
      hands: ['6h 6d Kc', '9s 10s Js Qs Ks As'],
      table: '6s/7s 6c/7c 8h/9h 8d/9d',
      limit: 5,
      bout: 1,
      trump: 's',
    });
    const five = play(first, [0, toss('6h')]);
    expect(refusal(five, 0, toss('6d'))).toBe('LIMIT_REACHED');
  });
});

describe('beaten', () => {
  test('the bout waits for everyone with cards', () => {
    const game = setup({ hands: ['6h Kc', '9s 10s', '7h Qc', 'Ac 8c'], table: '6s/7s', limit: 4 });
    const one = play(game, [0, pass], [2, pass]);
    expect(one.table).toHaveLength(1);
    const two = play(one, [3, pass]);
    expect(two.table).toEqual([]);
    expect(two.discard).toEqual(expect.arrayContaining(['6s', '7s']));
    expect([two.attacker, two.defender]).toEqual([1, 2]);
  });

  test('it waits for a pass even when nobody has a matching card, so nobody learns that', () => {
    const game = setup({ hands: ['6s Kc', '7s 10s', 'Qc Qh'] });
    const beaten = play(game, [0, attack('6s')], [1, defend('6s', '7s')]);
    expect(beaten.table).toHaveLength(1);
    expect(waitingFor(beaten)).toEqual([0, 2]);
    expect(legalActions(beaten, 0)).toEqual([pass]);
    const next = play(beaten, [2, pass], [0, pass]);
    expect([next.table.length, next.attacker, next.bout]).toEqual([0, 1, 3]);
  });

  test('it waits for a pass when the limit is reached', () => {
    const game = setup({
      hands: ['6h 6c Kc', '7s 7h', 'Qc Qh'],
      deck: 'Ad',
      limit: 1,
      table: '6s',
    });
    const beaten = play(game, [1, defend('6s', '7s')]);
    expect(beaten.table).toHaveLength(1);
    expect(play(beaten, [0, pass], [2, pass]).table).toEqual([]);
  });

  test('a player without cards is not asked', () => {
    const game = setup({ hands: ['6s', '7s 10s', 'Qc Qh'] });
    const beaten = play(game, [0, attack('6s')], [1, defend('6s', '7s')]);
    expect(waitingFor(beaten)).toEqual([2]);
    expect(refusal(beaten, 0, pass)).toBe('NOTHING_TO_THROW');
    const alone = play(setup({ hands: ['6s', '7s 10s'] }), [0, attack('6s')]);
    expect(play(alone, [1, defend('6s', '7s')]).table).toEqual([]);
  });

  test('a new card cancels earlier passes', () => {
    const game = setup({ hands: ['6h Kc', '9s 10h', '7h Qc'], table: '6s/7s', limit: 3 });
    const state = play(game, [0, pass], [2, toss('7h')]);
    expect(state.passed).toEqual([false, false, false]);
    const beaten = play(state, [1, defend('7h', '10h')]);
    expect(refusal(beaten, 0, toss('6h'))).toBeNull();
  });

  test('passing is refused too early, twice and for the defender', () => {
    const open = setup({ hands: ['6h Kc', '9s 10h', '6c Qc'], table: '6s', limit: 2 });
    expect(refusal(open, 0, pass)).toBe('CANNOT_PASS_YET');
    const beaten = play(open, [1, defend('6s', '9s')]);
    expect(refusal(beaten, 1, pass)).toBe('NOT_YOUR_TURN');
    const passed = play(beaten, [0, pass]);
    expect(refusal(passed, 0, pass)).toBe('ALREADY_PASSED');
    expect(refusal(passed, 0, toss('6h'))).toBe('ALREADY_PASSED');
  });
});

describe('taking', () => {
  test('others may add cards, then the defender takes all and misses the turn', () => {
    const game = setup({ hands: ['6s 6h Kc', '10s 9h 8h', '6c Qc'], limit: 3 });
    const taking = play(game, [0, attack('6s')], [1, take]);
    expect(taking.table).toHaveLength(1);
    const next = endBout(play(taking, [2, toss('6c')]));
    expect(next.hands[1]).toEqual(expect.arrayContaining(['10s', '9h', '8h', '6s', '6c']));
    expect([next.attacker, next.defender]).toEqual([2, 0]);
  });

  test('with two players the same attacker goes again', () => {
    const next = endBout(play(setup({ hands: ['6s Kc', '7h 9h'] }), [0, attack('6s')], [1, take]));
    expect([next.attacker, next.defender, next.bout]).toEqual([0, 1, 3]);
  });

  test('it cannot be cancelled', () => {
    const game = setup({ hands: ['6s 6h Kc', '10s 9h', 'Qc 6c'], limit: 2 });
    const taking = play(game, [0, attack('6s')], [1, take]);
    expect(refusal(taking, 1, defend('6s', '10s'))).toBe('ALREADY_TAKING');
    expect(refusal(taking, 1, take)).toBe('ALREADY_TAKING');
  });

  test('only the defender, and only when a card is not beaten', () => {
    const game = setup({ hands: ['6h Kc', '9s 10s', 'Qc 8c'], table: '6s/7s', limit: 3 });
    expect(refusal(game, 0, take)).toBe('NOT_YOUR_TURN');
    expect(refusal(game, 1, take)).toBe('NOTHING_TO_TAKE');
    expect(refusal(setup({ hands: ['6h', '9s'] }), 1, take)).toBe('NOTHING_TO_TAKE');
  });

  test('cards on the table are taken together with the ones that beat them', () => {
    const game = setup({ hands: ['Kc', '9s', 'Qc'], table: '6s/7s 6h', limit: 2 });
    expect(endBout(play(game, [1, take])).hands[1]).toHaveLength(4);
  });
});

test('drawing: lead attacker, then clockwise, the defender last; the trump card goes last', () => {
  const game = setup({
    hands: ['6s 7c 8c 9c 10c', 'Js Qs Ks As 7s', '6h 7h 8h 9h 10h', '8s 9s 10s Jh Qh'],
    deck: 'Jc Qc Kc 6d',
    attacker: 1,
    defender: 2,
    table: '6c/Ah',
    limit: 6,
  });
  const next = endBout(play(game, [0, toss('6s')], [2, take]));
  expect(next.hands[1]).toContain('Jc');
  expect(next.hands[3]).toContain('Qc');
  expect(next.hands[0]).toEqual(expect.arrayContaining(['Kc', '6d']));
  expect(next.hands[0]).toHaveLength(6);
  expect(next.hands[2]).toHaveLength(8);
  expect(next.deck).toEqual([]);
});

test('drawing: the defender gets nothing when the deck runs out before', () => {
  const game = setup({
    hands: ['6s 7c 8c 9c 10c Jc', '7s 9h 10h Jh Qh Kh', 'Qs Ks As 8h Ac Kc'],
    deck: '6d',
  });
  const next = endBout(play(game, [0, attack('6s')], [1, defend('6s', '7s')]));
  expect(next.hands.map((hand) => hand.length)).toEqual([6, 5, 6]);
  expect(next.hands[0]).toContain('6d');
});

test('events tell how many cards were drawn, but not which', () => {
  const game = setup({ hands: ['6s 9c', '7s 10h', 'Qs Kh'], deck: 'Ac Ah As 8c 6d' });
  const state = play(game, [0, attack('6s')], [1, defend('6s', '7s')], [2, pass]);
  const events = eventsOf(state, 0, pass);
  expect(events.map((event) => event.type)).toEqual(['passed', 'beaten', 'drew']);
  expect(JSON.stringify(events)).not.toMatch(/Ac|Ah|As|8c|6d/);
});
