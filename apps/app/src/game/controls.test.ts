import { applyAction, viewFor, type Action, type GameState } from '@durak/engine';
import { attack, defend, pass, play, setup, take, toss } from '@durak/engine/testing/helpers';
import { describe, expect, test } from 'vitest';
import { canPass, canTransfer, moveFor, type Near } from './controls.ts';
import { framesOf } from './frames.ts';

const me = (state: GameState) => viewFor(state, 0);

const near = (target: Near['target'], touched = true): Near => ({ target, touched });

describe('a dropped card', () => {
  test('starts the bout, more cards of the same rank are thrown in one by one', () => {
    const start = setup({ hands: ['6s 6h Kc', '9s 10s'] });
    const move = moveFor(me(start), '6s');
    expect(move).toEqual({ type: 'attack', cards: ['6s'] });
    const next = play(start, [0, move as Action]);
    expect(moveFor(me(next), '6h')).toEqual({ type: 'throw', card: '6h' });
  });

  test('explains why it does not beat', () => {
    const view = me(
      setup({ hands: ['9s 9h Js', 'Kc'], attacker: 1, defender: 0, table: '10h', limit: 3 }),
    );
    expect(moveFor(view, '9s')).toEqual({ reason: 'WRONG_SUIT', card: '9s', against: '10h' });
    expect(moveFor(view, '9h')).toEqual({ reason: 'TOO_LOW', card: '9h', against: '10h' });
  });

  test('explains why it cannot be thrown in', () => {
    const view = me(setup({ hands: ['6h Kc', '9s 10s'], table: '6s/7s', limit: 3 }));
    expect(moveFor(view, 'Kc')).toEqual({ reason: 'RANK_NOT_ON_TABLE', card: 'Kc' });
    expect(moveFor(view, '6h')).toEqual({ type: 'throw', card: '6h' });
  });

  describe('two attacks, trump is diamonds', () => {
    const view = me(
      setup({ hands: ['Ad 8h', 'Kc 9c'], attacker: 1, defender: 0, table: '7h 7c', limit: 2 }),
    );

    test('beats the attack it is dropped on', () => {
      expect(moveFor(view, 'Ad', [near({ attack: '7c' }), near({ attack: '7h' })])).toEqual({
        type: 'defend',
        card: 'Ad',
        against: '7c',
      });
    });

    test('never beats another attack than the one under the finger', () => {
      const answer = moveFor(view, '8h', [near({ attack: '7c' }), near({ attack: '7h' }, false)]);
      expect(answer).toEqual({ reason: 'WRONG_SUIT', card: '8h', against: '7c' });
    });

    test('far from both it beats the one it can', () => {
      const answer = moveFor(view, '8h', [
        near({ attack: '7c' }, false),
        near({ attack: '7h' }, false),
      ]);
      expect(answer).toEqual({ type: 'defend', card: '8h', against: '7h' });
    });
  });

  test('a trump of the same rank beats or transfers, the place decides', () => {
    const view = me(
      setup({
        hands: ['7d 7s', 'Kc 9c', 'Ac As'],
        attacker: 2,
        defender: 0,
        table: '7h',
        limit: 2,
        mode: 'transfer',
      }),
    );
    expect(canTransfer(view)).toBe(true);
    const attackCard = near({ attack: '7h' });
    expect(moveFor(view, '7d', [attackCard, near('transfer', false)])).toMatchObject({
      type: 'defend',
    });
    expect(moveFor(view, '7d', [near('transfer'), near({ attack: '7h' }, false)])).toEqual({
      type: 'transfer',
      card: '7d',
    });
    // A plain seven can only transfer, also when it is put right on the attack.
    expect(moveFor(view, '7s', [attackCard, near('transfer', false)])).toEqual({
      type: 'transfer',
      card: '7s',
    });
  });
});

test('«бито» is there even with nothing to throw in, the player ends the bout', () => {
  const game = setup({ hands: ['6s Kc', '7s 10s'] });
  const view = me(play(game, [0, attack('6s')], [1, defend('6s', '7s')]));
  expect(canPass(view)).toBe(true);
  expect(view.legal).toEqual([pass]);
  expect(view.table).toHaveLength(1);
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
