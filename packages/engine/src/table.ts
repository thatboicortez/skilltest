import { rankOf, type Card } from './cards.ts';
import type { GameConfig, GameState } from './types.ts';

export function at<T>(list: readonly T[], index: number): T {
  const item = list[index];
  if (item === undefined) throw new RangeError(`No item ${index} in a list of ${list.length}`);
  return item;
}

export const isIn = (state: GameState, player: number): boolean =>
  player in state.hands && !state.out.includes(player);

/** The next player clockwise who still plays. */
export function nextAfter(state: GameState, player: number): number {
  const seats = state.hands.length;
  for (let step = 1; step <= seats; step++) {
    const seat = (player + step) % seats;
    if (isIn(state, seat)) return seat;
  }
  throw new Error('Nobody is in the game');
}

export const isOpen = (state: GameState): boolean => state.table.some((pair) => !pair.defense);

export const tableCards = (state: Pick<GameState, 'table'>): Card[] =>
  state.table.flatMap((pair) => (pair.defense ? [pair.attack, pair.defense] : [pair.attack]));

export function isRankOnTable(state: GameState, card: Card): boolean {
  const rank = rankOf(card);
  return state.table.some(
    ({ attack, defense }) => rankOf(attack) === rank || (defense && rankOf(defense) === rank),
  );
}

export function boutLimit(config: GameConfig, bout: number, defenderCards: number): number {
  return Math.min(bout === 1 && config.fiveInFirstBout ? 5 : 6, defenderCards);
}
