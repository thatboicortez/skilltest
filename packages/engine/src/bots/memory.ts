import { DECK, type Card } from '../cards.ts';
import { at, tableCards } from '../table.ts';
import type { GameEvent, RandomInt } from '../types.ts';
import type { PlayerView } from '../view.ts';
import { fastFrom, numberOf, type FastGame } from './fast.ts';

/** What anybody at the table can remember: only cards that everybody saw. Plain JSON. */
export interface Memory {
  /** Beaten cards. */
  gone: Card[];
  /** Cards that a player took from the table and still holds. */
  known: Card[][];
  deckCount: number;
  /** The open card under the deck. Who draws it is seen by everybody. */
  trumpCard: Card | null;
}

/** At the start of a game, after the cards are dealt. */
export const newMemory = (view: PlayerView): Memory => ({
  gone: [],
  known: view.handCounts.map(() => []),
  deckCount: view.deckCount,
  trumpCard: view.trumpCard,
});

export function remember(before: Memory, events: readonly GameEvent[]): Memory {
  const memory = { ...before, gone: [...before.gone], known: before.known.map((c) => [...c]) };
  for (const event of events) {
    switch (event.type) {
      case 'played':
        memory.known[event.player] = at(memory.known, event.player).filter(
          (card) => card !== event.card,
        );
        break;
      case 'beaten':
        memory.gone.push(...event.cards);
        break;
      case 'took':
        at(memory.known, event.player).push(...event.cards);
        break;
      case 'drew':
        if (memory.deckCount === 0) break;
        memory.deckCount -= event.count;
        if (memory.deckCount === 0 && memory.trumpCard) {
          at(memory.known, event.player).push(memory.trumpCard);
        }
        break;
    }
  }
  return memory;
}

/**
 * Deals the cards this player does not see in a random way, again and again. The real ones stay
 * unknown to it.
 */
export function guesser(view: PlayerView, memory: Memory, random: RandomInt) {
  const { me, hand, handCounts, table, trump, trumpCard, deckCount } = view;
  const known = memory.known.map((cards, player) => (player === me ? hand : cards));
  const seen = new Set([...memory.gone, ...tableCards(view), ...known.flat()]);
  if (trumpCard) seen.add(trumpCard);
  const unseen = DECK.filter((card) => !seen.has(card)).map((card) => numberOf(card, trump));
  const missing = handCounts.map((count, player) => count - at(known, player).length);
  const start = fastFrom({
    ...view,
    hands: known,
    deck: [],
    discard: [],
    table,
    moves: 0,
    lastPlayed: known.map(() => 0),
  });

  return (into: FastGame): FastGame => {
    into.copy(start);
    let left = unseen.length;
    const next = (): number => {
      const i = random(left--);
      const card = at(unseen, i);
      unseen[i] = at(unseen, left);
      unseen[left] = card;
      return card;
    };
    missing.forEach((count, player) => {
      for (let i = 0; i < count; i++) into.add(player, next());
    });
    while (into.end < deckCount - (trumpCard ? 1 : 0)) into.deck[into.end++] = next();
    if (trumpCard) into.deck[into.end++] = numberOf(trumpCard, trump);
    return into;
  };
}
