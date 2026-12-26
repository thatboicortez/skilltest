/** Only durak works, the others are on their tiles as «Скоро». */
export const GAME_IDS = [
  'durak',
  'oneHundredOne',
  'doubt',
  'goat',
  'poker',
  'blackjack',
  'nine',
  'thousand',
] as const;
export type GameId = (typeof GAME_IDS)[number];
