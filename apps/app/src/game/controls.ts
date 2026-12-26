import {
  rankOf,
  whyNotInView,
  type Action,
  type Card,
  type PlayerView,
  type Reason,
} from '@durak/engine';

const cardsOf = (action: Action): Card[] =>
  action.type === 'attack' ? action.cards : 'card' in action ? [action.card] : [];

/** Legal moves with exactly these cards. */
export function movesWith(view: PlayerView, cards: readonly Card[]): Action[] {
  if (cards.length === 0) return [];
  return view.legal.filter((action) => {
    const used = cardsOf(action);
    return used.length === cards.length && used.every((card) => cards.includes(card));
  });
}

export const canPass = (view: PlayerView): boolean =>
  view.legal.some(({ type }) => type === 'pass');
export const canTake = (view: PlayerView): boolean =>
  view.legal.some(({ type }) => type === 'take');
export const canPlayCard = (view: PlayerView): boolean =>
  view.legal.some((action) => cardsOf(action).length > 0);

export interface Refusal {
  reason: Reason;
  card: Card;
  against?: Card;
}

/** What a tap on a card in the hand does. */
export function tapCard(
  view: PlayerView,
  selected: readonly Card[],
  card: Card,
): { selected: Card[] } | Refusal {
  if (selected.includes(card)) return { selected: selected.filter((other) => other !== card) };
  if (movesWith(view, [card]).length === 0) return refusalFor(view, card);
  const [first] = selected;
  const starts = view.table.length === 0;
  if (starts && first && rankOf(first) === rankOf(card)) {
    const more = [...selected, card];
    return movesWith(view, more).length > 0
      ? { selected: more }
      : { reason: 'LIMIT_REACHED', card };
  }
  return { selected: [card] };
}

function refusalFor(view: PlayerView, card: Card): Refusal {
  const fallback: Reason = 'NOT_YOUR_TURN';
  if (view.table.length === 0) {
    return { reason: whyNotInView(view, { type: 'attack', cards: [card] }) ?? fallback, card };
  }
  if (view.me !== view.defender) {
    return { reason: whyNotInView(view, { type: 'throw', card }) ?? fallback, card };
  }
  const against = view.table.find((pair) => !pair.defense)?.attack;
  if (!against) return { reason: fallback, card };
  return {
    reason: whyNotInView(view, { type: 'defend', against, card }) ?? fallback,
    card,
    against,
  };
}

/** Which attack the chosen card beats: the one the player pointed at, or the first possible. */
export function defenseOf(moves: readonly Action[], target: Card | null): Action | undefined {
  const defenses = moves.filter((action) => action.type === 'defend');
  return defenses.find(({ against }) => against === target) ?? defenses[0];
}
