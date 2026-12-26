import type { Action, RandomInt } from '../types.ts';
import type { PlayerView } from '../view.ts';
import { actionOf, FastGame, TAKE } from './fast.ts';
import { guesser, type Memory } from './memory.ts';

/** How many games one move is worth. More is stronger and slower. */
export interface Effort {
  /** Different guesses about the hidden cards, for the best moves. */
  guesses: number;
  /** Positions of an open ending, where all cards are known. */
  positions: number;
}
export const FULL_EFFORT: Effort = { guesses: 1000, positions: 10_000 };

/**
 * Remembers every card that was on the table and thinks ahead. It does not see hidden cards:
 * it deals them at random many times, plays every game to the end in its head, and takes the
 * move that is the best on average. When the hidden cards are known, it finds the exact move.
 */
export function strongMove(
  view: PlayerView,
  memory: Memory,
  random: RandomInt,
  effort: Effort = FULL_EFFORT,
): Action | null {
  if (!view.waiting.includes(view.me)) return null;
  if (view.legal.length === 1) return view.legal[0] ?? null;

  const deal = guesser(view, memory, random);
  const first = deal(new FastGame());
  const options = first.options(view.me, []);
  const [only] = options;
  if (only === undefined) return null;
  const choice =
    options.length === 1
      ? only
      : (solve(first, view.me, options, effort.positions) ??
        compare(deal, view.me, options, effort.guesses));
  return actionOf(choice, first, view.trump);
}

const LONG_GAME = 200;

/** One place in the table of the group: the fool loses a point, the first one out gets it. */
function score(game: FastGame, me: number): number {
  return (game.winner === me ? 1 : 0) - (game.fool === me ? 1 : 0);
}

/** Bad moves are dropped early, the best ones get the most games. */
function compare(
  deal: (into: FastGame) => FastGame,
  me: number,
  options: readonly number[],
  guesses: number,
): number {
  let left = options.map((code) => ({ code, sum: 0 }));
  const game = new FastGame();
  const world = new FastGame();
  let done = 0;
  while (left.length > 1 && done < guesses) {
    const rounds = Math.max(8, Math.ceil(guesses / 2 ** Math.ceil(Math.log2(left.length))));
    for (let i = 0; i < rounds; i++) {
      deal(world);
      for (const option of left) {
        game.copy(world).apply(me, option.code);
        // Quick moves can pass the same cards round for ever: such a game says nothing.
        for (let moves = 0; moves < LONG_GAME && !game.over; moves++) {
          const player = game.toMove();
          game.apply(player, game.quickMove(player));
        }
        option.sum += score(game, me);
      }
    }
    done += rounds;
    // The first of equals is the cheapest.
    left.sort((a, b) => b.sum - a.sum);
    left = left.slice(0, Math.max(1, Math.ceil(left.length / 2)));
  }
  return left[0]?.code ?? TAKE;
}

/** Two players without a deck know all cards. null when there is too much to look at. */
function solve(
  start: FastGame,
  me: number,
  options: readonly number[],
  positions: number,
): number | null {
  let players = 0;
  for (let player = 0; player < start.players; player++) players += start.isOut(player) ? 0 : 1;
  if (players !== 2 || start.top < start.end) return null;

  let budget = positions;
  const stack: { game: FastGame; list: number[] }[] = [];
  const levelAt = (depth: number) => (stack[depth] ??= { game: new FastGame(), list: [] });
  const seen = new Map<string, number>();

  /** The result for me: 1 the other one is the fool, 0 a draw, -1 I am the fool. */
  const best = (game: FastGame, depth: number): number => {
    if (game.over) return game.fool === me ? -1 : game.fool < 0 ? 0 : 1;
    if (--budget < 0 || depth > 200) {
      budget = -1;
      return 0;
    }
    const key = game.pairs === 0 ? keyOf(game) : '';
    const known = key ? seen.get(key) : undefined;
    if (known !== undefined) return known;
    // A position that comes back again helps nobody.
    if (key) seen.set(key, 0);
    const player = game.toMove();
    const sign = player === me ? 1 : -1;
    const { game: next, list } = levelAt(depth);
    let result = -2;
    for (const code of game.options(player, list)) {
      result = Math.max(result, sign * best(applied(next, game, player, code), depth + 1));
      if (result === 1 || budget < 0) break;
    }
    if (key) seen.set(key, sign * result);
    return sign * result;
  };

  let choice: number | null = null;
  let most = -2;
  for (const code of options) {
    const result = best(applied(new FastGame(), start, me, code), 0);
    if (budget < 0) return null;
    if (result > most) {
      most = result;
      choice = code;
    }
    if (most === 1) break;
  }
  return choice;
}

const applied = (into: FastGame, from: FastGame, player: number, code: number): FastGame => {
  into.copy(from).apply(player, code);
  return into;
};

const keyOf = ({ plain, trump, attacker }: FastGame): string => {
  let key = String(attacker);
  for (let i = 0; i < plain.length; i++)
    if (plain[i] || trump[i]) key += `,${i},${plain[i]},${trump[i]}`;
  return key;
};
