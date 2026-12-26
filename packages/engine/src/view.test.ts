import { describe, expect, test } from 'vitest';
import { timeoutAction, waitingFor } from './legal.ts';
import { attack, defend, pass, play, setup, take } from './testing/helpers.ts';
import { DECK } from './cards.ts';
import { whyNot } from './legal.ts';
import { simulate } from './testing/simulate.ts';
import type { Action } from './types.ts';
import { viewFor, whyNotInView } from './view.ts';

describe('view', () => {
  const game = setup({ hands: ['6s 6h', '7s 8s', '9c 10c'], deck: 'Ac Kc 6d', table: '7h' });
  const text = JSON.stringify(viewFor(game, 0));

  test('has own cards and only the number of the others', () => {
    const view = viewFor(game, 0);
    expect(view.hand).toEqual(['6s', '6h']);
    expect(view.handCounts).toEqual([2, 2, 2]);
    expect(view.deckCount).toBe(3);
    expect(view.trumpCard).toBe('6d');
    for (const hidden of ['7s', '8s', '9c', '10c', 'Ac', 'Kc']) expect(text).not.toContain(hidden);
  });

  test('hides the trump card when it is in someone’s hand', () => {
    const empty = setup({ hands: ['6s 6h', '6d 8s'] });
    expect(viewFor(empty, 0).trumpCard).toBeNull();
    expect(viewFor(empty, 0).trump).toBe('d');
  });

  test('does not tell who holds a matching card', () => {
    const beaten = setup({ hands: ['6h Kc', '9s 10s', 'Ac Qc'], table: '6s/7s', limit: 3 });
    // Player 2 cannot throw anything in, but has to answer like player 0.
    expect(waitingFor(beaten)).toEqual([0, 2]);
    expect(viewFor(beaten, 1).waiting).toEqual([0, 2]);
  });
});

test('the view gives the same reasons as the whole state', () => {
  let checked = 0;
  // One expect at the end: thousands of them are slow.
  const different: unknown[] = [];
  for (let seed = 1; seed <= 12; seed++) {
    simulate({
      seed,
      players: 2 + (seed % 5),
      mode: seed % 2 ? 'transfer' : 'throwIn',
      policies: Array(6).fill('random'),
      onStep: (state) => {
        const player = state.moves % state.hands.length;
        const view = viewFor(state, player);
        for (const card of DECK) {
          const actions: Action[] = [
            { type: 'throw', card },
            { type: 'transfer', card },
            { type: 'attack', cards: [card] },
            { type: 'defend', card, against: state.table.at(-1)?.attack ?? '6s' },
          ];
          for (const action of actions) {
            checked += 1;
            const reason = whyNot(state, player, action);
            if (whyNotInView(view, action) !== reason) different.push({ seed, action, reason });
          }
        }
      },
    });
  }
  expect(different).toEqual([]);
  expect(checked).toBeGreaterThan(10_000);
});

test('the state survives JSON', () => {
  const state = play(setup({ hands: ['6s 6h', '7s 8s', '9c 6c'] }), [0, attack('6s')]);
  const copy = JSON.parse(JSON.stringify(state)) as typeof state;
  expect(copy).toEqual(state);
  expect(play(copy, [1, defend('6s', '7s')])).toEqual(play(state, [1, defend('6s', '7s')]));
});

describe('time is over', () => {
  test('the lead attacker plays the lowest card that is not a trump', () => {
    const game = setup({ hands: ['6d 9s 8h', '7s 8s'] });
    expect(timeoutAction(game, 0)).toEqual(attack('8h'));
    expect(timeoutAction(game, 1)).toBeNull();
  });

  test('or the lowest trump when there is nothing else', () => {
    expect(timeoutAction(setup({ hands: ['9d 7d', '7s 8s'] }), 0)).toEqual(attack('7d'));
  });

  test('the defender takes, the others pass', () => {
    const open = play(setup({ hands: ['6s 6h', '7s 8s', '9c 10c'] }), [0, attack('6s')]);
    expect(timeoutAction(open, 1)).toEqual(take);
    expect(timeoutAction(open, 0)).toBeNull();
    const beaten = play(open, [1, defend('6s', '7s')]);
    expect(timeoutAction(beaten, 0)).toEqual(pass);
  });
});
