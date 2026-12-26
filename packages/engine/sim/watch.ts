/** One game of bots as text: npm run game -- --players=4 --mode=transfer --seed=1 */
import { parseArgs } from 'node:util';
import type { Card, GameEvent, GameState } from '../src/index.ts';
import { BOT_LEVELS, byCost } from '../src/index.ts';
import { simulate } from '../src/testing/simulate.ts';

const { values } = parseArgs({
  options: {
    players: { type: 'string', default: '3' },
    mode: { type: 'string', default: 'throwIn' },
    seed: { type: 'string', default: '1' },
    level: { type: 'string', default: 'medium' },
  },
});
const players = Number(values.players);
const mode = values.mode === 'transfer' ? 'transfer' : 'throwIn';
const seed = Number(values.seed);
const level = BOT_LEVELS.find((one) => one === values.level) ?? 'medium';

const SIGNS = { s: '♠', h: '♥', c: '♣', d: '♦' } as const;
const show = (card: Card): string =>
  card.slice(0, -1) + SIGNS[card.slice(-1) as keyof typeof SIGNS];
const list = (cards: Card[]): string => cards.map(show).join(' ') || 'пусто';
const name = (player: number): string => `Бот ${player + 1}`;

function line(event: GameEvent): string {
  switch (event.type) {
    case 'played':
      if (event.as === 'defend') {
        return `  ${name(event.player)} бьёт ${show(event.against)} картой ${show(event.card)}`;
      }
      return `  ${name(event.player)} ${{ attack: 'ходит', throw: 'подкидывает', transfer: 'переводит' }[event.as]} ${show(event.card)}`;
    case 'taking':
      return `  ${name(event.player)} берёт`;
    case 'passed':
      return `  ${name(event.player)}: бито`;
    case 'beaten':
      return `  Отбой: ${list(event.cards)}`;
    case 'took':
      return `  ${name(event.player)} забирает: ${list(event.cards)}`;
    case 'drew':
      return `  ${name(event.player)} добирает: ${event.count}`;
    case 'out':
      return `  ${name(event.player)} выходит из игры`;
    case 'over': {
      const { fool, winner } = event.result;
      const end = fool === null ? 'Ничья' : `Дурак: ${name(fool)}`;
      return `\n${end}${winner === null ? '' : `. Победитель: ${name(winner)}`}`;
    }
  }
}

function header(state: GameState): string {
  const hands = state.hands.map((hand, player) =>
    state.out.includes(player)
      ? ''
      : `  ${name(player)}: ${list([...hand].sort(byCost(state.trump)))}`,
  );
  return [
    `\nКон ${state.bout}. Козырь ${SIGNS[state.trump]}, в колоде ${state.deck.length}. ${name(state.attacker)} ходит на: ${name(state.defender)}`,
    ...hands.filter(Boolean),
    '',
  ].join('\n');
}

console.log(
  `${mode === 'transfer' ? 'Переводной' : 'Подкидной'} дурак, ботов: ${players}, партия № ${seed}`,
);
let bout = 0;
simulate({
  seed,
  players,
  mode,
  policies: Array.from({ length: players }, () => level),
  onStep: (state, events) => {
    for (const event of events) console.log(line(event));
    if (!state.result && state.bout !== bout) {
      bout = state.bout;
      console.log(header(state));
    }
  },
});
