import { applyAction, viewFor, type GameState } from '@durak/engine';
import { attack, defend, pass, play, setup, take, toss } from '@durak/engine/testing/helpers';
import { describe, expect, test } from 'vitest';
import { canPass, canPlayCard, defenseOf, movesWith, tapCard } from './controls.ts';
import { framesOf } from './frames.ts';

const me = (state: GameState) => viewFor(state, 0);

describe('tap', () => {
  const start = me(setup({ hands: ['6s 6h 6c 7d', '9s 10s'] }));

  test('selects, adds a card of the same rank, replaces another one, clears', () => {
    expect(tapCard(start, [], '6s')).toEqual({ selected: ['6s'] });
    expect(tapCard(start, ['6s'], '6h')).toEqual({ selected: ['6s', '6h'] });
    expect(tapCard(start, ['6s'], '7d')).toEqual({ selected: ['7d'] });
    expect(tapCard(start, ['6s', '6h'], '6s')).toEqual({ selected: ['6h'] });
  });

  test('does not select more than the defender can beat', () => {
    expect(tapCard(start, ['6s', '6h'], '6c')).toEqual({ reason: 'LIMIT_REACHED', card: '6c' });
  });

  test('explains why a card does not beat', () => {
    const view = me(
      setup({ hands: ['9s 9h Js', 'Kc'], attacker: 1, defender: 0, table: '10h', limit: 3 }),
    );
    expect(tapCard(view, [], '9s')).toEqual({ reason: 'WRONG_SUIT', card: '9s', against: '10h' });
    expect(tapCard(view, [], '9h')).toEqual({ reason: 'TOO_LOW', card: '9h', against: '10h' });
  });

  test('explains why a card cannot be thrown in', () => {
    const view = me(setup({ hands: ['6h Kc', '9s 10s'], table: '6s/7s', limit: 3 }));
    expect(tapCard(view, [], 'Kc')).toEqual({ reason: 'RANK_NOT_ON_TABLE', card: 'Kc' });
    expect(tapCard(view, [], '6h')).toEqual({ selected: ['6h'] });
  });
});

test('«бито» is there even with nothing to throw in, the player ends the bout', () => {
  const game = setup({ hands: ['6s Kc', '7s 10s'] });
  const view = me(play(game, [0, attack('6s')], [1, defend('6s', '7s')]));
  expect(canPass(view)).toBe(true);
  expect(canPlayCard(view)).toBe(false);
  expect(view.table).toHaveLength(1);
});

test('a trump of the same rank can both beat and transfer', () => {
  const view = me(
    setup({
      hands: ['7d Ks', 'Kc 9c', 'Ac As'],
      attacker: 2,
      defender: 0,
      table: '7h',
      limit: 2,
      mode: 'transfer',
    }),
  );
  expect(movesWith(view, ['7d']).map(({ type }) => type)).toEqual(['transfer', 'defend']);
});

test('the player can choose which attack to beat', () => {
  const view = me(
    setup({ hands: ['Ad Ks', 'Kc'], attacker: 1, defender: 0, table: '7h 7c', limit: 2 }),
  );
  const moves = movesWith(view, ['Ad']);
  expect(defenseOf(moves, null)).toMatchObject({ against: '7h' });
  expect(defenseOf(moves, '7c')).toMatchObject({ against: '7c' });
});

describe('frames', () => {
  const show = (state: GameState, player: number, action: Parameters<typeof applyAction>[2]) => {
    const step = applyAction(state, player, action);
    if (!step.ok) throw new Error(step.reason);
    return framesOf(me(state), { view: me(step.state), events: step.events, clock: null });
  };

  test('the last card is seen before the table is cleared', () => {
    // The attacker has no more cards, so nobody is asked and the defense ends the bout.
    const state = play(setup({ hands: ['6s', '7s 10s'], deck: 'Ac 9d' }), [0, attack('6s')]);
    const [first, second, ...rest] = show(state, 1, defend('6s', '7s'));
    expect(rest).toEqual([]);
    expect(first?.view.table).toEqual([{ attack: '6s', by: 0, defense: '7s' }]);
    expect(first?.view.handCounts).toEqual([0, 1]);
    expect(first?.outcome).toEqual({ type: 'beaten' });
    expect(first?.view.legal).toEqual([]);
    expect(first?.hold).toBeGreaterThan(500);
    expect(second?.view.table).toEqual([]);
    expect(second?.leaving).toEqual({ to: 'discard' });
  });

  test('taken cards go to the player who takes', () => {
    const game = setup({ hands: ['6s Kc', '9h 10s', 'Qc Qh'] });
    const state = play(game, [0, attack('6s')], [1, take], [0, pass]);
    const frames = show(state, 2, pass);
    expect(frames[0]?.outcome).toEqual({ type: 'took', player: 1 });
    expect(frames[0]?.view.taking).toBe(true);
    expect(frames[1]?.leaving).toEqual({ to: 'player', player: 1 });
  });

  test('an ordinary move is one frame', () => {
    const state = play(setup({ hands: ['6s 6h', '9h 10s', 'Qc 6c'] }), [0, attack('6s')]);
    expect(show(state, 2, toss('6c'))).toHaveLength(1);
  });
});
