import { DECK, strengthOf, suitOf, type Card, type Suit } from './cards.ts';
import { at, boutLimit } from './table.ts';
import type { GameConfig, GameState, RandomInt } from './types.ts';

const HAND = 6;

/** Fisher-Yates. */
export function shuffle(cards: readonly Card[], random: RandomInt): Card[] {
  const deck = [...cards];
  for (let i = deck.length - 1; i > 0; i--) {
    const j = random(i + 1);
    [deck[i], deck[j]] = [at(deck, j), at(deck, i)];
  }
  return deck;
}

function lowestTrumpHolder(hands: Card[][], trump: Suit): number | null {
  let holder: number | null = null;
  let lowest = Infinity;
  hands.forEach((hand, player) => {
    for (const card of hand) {
      if (suitOf(card) === trump && strengthOf(card) < lowest) {
        lowest = strengthOf(card);
        holder = player;
      }
    }
  });
  return holder;
}

/** `previous` is the last game of the same table. */
export function createGame(
  config: GameConfig,
  random: RandomInt,
  previous?: { fool: number | null },
): GameState {
  const { players } = config;
  if (!Number.isInteger(players) || players < 2 || players > 6) {
    throw new RangeError('A game needs 2 to 6 players');
  }
  const cards = shuffle(DECK, random);
  const dealt = cards.slice(0, players * HAND);
  const deck = cards.slice(players * HAND);
  const hands = Array.from({ length: players }, (_, player) =>
    dealt.filter((_card, index) => index % players === player),
  );
  // The last card of the deck, or the last dealt card when nothing is left.
  const trump = suitOf(at(cards, cards.length - 1));

  const fool = previous?.fool ?? null;
  const attacker =
    fool === null
      ? (lowestTrumpHolder(hands, trump) ?? random(players))
      : (fool + players - 1) % players;
  const defender = (attacker + 1) % players;

  return {
    config: { ...config },
    trump,
    deck,
    hands,
    discard: [],
    table: [],
    attacker,
    defender,
    taking: false,
    passed: hands.map(() => false),
    limit: boutLimit(config, 1, HAND),
    bout: 1,
    out: [],
    moves: 0,
    lastPlayed: hands.map(() => 0),
    result: null,
  };
}
