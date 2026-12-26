import type { Card, Suit } from './cards.ts';

/** throwIn is «подкидной», transfer is «переводной». */
export type Mode = 'throwIn' | 'transfer';

/** Returns an integer from 0 to max - 1. The server passes crypto.randomInt, tests pass a seed. */
export type RandomInt = (max: number) => number;

export interface GameConfig {
  players: number;
  mode: Mode;
  /** Not more than five attack cards in the first bout. */
  fiveInFirstBout: boolean;
}

export interface Pair {
  attack: Card;
  by: number;
  defense: Card | null;
}

export interface GameResult {
  /** null is a draw. */
  fool: number | null;
  winner: number | null;
}

/** Plain JSON. Players are seat numbers, clockwise. */
export interface GameState {
  config: GameConfig;
  trump: Suit;
  /** The next card to draw is first, the open trump card is last. */
  deck: Card[];
  hands: Card[][];
  discard: Card[];
  table: Pair[];
  /** The lead attacker: starts the bout and draws first. */
  attacker: number;
  defender: number;
  /** The defender said «беру». */
  taking: boolean;
  /** Who said «бито» since the last new card. */
  passed: boolean[];
  /** The most attack cards this bout can have. */
  limit: number;
  bout: number;
  /** Players without cards, the first one out is first. */
  out: number[];
  moves: number;
  /** Number of the move when each player last put a card on the table. */
  lastPlayed: number[];
  result: GameResult | null;
}

export type Action =
  | { type: 'attack'; cards: Card[] }
  | { type: 'throw'; card: Card }
  | { type: 'defend'; against: Card; card: Card }
  | { type: 'transfer'; card: Card }
  | { type: 'take' }
  | { type: 'pass' };

/** Everybody at the table may see every event. */
export type GameEvent =
  | { type: 'played'; player: number; card: Card; as: 'attack' | 'throw' | 'transfer' }
  | { type: 'played'; player: number; card: Card; as: 'defend'; against: Card }
  | { type: 'taking'; player: number }
  | { type: 'passed'; player: number }
  | { type: 'beaten'; cards: Card[] }
  | { type: 'took'; player: number; cards: Card[] }
  | { type: 'drew'; player: number; count: number }
  | { type: 'out'; player: number }
  | { type: 'over'; result: GameResult };

/** Why a move is refused. Texts for players are in the app. */
export type Reason =
  | 'GAME_OVER'
  | 'NOT_IN_GAME'
  | 'NOT_YOUR_TURN'
  | 'BOUT_STARTED'
  | 'NO_CARDS'
  | 'SAME_CARD_TWICE'
  | 'RANKS_DIFFER'
  | 'CARD_NOT_IN_HAND'
  | 'LIMIT_REACHED'
  | 'DEFENDER_CANNOT_THROW'
  | 'RANK_NOT_ON_TABLE'
  | 'NO_SUCH_ATTACK'
  | 'ALREADY_BEATEN'
  | 'TOO_LOW'
  | 'WRONG_SUIT'
  | 'NEEDS_HIGHER_TRUMP'
  | 'NO_TRANSFER_IN_THIS_MODE'
  | 'ALREADY_DEFENDING'
  | 'WRONG_RANK'
  | 'ALREADY_TAKING'
  | 'NOTHING_TO_TAKE'
  | 'CANNOT_PASS_YET'
  | 'ALREADY_PASSED'
  | 'NOTHING_TO_THROW'
  | 'UNKNOWN_ACTION';

export type Step =
  { ok: true; state: GameState; events: GameEvent[] } | { ok: false; reason: Reason };
