import type { Card, Suit } from './cards.ts';
import { legalActions, whyNot } from './legal.ts';
import { at, isIn, isOpen } from './table.ts';
import type { Action, GameConfig, GameResult, GameState, Pair, Reason } from './types.ts';

/** Everything one player may know. Only this goes to the client. */
export interface PlayerView {
  me: number;
  config: GameConfig;
  trump: Suit;
  /** The open card under the deck, null when the deck is empty. */
  trumpCard: Card | null;
  deckCount: number;
  discardCount: number;
  hand: Card[];
  handCounts: number[];
  table: Pair[];
  attacker: number;
  defender: number;
  taking: boolean;
  passed: boolean[];
  limit: number;
  bout: number;
  out: number[];
  /** Whose time is running. Does not tell who really holds a matching card. */
  waiting: number[];
  legal: Action[];
  result: GameResult | null;
}

export function viewFor(state: GameState, player: number): PlayerView {
  return {
    me: player,
    config: { ...state.config },
    trump: state.trump,
    trumpCard: state.deck.at(-1) ?? null,
    deckCount: state.deck.length,
    discardCount: state.discard.length,
    hand: [...at(state.hands, player)],
    handCounts: state.hands.map((hand) => hand.length),
    table: state.table.map((pair) => ({ ...pair })),
    attacker: state.attacker,
    defender: state.defender,
    taking: state.taking,
    passed: [...state.passed],
    limit: state.limit,
    bout: state.bout,
    out: [...state.out],
    waiting: publicWaiting(state),
    legal: legalActions(state, player),
    result: state.result && { ...state.result },
  };
}

function publicWaiting(state: GameState): number[] {
  if (state.result) return [];
  if (state.table.length === 0) return [state.attacker];
  if (isOpen(state) && !state.taking) return [state.defender];
  return state.hands.flatMap((hand, player) =>
    isIn(state, player) && player !== state.defender && hand.length > 0 && !state.passed[player]
      ? [player]
      : [],
  );
}

/** The same answer as `whyNot`, for the owner of the view. Needs no hidden cards. */
export function whyNotInView(view: PlayerView, action: Action): Reason | null {
  const state: GameState = {
    ...view,
    deck: [],
    discard: [],
    // Only the number of cards of the others matters.
    hands: view.handCounts.map((count, player) =>
      player === view.me ? view.hand : Array<Card>(count).fill('6s'),
    ),
    moves: 0,
    lastPlayed: [],
  };
  return whyNot(state, view.me, action);
}
