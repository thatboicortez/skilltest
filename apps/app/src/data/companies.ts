import type { Mode } from '@durak/engine';
import { bot, FRIENDS, MY_ID, type Person } from './people.ts';

export interface Score {
  games: number;
  wins: number;
  fools: number;
}
export type Scores = Readonly<Record<string, Score>>;

export interface Company {
  id: string;
  name: string;
  /** Whose face and colour the company has. */
  picture: Person;
  friends: readonly Person[];
  /** Friends who are at the open table now. */
  waiting: readonly Person[];
  mode: Mode;
  players: number;
  scores: Scores;
  lastGame: string;
}

const score = (games: number, wins: number, fools: number): Score => ({ games, wins, fools });
const { max, lena, dima, olya, taras } = FRIENDS;

/** Examples for the test version. In stage 3 real companies come from the server. */
export const EXAMPLES: readonly Company[] = [
  {
    id: 'friday',
    name: 'Пятничный стол',
    picture: max,
    friends: [max, lena, dima],
    waiting: [max, lena],
    mode: 'throwIn',
    players: 4,
    scores: {
      lena: score(28, 10, 4),
      dima: score(24, 6, 6),
      [MY_ID]: score(30, 9, 9),
      max: score(30, 5, 11),
    },
    lastGame: 'сегодня',
  },
  {
    id: 'hostel',
    name: 'Общага',
    picture: lena,
    friends: [lena, taras],
    waiting: [],
    mode: 'transfer',
    players: 3,
    scores: { lena: score(14, 6, 3), [MY_ID]: score(14, 5, 4), taras: score(14, 3, 6) },
    lastGame: 'вчера',
  },
  {
    id: 'work',
    name: 'Работа',
    picture: taras,
    friends: [taras, olya, dima],
    waiting: [],
    mode: 'throwIn',
    players: 4,
    scores: {
      taras: score(9, 3, 1),
      olya: score(9, 3, 2),
      [MY_ID]: score(9, 2, 3),
      dima: score(9, 1, 3),
    },
    lastGame: '3 дня назад',
  },
  {
    id: 'family',
    name: 'Семья',
    picture: olya,
    friends: [olya, max],
    waiting: [],
    mode: 'throwIn',
    players: 3,
    scores: { [MY_ID]: score(21, 8, 6), olya: score(21, 7, 5), max: score(21, 6, 10) },
    lastGame: '12 декабря',
  },
];

/** Order from docs/RULES.md: a win is +1, a fool is -1, then who was a fool less often. */
export const byPlace = (a: Score, b: Score): number =>
  b.wins - b.fools - (a.wins - a.fools) || a.fools - b.fools;

export function addGame(
  scores: Scores,
  seats: readonly Person[],
  result: { winner: number | null; fool: number | null },
): Scores {
  const next: Record<string, Score> = { ...scores };
  seats.forEach(({ id }, seat) => {
    const { games, wins, fools } = next[id] ?? score(0, 0, 0);
    next[id] = score(
      games + 1,
      wins + Number(result.winner === seat),
      fools + Number(result.fool === seat),
    );
  });
  return next;
}

/** Everybody with a score but the player: friends, and bots of the tables without friends. */
export function peopleOf(
  { friends, scores }: Company,
  botName: (n: number, all: number) => string,
): Person[] {
  const bots = Object.keys(scores).filter((id) => id.startsWith('bot'));
  return [...friends, ...bots.map((_, i) => bot(i + 1, botName(i + 1, bots.length)))];
}
