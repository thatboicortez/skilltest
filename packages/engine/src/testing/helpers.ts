import { applyAction } from '../apply.ts';
import { DECK, type Card, type Suit } from '../cards.ts';
import { waitingFor } from '../legal.ts';
import type { Action, GameEvent, GameState, Mode, Reason } from '../types.ts';

export const cards = (text = ''): Card[] => text.split(' ').filter(Boolean) as Card[];

interface Setup {
  hands: string[];
  deck?: string;
  /** Attack and defense: "6s/7s 6h" is a beaten six of spades and an open six of hearts. */
  table?: string;
  trump?: Suit;
  mode?: Mode;
  attacker?: number;
  defender?: number;
  limit?: number;
  bout?: number;
}

/** A game in the middle. Cards that are not mentioned are in the discard pile. */
export function setup(options: Setup): GameState {
  const hands = options.hands.map((hand) => cards(hand));
  const attacker = options.attacker ?? 0;
  const defender = options.defender ?? (attacker + 1) % hands.length;
  const table = (options.table ?? '')
    .split(' ')
    .filter(Boolean)
    .map((pair) => {
      const [attack, defense] = pair.split('/') as [Card, Card?];
      return { attack, by: attacker, defense: defense ?? null };
    });
  const deck = cards(options.deck);
  const used = new Set([
    ...hands.flat(),
    ...deck,
    ...table.flatMap((p) => (p.defense ? [p.attack, p.defense] : [p.attack])),
  ]);
  const beaten = table.filter((p) => p.defense).length;
  return {
    config: { players: hands.length, mode: options.mode ?? 'throwIn', fiveInFirstBout: true },
    trump: options.trump ?? 'd',
    deck,
    hands,
    discard: DECK.filter((card) => !used.has(card)),
    table,
    attacker,
    defender,
    taking: false,
    passed: hands.map(() => false),
    limit: options.limit ?? Math.min(6, (hands[defender]?.length ?? 0) + beaten),
    bout: options.bout ?? 2,
    out: [],
    moves: 0,
    lastPlayed: hands.map(() => 0),
    result: null,
  };
}

/** Applies moves one by one and fails on the first refused one. */
export function play(state: GameState, ...moves: [number, Action][]): GameState {
  return moves.reduce((current, [player, action]) => {
    const step = applyAction(current, player, action);
    if (!step.ok) throw new Error(`${JSON.stringify(action)} by ${player}: ${step.reason}`);
    return step.state;
  }, state);
}

/** Everybody says «бито». Does nothing when the bout is already over. */
export const endBout = (state: GameState): GameState =>
  state.table.length === 0
    ? state
    : play(state, ...waitingFor(state).map((player): [number, Action] => [player, pass]));

export function refusal(state: GameState, player: number, action: Action): Reason | null {
  const step = applyAction(state, player, action);
  return step.ok ? null : step.reason;
}

export function eventsOf(state: GameState, player: number, action: Action): GameEvent[] {
  const step = applyAction(state, player, action);
  if (!step.ok) throw new Error(step.reason);
  return step.events;
}

export const attack = (text: string): Action => ({ type: 'attack', cards: cards(text) });
export const toss = (card: Card): Action => ({ type: 'throw', card });
export const defend = (against: Card, card: Card): Action => ({ type: 'defend', against, card });
export const transfer = (card: Card): Action => ({ type: 'transfer', card });
export const take: Action = { type: 'take' };
export const pass: Action = { type: 'pass' };
