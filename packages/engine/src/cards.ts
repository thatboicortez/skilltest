/** Spades, hearts, clubs, diamonds. */
export const SUITS = ['s', 'h', 'c', 'd'] as const;
export type Suit = (typeof SUITS)[number];

/** From the lowest to the highest. */
export const RANKS = ['6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'] as const;
export type Rank = (typeof RANKS)[number];

/** "10h" is the ten of hearts. */
export type Card = `${Rank}${Suit}`;

export const DECK: readonly Card[] = SUITS.flatMap((suit) =>
  RANKS.map((rank): Card => `${rank}${suit}`),
);

export const rankOf = (card: Card): Rank => card.slice(0, -1) as Rank;
export const suitOf = (card: Card): Suit => card.slice(-1) as Suit;
export const strengthOf = (card: Card): number => RANKS.indexOf(rankOf(card));

export function beats(card: Card, target: Card, trump: Suit): boolean {
  if (suitOf(card) === suitOf(target)) return strengthOf(card) > strengthOf(target);
  return suitOf(card) === trump;
}

/** Cheapest first: every trump costs more than any other card. */
export const byCost =
  (trump: Suit) =>
  (a: Card, b: Card): number =>
    Number(suitOf(a) === trump) - Number(suitOf(b) === trump) || strengthOf(a) - strengthOf(b);
