import { viewFor, type GameState } from '@durak/engine';
import { play, setup, take } from '@durak/engine/testing/helpers';
import { seatsFor, show, useApp } from '../store.ts';

/** Rare moments of a game, for looking at the design: /?scene=six */
const defend = {
  hands: ['9s Qh Ac 7d', '6c 7c 8c 9c Kc', 'As Ks Js Qs 6s 7s', '6h 7h 9h'],
  deck: '6d 8h 9d',
  attacker: 3,
  defender: 0,
  table: '8s/10s 8d/Jd 10h',
};
const over = (hands: string[], fool: number | null): GameState => {
  const state = setup({ hands, trump: 'c' });
  const out = hands.flatMap((hand, seat) => (hand || seat === fool ? [] : [seat]));
  return { ...state, out: out.reverse(), result: { fool, winner: out[0] ?? null } };
};

const SCENES: Record<string, () => GameState> = {
  attack: () =>
    setup({ hands: ['6c 9s Jc Qh Ac 7d', '6s 6h 7c 7s 7h 8c', '9c 10c'], deck: '8h 8s 9h 9d' }),
  throw: () =>
    setup({
      hands: ['9s Ks 8c 10c Ah 6d', '6s 6h', '8s 8h 9c', 'As 10s'],
      deck: '8d 9d',
      attacker: 3,
      defender: 2,
      table: '7c/Qc 7h/Kh',
    }),
  defend: () => setup(defend),
  transfer: () =>
    setup({
      hands: ['9s 10s 8c Ac Qh 7d', '6s 6h 7c 7s', '9c 10c', 'As Ks'],
      deck: '8d 9d',
      attacker: 3,
      defender: 0,
      table: '7h',
      mode: 'transfer',
    }),
  twoattacks: () =>
    setup({
      hands: ['Ad 8h 9c', 'Kc 6d'],
      deck: '9d',
      attacker: 1,
      defender: 0,
      table: '7h 7c',
      limit: 3,
    }),
  six: () =>
    setup({
      hands: ['7s 10s Js Qs Ks 7h Jh Kh 7d Qd 8c 9c Ac', '6c 7c', 'Ah', 'As Ad', '9s', 'Kd'],
      trump: 'c',
      attacker: 5,
      defender: 0,
      table: '6s/8s 6h/9h 8d/10d 9d/Jd 10h/Qh 8h',
      limit: 6,
    }),
  many: () =>
    setup({
      hands: [
        '6s 7s 8s 9s 10s Js Qs Ks As 6h 7h 8h 9h 10h Jh Qh 6c 7c 8c 9c 10c Jc',
        'Ah Ac',
        'Kc',
      ],
    }),
  beaten: () =>
    setup({ hands: ['Kc 9s', '6s 7h', 'Kd'], table: '8s/10s 8h/Jh', deck: '9d', limit: 4 }),
  taking: () =>
    play(setup({ hands: ['8c 9s', '6s 7h', 'Kd'], table: '8s', deck: '9d' }), [1, take]),
  fool1: () => over(['6c', '', '', ''], 0),
  fool3: () => over(['7h 9s Jc', '', '', ''], 0),
  fool8: () => over(['6c 7h 8s 10c Jh Qs 7s 9h', '', ''], 0),
  foolsix: () => over(['7h 9s Jc', '', '', '', '', ''], 0),
  other: () => over(['', '6c', '', ''], 1),
  draw: () => over(['', ''], null),
};

export function openScene(name: string): void {
  const state = SCENES[name]?.();
  if (!state) return;
  const view = viewFor(state, 0);
  const seats = seatsFor(state.config.players);
  useApp.setState({
    config: state.config,
    screen: state.result ? 'end' : 'game',
    table: {
      company: null,
      seats,
      scores: Object.fromEntries(
        seats.map(({ id }, seat) => [id, { games: 9, wins: (seat * 2 + 1) % 5, fools: seat % 3 }]),
      ),
    },
  });
  const clock = { id: 1, total: 30_000, left: 18_000, running: false };
  show({ view, clock, leaving: null, outcome: null, drawn: [], hold: 0 });
}
